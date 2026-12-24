-- TimelyScreen commitment engine.
--
-- Everything that decides whether a passcode can be read lives here, on the database clock.
-- ts_private is not exposed over the API. Signed-in users reach it only through public.ts_api,
-- which checks ownership on every call. The web server holds no privileged database key.

-- ---------------------------------------------------------------- plans and entitlements

create table ts_private.plans (
  id text primary key,
  max_devices int not null check (max_devices > 0),
  max_days int not null check (max_days between 1 and 365)
);
insert into ts_private.plans values
  ('monthly', 5, 30), ('semiannual', 5, 180), ('annual', 5, 365), ('lifetime', 10, 365);

create table ts_private.entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_id text references ts_private.plans(id),
  status text not null default 'none',
  customer_id text unique,
  subscription_id text,
  payment_intent_id text,
  period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  last_event_at timestamptz,
  updated_at timestamptz not null default now()
);
create table ts_private.billing_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- devices

create table ts_private.devices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(name) between 1 and 48),
  kind text not null check (kind in ('iphone', 'ipad', 'mac')),
  os text not null check (os in ('27', '26')),
  status text not null default 'draft' check (status in ('draft', 'configuring', 'ready_for_passcode',
    'passcode_issued', 'awaiting_confirmation', 'recovery_required', 'active', 'extended', 'revealed', 'completed')),
  days int check (days between 1 and 365),
  recovery text check (recovery in ('own', 'partner')),
  restrictions jsonb not null default '{}',
  guide_step int not null default 0 check (guide_step between 0 and 200),
  terms_accepted_at timestamptz,
  secret_id uuid unique references vault.secrets(id) on delete restrict,
  issued_at timestamptz,
  started_at timestamptz,
  unlock_at timestamptz,
  extensions int not null default 0,
  revealed_at timestamptz,
  purge_after timestamptz,
  created_at timestamptz not null default now(),
  -- A running commitment always has a code and an end date.
  check (status not in ('active', 'extended') or (secret_id is not null and unlock_at is not null))
);
create index on ts_private.devices(owner_id);

-- Codes replaced during setup. Kept because the phone may have accepted one after all.
create table ts_private.retired_codes (
  secret_id uuid primary key references vault.secrets(id) on delete restrict,
  device_id uuid not null references ts_private.devices(id) on delete restrict,
  retired_at timestamptz not null default now()
);
create index on ts_private.retired_codes(device_id);

-- State changes only. Never codes, instructions or browsing choices.
create table ts_private.device_events (
  id bigint generated always as identity primary key,
  device_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  from_status text,
  to_status text not null,
  at timestamptz not null default now()
);
create index on ts_private.device_events(owner_id, to_status, at);

create table ts_private.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null check (char_length(email) between 3 and 254),
  message text not null check (char_length(message) between 10 and 4000),
  created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['plans','entitlements','billing_events','devices','retired_codes','device_events','support_requests'] loop
    execute format('alter table ts_private.%I enable row level security', t);
    execute format('revoke all on ts_private.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- Carry existing commitments over with the same id, code and dates, then retire the old API.
insert into ts_private.devices (id, owner_id, name, kind, os, status, days, recovery, secret_id,
  issued_at, started_at, unlock_at, revealed_at, terms_accepted_at, created_at)
select id, owner_id, device, case when device ilike '%ipad%' then 'ipad' else 'iphone' end, '27',
  case when revealed_at is not null then 'revealed'
       when unlock_at is not null then 'active'
       when issued_at is not null then 'recovery_required'
       else 'configuring' end,
  days, 'own', secret_id, issued_at,
  case when unlock_at is not null then unlock_at - days * interval '24 hours' end,
  unlock_at, revealed_at, created_at, created_at
from ts_private.commitments;
drop function public.timelyscreen(text, uuid, text, int);
drop function ts_private.manage(text, uuid, text, int);
drop function ts_private.cues(text, int);
drop table ts_private.commitments;

-- ---------------------------------------------------------------- helpers

-- The hint is a stable code for the app; the message is written for customers.
create function ts_private.fail(code text, message text) returns void
language plpgsql set search_path = '' as $$
begin raise exception using errcode = 'P0001', message = message, hint = code; end $$;

-- Unbiased random integer in [0, n) from the cryptographic generator.
create function ts_private.rnd(n int) returns int
language plpgsql volatile set search_path = '' as $$
declare b bytea; v bigint; top bigint := (4294967296 / n) * n;
begin
  loop
    b := extensions.gen_random_bytes(4);
    v := get_byte(b,0)::bigint * 16777216 + get_byte(b,1) * 65536 + get_byte(b,2) * 256 + get_byte(b,3);
    if v < top then return (v % n)::int; end if;
  end loop;
end $$;

-- One spoken instruction for a digit: d4 = "tap four", m4b = a sum, lH = "the key with H".
create function ts_private.cue(digit int, letters boolean) returns text
language plpgsql volatile set search_path = '' as $$
declare
  keys text[] := array['ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'];
  roll int := ts_private.rnd(100);
  k text;
begin
  if letters and digit >= 2 and roll < 40 then
    k := keys[digit - 1];
    return 'l' || substr(k, ts_private.rnd(length(k)) + 1, 1);
  end if;
  if roll < 85 then return 'm' || digit || substr('abcd', ts_private.rnd(4) + 1, 1); end if;
  return 'd' || digit;
end $$;

-- Ten instructions that leave exactly this code on the keypad: four digits plus three decoys,
-- each deleted again. Apple submits on the fourth digit, so the entry may only be four long
-- after the very last instruction. A decoy pair is used only while at most one digit is entered.
create function ts_private.instructions(pin text, letters boolean) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  decoys int[] := array[0, 0, 0];
  out text[] := '{}';
  c int; slot int;
begin
  for i in 1..3 loop slot := ts_private.rnd(3) + 1; decoys[slot] := decoys[slot] + 1; end loop;
  for i in 0..3 loop
    c := case when i < 3 then decoys[i + 1] else 0 end;
    while c > 0 loop
      if c >= 2 and i <= 1 and ts_private.rnd(2) = 0 then
        out := out || array[ts_private.cue(ts_private.rnd(10), letters), ts_private.cue(ts_private.rnd(10), letters), 'x', 'x'];
        c := c - 2;
      else
        out := out || array[ts_private.cue(ts_private.rnd(10), letters), 'x'];
        c := c - 1;
      end if;
    end loop;
    out := out || ts_private.cue(substr(pin, i + 1, 1)::int, letters);
  end loop;
  return to_jsonb(out);
end $$;

create function ts_private.status_of(d ts_private.devices) returns text
language sql stable set search_path = '' as $$
  select case when d.status in ('active', 'extended') and d.unlock_at <= now() then 'expired' else d.status end
$$;

create function ts_private.device_json(d ts_private.devices) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', d.id, 'name', d.name, 'kind', d.kind, 'os', d.os,
    'status', ts_private.status_of(d), 'days', d.days, 'recovery', d.recovery,
    'restrictions', d.restrictions, 'guideStep', d.guide_step, 'issuedAt', d.issued_at,
    'startedAt', d.started_at, 'unlockAt', d.unlock_at, 'extensions', d.extensions,
    'purgeAfter', d.purge_after, 'hasCode', d.secret_id is not null,
    'earlierCodes', (select count(*) from ts_private.retired_codes r where r.device_id = d.id))
$$;

create function ts_private.move(d ts_private.devices, target text) returns void
language plpgsql set search_path = '' as $$
begin
  update ts_private.devices set status = target where id = d.id;
  insert into ts_private.device_events(device_id, owner_id, from_status, to_status)
  values (d.id, d.owner_id, ts_private.status_of(d), target);
end $$;

create function ts_private.read_code(which uuid) returns text
language plpgsql stable set search_path = '' as $$
declare pin text;
begin
  select decrypted_secret into strict pin from vault.decrypted_secrets where id = which;
  return pin;
end $$;

create function ts_private.retire(d ts_private.devices) returns void
language plpgsql set search_path = '' as $$
begin
  if d.secret_id is null then return; end if;
  insert into ts_private.retired_codes(secret_id, device_id) values (d.secret_id, d.id);
  update ts_private.devices set secret_id = null, issued_at = null, revealed_at = null where id = d.id;
end $$;

create function ts_private.purge(target uuid) returns void
language plpgsql set search_path = '' as $$
declare ids uuid[];
begin
  select array_agg(s) into ids from (
    select secret_id s from ts_private.retired_codes where device_id = target
    union all select secret_id from ts_private.devices where id = target and secret_id is not null) x;
  delete from ts_private.retired_codes where device_id = target;
  update ts_private.devices set secret_id = null, purge_after = null where id = target;
  delete from vault.secrets where id = any(ids);
end $$;

-- A failed renewal keeps access for seven days while the card is retried.
create function ts_private.access(uid uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce((
    select jsonb_build_object('plan', e.plan_id, 'status', e.status, 'periodEnd', e.period_end,
      'cancelAtPeriodEnd', e.cancel_at_period_end, 'customer', e.customer_id is not null,
      'entitled', ok, 'maxDevices', case when ok then p.max_devices else 0 end,
      'maxDays', case when ok then p.max_days else 0 end)
    from ts_private.entitlements e left join ts_private.plans p on p.id = e.plan_id
    cross join lateral (select p.id is not null and e.status in ('active', 'trialing', 'past_due')
      and (e.period_end is null or e.period_end + interval '7 days' > now()) as ok) x
    where e.user_id = uid),
    jsonb_build_object('plan', null, 'status', 'none', 'periodEnd', null, 'cancelAtPeriodEnd', false,
      'customer', false, 'entitled', false, 'maxDevices', 0, 'maxDays', 0))
$$;

-- ---------------------------------------------------------------- customer API

create function ts_private.api(op text, args jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  d ts_private.devices;
  plan jsonb;
  st text;
  pin text;
  first jsonb;
  second jsonb;
  n int;
  secret uuid;
begin
  if uid is null then perform ts_private.fail('signed_out', 'Please sign in again.'); end if;
  plan := ts_private.access(uid);

  if op = 'overview' then
    for d in select * from ts_private.devices where owner_id = uid and status = 'completed' and purge_after <= now() for update loop
      perform ts_private.purge(d.id);
    end loop;
    return jsonb_build_object('now', now(), 'account', plan, 'devices', coalesce((
      select jsonb_agg(ts_private.device_json(x) order by x.created_at) from ts_private.devices x where owner_id = uid), '[]'));
  end if;

  if op = 'support' then
    if (select count(*) from ts_private.support_requests where user_id = uid and created_at > now() - interval '1 day') >= 5 then
      perform ts_private.fail('rate_limited', 'You have sent several messages today. We will reply to those first.');
    end if;
    insert into ts_private.support_requests(user_id, email, message)
    select uid, u.email, trim(args->>'message') from auth.users u where u.id = uid;
    return 'true';
  end if;

  if op = 'delete_account' then
    perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
    if exists (select 1 from ts_private.devices where owner_id = uid
        and status in ('passcode_issued','awaiting_confirmation','recovery_required','active','extended','revealed')) then
      perform ts_private.fail('codes_held', 'We still hold a passcode for one of your devices. Finish with that device first, or you could be locked out of its settings.');
    end if;
    for d in select * from ts_private.devices where owner_id = uid loop perform ts_private.purge(d.id); end loop;
    delete from ts_private.devices where owner_id = uid;
    delete from auth.users where id = uid;
    return 'true';
  end if;

  if op = 'create' then
    perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
    if not (plan->>'entitled')::boolean then
      perform ts_private.fail('no_plan', 'Choose a plan to add a device.');
    end if;
    if (select count(*) from ts_private.devices where owner_id = uid) >= (plan->>'maxDevices')::int then
      perform ts_private.fail('device_limit', 'Your plan covers ' || (plan->>'maxDevices') || ' devices. Remove one you have finished with to add another.');
    end if;
    if coalesce(char_length(trim(args->>'name')), 0) not between 1 and 48 then
      perform ts_private.fail('invalid', 'Give your device a name of up to 48 characters.');
    end if;
    if coalesce(args->>'kind', '') not in ('iphone', 'ipad', 'mac') or coalesce(args->>'os', '') not in ('27', '26') then
      perform ts_private.fail('invalid', 'Choose your device and its software version.');
    end if;
    insert into ts_private.devices(owner_id, name, kind, os)
    values (uid, trim(args->>'name'), args->>'kind', args->>'os') returning * into d;
    insert into ts_private.device_events(device_id, owner_id, to_status) values (d.id, uid, 'draft');
    return ts_private.device_json(d);
  end if;

  -- Every remaining operation acts on one device, locked so that two tabs cannot race.
  select * into d from ts_private.devices where id = (args->>'id')::uuid and owner_id = uid for update;
  if not found then perform ts_private.fail('not_found', 'We could not find that device.'); end if;
  st := ts_private.status_of(d);

  case op
  when 'rename' then
    if coalesce(char_length(trim(args->>'name')), 0) not between 1 and 48 then
      perform ts_private.fail('invalid', 'Give your device a name of up to 48 characters.');
    end if;
    update ts_private.devices set name = trim(args->>'name') where id = d.id;

  when 'configure' then
    if st not in ('draft', 'configuring', 'ready_for_passcode') then
      perform ts_private.fail('wrong_state', 'These choices can no longer be changed.');
    end if;
    n := (args->>'days')::int;
    if n is null or n < 1 or n > 365 or coalesce(args->>'recovery', '') not in ('own', 'partner')
      or jsonb_typeof(args->'restrictions') is distinct from 'object' or length(args->>'restrictions') > 600 then
      perform ts_private.fail('invalid', 'Check your choices and try again.');
    end if;
    if n > (plan->>'maxDays')::int then
      perform ts_private.fail('day_limit', case when (plan->>'entitled')::boolean
        then 'Your plan allows up to ' || (plan->>'maxDays') || ' days at a time.' else 'Your plan has ended. Renew it to continue.' end);
    end if;
    if (args->>'terms')::boolean is not true then
      perform ts_private.fail('terms', 'Please confirm that you understand the commitment.');
    end if;
    update ts_private.devices set days = n, recovery = args->>'recovery', restrictions = args->'restrictions',
      terms_accepted_at = now(), guide_step = 0 where id = d.id;
    if st <> 'configuring' then perform ts_private.move(d, 'configuring'); end if;

  when 'progress' then
    if st = 'configuring' then
      update ts_private.devices set guide_step = greatest(0, least(200, (args->>'step')::int)) where id = d.id;
    end if;

  when 'ready' then
    if st = 'configuring' then perform ts_private.move(d, 'ready_for_passcode');
    elsif st <> 'ready_for_passcode' then perform ts_private.fail('wrong_state', 'This device has moved on to another step.'); end if;

  when 'issue' then
    if st <> 'ready_for_passcode' then
      perform ts_private.fail('already_issued', 'Instructions were already played for this device.');
    end if;
    if d.days > (plan->>'maxDays')::int then
      perform ts_private.fail('no_plan', 'Your plan does not cover this commitment. Check your plan to continue.');
    end if;
    if (select count(*) from ts_private.device_events where owner_id = uid and to_status = 'passcode_issued'
        and at > now() - interval '1 day') >= 12 then
      perform ts_private.fail('rate_limited', 'That is a lot of attempts for one day. Please try again tomorrow, or contact us for help.');
    end if;
    -- Never repeat a code this device has already heard.
    loop
      pin := lpad(ts_private.rnd(10000)::text, 4, '0');
      exit when not exists (select 1 from ts_private.retired_codes r where r.device_id = d.id
        and ts_private.read_code(r.secret_id) = pin);
    end loop;
    secret := vault.create_secret(pin);
    update ts_private.devices set secret_id = secret, issued_at = now() where id = d.id;
    perform ts_private.move(d, 'passcode_issued');
    -- Mac keyboards have no letters under the numbers.
    first := ts_private.instructions(pin, d.kind <> 'mac');
    loop second := ts_private.instructions(pin, d.kind <> 'mac'); exit when second <> first; end loop;
    return jsonb_build_object('passes', jsonb_build_array(first, second));

  when 'played' then
    if st = 'passcode_issued' then perform ts_private.move(d, 'awaiting_confirmation');
    elsif st <> 'awaiting_confirmation' then perform ts_private.fail('wrong_state', 'This device has moved on to another step.'); end if;

  when 'interrupted' then
    if st in ('passcode_issued', 'awaiting_confirmation') then perform ts_private.move(d, 'recovery_required');
    elsif st <> 'recovery_required' then perform ts_private.fail('wrong_state', 'This device has moved on to another step.'); end if;

  when 'resolve' then
    if st <> 'recovery_required' then perform ts_private.fail('wrong_state', 'This device has moved on to another step.'); end if;
    case args->>'answer'
    when 'set' then perform ts_private.move(d, 'awaiting_confirmation');
    when 'not_set' then perform ts_private.retire(d); perform ts_private.move(d, 'ready_for_passcode');
    when 'show' then -- No commitment has started, so the owner may always have the code back.
      update ts_private.devices set revealed_at = now() where id = d.id;
      perform ts_private.move(d, 'revealed');
    else perform ts_private.fail('invalid', 'Choose what your device shows.');
    end case;

  when 'activate' then
    if st not in ('active', 'extended') then
      if st <> 'awaiting_confirmation' then perform ts_private.fail('wrong_state', 'Finish the passcode step first.'); end if;
      if (args->>'confirmed')::boolean is not true then perform ts_private.fail('invalid', 'Check each item before you start.'); end if;
      update ts_private.devices set started_at = now(), unlock_at = now() + d.days * interval '24 hours' where id = d.id;
      perform ts_private.move(d, 'active');
    end if;

  when 'extend' then
    if st <> 'expired' then perform ts_private.fail('wrong_state', 'Only a commitment that has just ended can be extended.'); end if;
    n := (args->>'days')::int;
    if n is null or n < 1 then perform ts_private.fail('invalid', 'Choose how many days to add.'); end if;
    if n > (plan->>'maxDays')::int then
      perform ts_private.fail(case when (plan->>'entitled')::boolean then 'day_limit' else 'no_plan' end,
        case when (plan->>'entitled')::boolean then 'Your plan allows up to ' || (plan->>'maxDays') || ' days at a time.'
        else 'Your plan has ended. You can still get your passcode, or renew to extend.' end);
    end if;
    update ts_private.devices set days = n, unlock_at = now() + n * interval '24 hours', extensions = extensions + 1 where id = d.id;
    perform ts_private.move(d, 'extended');

  when 'reveal' then
    -- Deliberately independent of billing: an ended plan never withholds a code.
    if st in ('active', 'extended') then perform ts_private.fail('still_locked', 'This commitment has not ended yet.'); end if;
    if st not in ('expired', 'revealed', 'completed') or d.secret_id is null then
      perform ts_private.fail('wrong_state', 'There is no passcode to show for this device.');
    end if;
    if st = 'expired' then
      update ts_private.devices set revealed_at = now() where id = d.id;
      perform ts_private.move(d, 'revealed');
    end if;
    return jsonb_build_object('code', ts_private.read_code(d.secret_id), 'earlier', coalesce((
      select jsonb_agg(ts_private.read_code(secret_id) order by retired_at desc)
      from ts_private.retired_codes where device_id = d.id), '[]'));

  when 'complete' then
    if st <> 'completed' then
      if st <> 'revealed' then perform ts_private.fail('wrong_state', 'Show the passcode and use it on your device first.'); end if;
      if (args->>'confirmed')::boolean is not true then perform ts_private.fail('invalid', 'Confirm that the passcode is off on your device.'); end if;
      -- Codes stay available for a week in case this was pressed by mistake.
      update ts_private.devices set purge_after = now() + interval '7 days' where id = d.id;
      perform ts_private.move(d, 'completed');
    end if;

  when 'restart' then
    if st <> 'completed' then perform ts_private.fail('wrong_state', 'Finish with the current passcode first.'); end if;
    perform ts_private.purge(d.id);
    update ts_private.devices set issued_at = null, started_at = null, unlock_at = null, extensions = 0,
      revealed_at = null, guide_step = 0, terms_accepted_at = null where id = d.id;
    perform ts_private.move(d, 'draft');

  when 'remove' then
    if st not in ('draft', 'configuring', 'ready_for_passcode', 'completed') then
      perform ts_private.fail('codes_held', 'We still hold the passcode for this device. Finish with it before removing the device.');
    end if;
    if (d.secret_id is not null or exists (select 1 from ts_private.retired_codes r where r.device_id = d.id))
      and (args->>'confirmed')::boolean is not true then
      perform ts_private.fail('confirm_remove', 'Confirm that your device no longer has a Screen Time passcode from TimelyScreen.');
    end if;
    perform ts_private.purge(d.id);
    delete from ts_private.devices where id = d.id;
    return 'true';

  else perform ts_private.fail('invalid', 'Unknown action.');
  end case;

  select * into d from ts_private.devices where id = d.id;
  return ts_private.device_json(d);
end $$;

create function public.ts_api(op text, args jsonb default '{}') returns jsonb
language sql security invoker set search_path = '' as $$ select ts_private.api(op, args) $$;

-- Someone who cannot sign in still needs a way to reach us. Capped per address and overall.
create function ts_private.contact(sender text, body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(sender, '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(sender) > 254 then
    perform ts_private.fail('invalid', 'Enter an email address we can reply to.');
  end if;
  if coalesce(length(trim(body)), 0) not between 10 and 4000 then
    perform ts_private.fail('invalid', 'Tell us a little more so that we can help.');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ts_contact', 0));
  if (select count(*) from ts_private.support_requests where user_id is null and lower(email) = lower(sender) and created_at > now() - interval '1 day') >= 3
    or (select count(*) from ts_private.support_requests where user_id is null and created_at > now() - interval '1 day') >= 200 then
    perform ts_private.fail('rate_limited', 'We have several messages waiting already. We will reply to those first.');
  end if;
  insert into ts_private.support_requests(email, message) values (sender, trim(body));
end $$;
create function public.ts_contact(sender text, body text) returns void
language sql security invoker set search_path = '' as $$ select ts_private.contact(sender, body) $$;

-- ---------------------------------------------------------------- Stripe webhook

-- The signature is checked here, against a secret in Vault, so the web server needs no
-- privileged key. An unsigned or replayed call changes nothing.
create function ts_private.billing(body text, signature text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  secret text; stamp text; good text; part text; matched boolean := false;
  ev jsonb; obj jsonb; at timestamptz; uid uuid; cust text; plan text; e ts_private.entitlements; stale text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'stripe_webhook_secret';
  if secret is null then perform ts_private.fail('not_configured', 'Billing is not configured.'); end if;
  stamp := substring(signature from '(?:^|,)t=([0-9]{1,12})(?:,|$)');
  if stamp is null or abs(extract(epoch from now()) - stamp::bigint) > 300 then
    perform ts_private.fail('bad_signature', 'Invalid signature.');
  end if;
  good := encode(extensions.hmac(convert_to(stamp || '.' || body, 'UTF8'), convert_to(secret, 'UTF8'), 'sha256'), 'hex');
  foreach part in array string_to_array(signature, ',') loop
    -- Comparing hashes of both values keeps the comparison time independent of the secret.
    if left(part, 3) = 'v1=' and extensions.digest(substr(part, 4), 'sha256') = extensions.digest(good, 'sha256') then matched := true; end if;
  end loop;
  if not matched then perform ts_private.fail('bad_signature', 'Invalid signature.'); end if;

  ev := body::jsonb; obj := ev->'data'->'object'; at := to_timestamp((ev->>'created')::bigint);
  insert into ts_private.billing_events(id, type) values (ev->>'id', ev->>'type') on conflict do nothing;
  if not found then return '{"duplicate":true}'; end if;

  cust := obj->>'customer';
  uid := coalesce(obj->>'client_reference_id', obj->'metadata'->>'user_id')::uuid;
  if uid is null then select user_id into uid from ts_private.entitlements where customer_id = cust; end if;
  if uid is null or not exists (select 1 from auth.users where id = uid) then return '{"ignored":"unknown customer"}'; end if;
  insert into ts_private.entitlements(user_id) values (uid) on conflict do nothing;
  select * into e from ts_private.entitlements where user_id = uid for update;

  if ev->>'type' in ('checkout.session.completed', 'checkout.session.async_payment_succeeded') then
    update ts_private.entitlements set customer_id = coalesce(cust, customer_id), updated_at = now() where user_id = uid;
    if obj->>'mode' = 'payment' and obj->>'payment_status' in ('paid', 'no_payment_required') then
      if e.status in ('active', 'trialing', 'past_due') then stale := e.subscription_id; end if;
      update ts_private.entitlements set plan_id = 'lifetime', status = 'active', period_end = null, subscription_id = null,
        cancel_at_period_end = false, payment_intent_id = obj->>'payment_intent' where user_id = uid;
      return jsonb_build_object('ok', true, 'cancel', stale);
    end if;

  elsif ev->>'type' like 'customer.subscription.%' then
    -- Lifetime access outranks any older subscription.
    if e.plan_id = 'lifetime' and e.status = 'active' then return '{"ignored":"lifetime"}'; end if;
    if e.subscription_id = obj->>'id' and (e.status = 'canceled' or e.last_event_at > at) then return '{"ignored":"stale"}'; end if;
    if e.subscription_id <> obj->>'id' and e.status in ('active', 'trialing', 'past_due')
      and obj->>'status' not in ('active', 'trialing') then return '{"ignored":"other subscription"}'; end if;
    plan := obj#>>'{items,data,0,price,lookup_key}';
    plan := regexp_replace(plan, '^timelyscreen_', '');
    if not exists (select 1 from ts_private.plans p where p.id = plan) then perform ts_private.fail('unknown_plan', 'Unknown price.'); end if;
    update ts_private.entitlements set plan_id = plan, status = obj->>'status', customer_id = coalesce(cust, customer_id),
      subscription_id = obj->>'id', last_event_at = at, updated_at = now(),
      period_end = to_timestamp(coalesce(obj#>>'{items,data,0,current_period_end}', obj->>'current_period_end')::bigint),
      cancel_at_period_end = coalesce((obj->>'cancel_at_period_end')::boolean, false) or obj->>'cancel_at' is not null
    where user_id = uid;

  elsif ev->>'type' = 'charge.refunded' and (obj->>'refunded')::boolean and obj->>'payment_intent' = e.payment_intent_id then
    update ts_private.entitlements set status = 'refunded', updated_at = now() where user_id = uid;
  end if;
  return '{"ok":true}';
end $$;

create function public.ts_billing_webhook(body text, signature text) returns jsonb
language sql security invoker set search_path = '' as $$ select ts_private.billing(body, signature) $$;

-- Customer and subscription ids for the signed-in user, for checkout and the billing portal.
create function ts_private.billing_ids() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('customer', customer_id, 'subscription',
    case when status in ('active', 'trialing', 'past_due', 'unpaid', 'paused') then subscription_id end)
  from ts_private.entitlements where user_id = auth.uid()
$$;
create function public.ts_billing_ids() returns jsonb
language sql stable security invoker set search_path = '' as $$ select ts_private.billing_ids() $$;

-- ---------------------------------------------------------------- operator tools (SQL editor only)

-- Give someone access without payment: select ts_private.grant_access('person@example.com', 'annual', now() + interval '1 year');
create function ts_private.grant_access(person text, plan text, until timestamptz) returns void
language sql set search_path = '' as $$
  insert into ts_private.entitlements(user_id, plan_id, status, period_end)
  select id, plan, 'active', until from auth.users where lower(email) = lower(person)
  on conflict (user_id) do update set plan_id = excluded.plan_id, status = 'active', period_end = excluded.period_end
$$;
-- Emergency release after support has verified the owner. Ends the commitment now; reads no code.
create function ts_private.emergency_release(device uuid) returns void
language plpgsql set search_path = '' as $$
declare d ts_private.devices;
begin
  select * into strict d from ts_private.devices where id = device and status in ('active', 'extended') for update;
  update ts_private.devices set unlock_at = now() where id = device;
  insert into ts_private.device_events(device_id, owner_id, from_status, to_status) values (d.id, d.owner_id, d.status, 'emergency_release');
end $$;

-- ---------------------------------------------------------------- grants

revoke execute on all functions in schema ts_private from public, anon, authenticated;
revoke execute on function public.ts_api(text, jsonb), public.ts_billing_webhook(text, text), public.ts_billing_ids(), public.ts_contact(text, text) from public, anon, authenticated;
grant usage on schema ts_private to authenticated, anon;
grant execute on function ts_private.api(text, jsonb), public.ts_api(text, jsonb),
  ts_private.billing_ids(), public.ts_billing_ids() to authenticated;
grant execute on function ts_private.billing(text, text), public.ts_billing_webhook(text, text) to anon;
grant execute on function ts_private.contact(text, text), public.ts_contact(text, text) to anon, authenticated;
