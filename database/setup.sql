-- Run once as the project database owner. Only public is exposed over PostgREST.
begin;
create schema ts_private;
revoke all on schema ts_private from public, anon, authenticated;
grant usage on schema ts_private to authenticated;
create table ts_private.commitments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  device text not null check(char_length(device) between 1 and 48),
  days int not null check(days between 1 and 365),
  secret_id uuid not null unique references vault.secrets(id) on delete restrict,
  created_at timestamptz not null default now(),
  unlock_at timestamptz
);
create index on ts_private.commitments(owner_id);
alter table ts_private.commitments enable row level security;
revoke all on ts_private.commitments from public, anon, authenticated;

-- The database clock is authoritative. A pending setup remains recoverable
-- if the browser closes before activation. No PIN is returned by list.
create function ts_private.manage(op text, target uuid, label text, duration int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  item ts_private.commitments;
  pin text;
  entropy bytea;
  n int;
begin
  if uid is null then raise exception 'Please sign in again.'; end if;
  if op='list' then
    return jsonb_build_object('now', now(), 'items', coalesce((
      select jsonb_agg(jsonb_build_object('id',id,'device',device,'days',days,
        'unlock',unlock_at) order by created_at desc)
      from ts_private.commitments where owner_id=uid), '[]'::jsonb));
  end if;
  if op='prepare' then
    if duration is null or duration not between 1 and 365 or label is null
      or char_length(trim(label)) not between 1 and 48 then raise exception 'Check name and duration.'; end if;
    perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
    if (select count(*) from ts_private.commitments where owner_id=uid)>=6 then
      raise exception 'You can save up to six devices. Remove a completed setup first.';
    end if;
    loop
      entropy := extensions.gen_random_bytes(2);
      n := get_byte(entropy,0)*256 + get_byte(entropy,1);
      exit when n<60000;
    end loop;
    pin := lpad((n%10000)::text,4,'0');
    insert into ts_private.commitments(owner_id,device,days,secret_id)
    values(uid,trim(label),duration,vault.create_secret(pin)) returning * into item;
    return jsonb_build_object('id',item.id);
  end if;
  select * into item from ts_private.commitments where id=target and owner_id=uid for update;
  if not found then raise exception 'Device unavailable.'; end if;
  if op='activate' and item.unlock_at is null then
    update ts_private.commitments set unlock_at=now()+item.days*interval '24 hours' where id=item.id;
    return 'true'::jsonb;
  end if;
  if item.unlock_at>now() then raise exception 'This commitment is active.'; end if;
  if op='reveal' then
    select decrypted_secret into strict pin from vault.decrypted_secrets where id=item.secret_id;
    return jsonb_build_object('pin',pin);
  elsif op='remove' then
    delete from ts_private.commitments where id=item.id;
    delete from vault.secrets where id=item.secret_id;
    return 'true'::jsonb;
  end if;
  raise exception 'Invalid action.';
end $$;
create function public.timelyscreen(op text, target uuid default null, label text default null, duration int default null)
returns jsonb language sql security invoker set search_path = '' as $$
  select ts_private.manage(op,target,label,duration);
$$;
revoke execute on function ts_private.manage(text,uuid,text,int),public.timelyscreen(text,uuid,text,int) from public,anon;
grant execute on function ts_private.manage(text,uuid,text,int),public.timelyscreen(text,uuid,text,int) to authenticated;
commit;
