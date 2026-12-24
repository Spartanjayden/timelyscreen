-- Adds validation, support tickets, email, history, an audit trail, an emergency route and split
-- recovery. Only adds: the app version released before this keeps working against it.
create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ---------------------------------------------------------------- tables

-- Switches and addresses that differ between projects. Secrets belong in Vault, not here.
create table ts_private.settings (key text primary key, value text not null);
insert into ts_private.settings values
  ('site_url', 'https://timelyscreen.vercel.app'),
  ('mail_endpoint', 'https://api.resend.com/emails'),
  ('mail_from', ''),      -- 'DETOXXX <hello@example.com>'
  ('team_email', ''),     -- where new support messages are announced
  ('solo_lock', 'off');   -- stays off until it is proven on real hardware (IPHONE_TEST.md)

alter table ts_private.devices drop constraint devices_recovery_check;
alter table ts_private.devices add constraint devices_recovery_check check (recovery in ('own', 'partner', 'solo'));
alter table ts_private.devices
  add column practiced_at timestamptz,
  add column share_id uuid unique references vault.secrets(id) on delete restrict,
  add column end_notice_for timestamptz,
  add column sealed text,             -- the code, locked by a public time service we do not run
  add column sealed_until timestamptz;

-- One row per commitment. It outlives the device, so that history is not lost by tidying up.
create table ts_private.history (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null,
  device_name text not null,
  kind text not null,
  started_at timestamptz not null,
  ends_at timestamptz not null,
  days int not null,               -- everything committed so far, extensions included
  done_days int not null default 0, -- the part already completed when it was last extended
  extensions int not null default 0,
  ended_early_at timestamptz
);
create index on ts_private.history(owner_id, started_at);
create index on ts_private.history(device_id);
insert into ts_private.history(owner_id, device_id, device_name, kind, started_at, ends_at, days, extensions)
select owner_id, id, name, kind, started_at, unlock_at, days, extensions
from ts_private.devices where started_at is not null and unlock_at is not null and days is not null;
-- Nobody is emailed about a commitment that ended before email existed.
update ts_private.devices set end_notice_for = unlock_at where unlock_at <= now();

-- Who did what. Never holds a code, a password half or a message.
create table ts_private.audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,                       -- null means the system or the SQL editor
  role text not null check (role in ('owner', 'operator', 'system')),
  action text not null,
  device_id uuid,
  owner_id uuid references auth.users(id) on delete set null,
  note text
);
create index on ts_private.audit(owner_id, at);

create table ts_private.operators (user_id uuid primary key references auth.users(id) on delete cascade, added_at timestamptz not null default now());

create function ts_private.reference() returns text
language plpgsql volatile set search_path = '' as $$
declare s text := '';
begin
  for i in 1..6 loop s := s || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ts_private.rnd(32) + 1, 1); end loop;
  return 'DX-' || s;
end $$;
alter table ts_private.support_requests
  add column reference text not null unique default ts_private.reference(),
  add column topic text not null default 'other' check (topic in ('setup', 'passcode', 'emergency', 'billing', 'account', 'other')),
  add column status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  add column updated_at timestamptz not null default now();
update ts_private.support_requests set updated_at = created_at;
create table ts_private.support_events (
  id bigint generated always as identity primary key,
  ticket_id uuid not null references ts_private.support_requests(id) on delete cascade,
  at timestamptz not null default now(),
  author text not null check (author in ('customer', 'team')),
  body text not null check (char_length(body) between 1 and 4000)
);
create index on ts_private.support_events(ticket_id, at);

create table ts_private.outbox (
  id uuid primary key default gen_random_uuid(),
  recipient text not null,
  template text not null,
  data jsonb not null default '{}',
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed', 'expired')),
  attempts int not null default 0,
  next_at timestamptz not null default now(),
  request_id bigint,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index on ts_private.outbox(status, next_at);

create table ts_private.emergencies (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references ts_private.devices(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('safety', 'health', 'work', 'other')),
  token_hash bytea,
  requested_at timestamptz not null default now(),
  confirmed_at timestamptz,
  release_at timestamptz,
  cancelled_at timestamptz,
  released_at timestamptz
);
create unique index emergencies_one_open on ts_private.emergencies(device_id) where cancelled_at is null and released_at is null;
create index on ts_private.emergencies(owner_id, requested_at);

do $$ declare t text; begin
  foreach t in array array['settings','history','audit','operators','support_events','outbox','emergencies'] loop
    execute format('alter table ts_private.%I enable row level security', t);
    execute format('revoke all on ts_private.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- helpers

create function ts_private.setting(name text) returns text
language sql stable set search_path = '' as $$ select value from ts_private.settings where key = name $$;

-- Email works only with both a sender and a provider key. The app asks before promising any.
create function ts_private.mail_ready() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(ts_private.setting('mail_from'), '') <> '' and exists (select 1 from vault.secrets where name = 'email_api_key')
$$;
create function ts_private.mail(recipient text, template text, data jsonb default '{}') returns void
language sql set search_path = '' as $$
  insert into ts_private.outbox(recipient, template, data) select recipient, template, data where coalesce(recipient, '') <> ''
$$;
create function ts_private.mail_owner(uid uuid, template text, data jsonb default '{}') returns void
language sql set search_path = '' as $$ select ts_private.mail(email, template, data) from auth.users where id = uid $$;

create function ts_private.log(role text, action text, d ts_private.devices, note text default null) returns void
language sql set search_path = '' as $$
  insert into ts_private.audit(actor, role, action, device_id, owner_id, note) values (auth.uid(), role, action, d.id, d.owner_id, note)
$$;

-- Keeps only the choices we know, and refuses ones that make no sense. A list of websites means
-- nothing without the website filter, so it goes when the filter goes.
create function ts_private.restrictions(raw jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare k text; clean jsonb := '{}'; n int; s jsonb := raw->'schedule';
begin
  if jsonb_typeof(raw) is distinct from 'object' then perform ts_private.fail('invalid', 'Check your choices and try again.'); end if;
  foreach k in array array['web', 'sites', 'install', 'remove', 'account'] loop
    if raw ? k and jsonb_typeof(raw->k) <> 'boolean' then perform ts_private.fail('invalid', 'Check your choices and try again.'); end if;
    if raw->k = 'true' and (k <> 'sites' or raw->'web' = 'true') then clean := clean || jsonb_build_object(k, true); end if;
  end loop;
  if coalesce(raw->'limits', 'null') not in ('null', 'false') then
    if jsonb_typeof(raw->'limits') <> 'number' or raw->>'limits' !~ '^[0-9]{1,4}$' then perform ts_private.fail('invalid', 'Choose a daily time between 5 minutes and 8 hours.'); end if;
    n := (raw->>'limits')::int;
    if n not between 5 and 480 then perform ts_private.fail('invalid', 'Choose a daily time between 5 minutes and 8 hours.'); end if;
    clean := clean || jsonb_build_object('limits', n);
  end if;
  if coalesce(s, 'null') not in ('null', 'false') then
    if jsonb_typeof(s) <> 'array' or jsonb_array_length(s) <> 2 or coalesce(s->>0, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      or coalesce(s->>1, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or s->>0 = s->>1 then
      perform ts_private.fail('invalid', 'Choose two different times for your schedule.');
    end if;
    clean := clean || jsonb_build_object('schedule', s);
  end if;
  if clean = '{}' then perform ts_private.fail('invalid', 'Choose at least one thing to restrict.'); end if;
  return clean;
end $$;

-- Where an emergency request stands. A confirmation link lasts an hour, and an opened release two
-- days, so that nobody can arrange a way out on day one and keep it in their pocket.
create function ts_private.emergency_of(device uuid) returns jsonb
language sql stable set search_path = '' as $$
  select case
    when e.confirmed_at is null and e.requested_at > now() - interval '1 hour' then jsonb_build_object('stage', 'confirm', 'requestedAt', e.requested_at)
    when e.confirmed_at is not null and e.release_at > now() then jsonb_build_object('stage', 'waiting', 'releaseAt', e.release_at)
    when e.confirmed_at is not null and e.release_at + interval '48 hours' > now() then jsonb_build_object('stage', 'open', 'closesAt', e.release_at + interval '48 hours')
  end
  from ts_private.emergencies e where e.device_id = device and e.cancelled_at is null and e.released_at is null
$$;

create or replace function ts_private.device_json(d ts_private.devices) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', d.id, 'name', d.name, 'kind', d.kind, 'os', d.os,
    'status', ts_private.status_of(d), 'days', d.days, 'recovery', d.recovery,
    'restrictions', d.restrictions, 'guideStep', d.guide_step, 'issuedAt', d.issued_at,
    'startedAt', d.started_at, 'unlockAt', d.unlock_at, 'extensions', d.extensions,
    'purgeAfter', d.purge_after, 'hasCode', d.secret_id is not null, 'hasShare', d.share_id is not null, 'sealedUntil', d.sealed_until,
    'emergency', case when d.status in ('active', 'extended') and d.unlock_at > now() then ts_private.emergency_of(d.id) end,
    'earlierCodes', (select count(*) from ts_private.retired_codes r where r.device_id = d.id))
$$;

create or replace function ts_private.purge(target uuid) returns void
language plpgsql set search_path = '' as $$
declare ids uuid[];
begin
  select array_agg(s) into ids from (
    select secret_id s from ts_private.retired_codes where device_id = target
    union all select secret_id from ts_private.devices where id = target and secret_id is not null
    union all select share_id from ts_private.devices where id = target and share_id is not null) x;
  delete from ts_private.retired_codes where device_id = target;
  update ts_private.devices set secret_id = null, share_id = null, purge_after = null,
    sealed = null, sealed_until = null where id = target;
  delete from vault.secrets where id = any(ids);
end $$;

-- Opens a ticket and tells both sides. Pressing send twice gives the same reference.
create function ts_private.ticket(uid uuid, sender text, topic text, body text) returns jsonb
language plpgsql set search_path = '' as $$
declare t ts_private.support_requests; about text := coalesce(nullif(topic, ''), 'other');
begin
  if about not in ('setup', 'passcode', 'emergency', 'billing', 'account', 'other') then about := 'other'; end if;
  select * into t from ts_private.support_requests r where r.user_id is not distinct from uid and lower(r.email) = lower(sender)
    and r.message = body and r.created_at > now() - interval '10 minutes' limit 1;
  if not found then
    insert into ts_private.support_requests(user_id, email, message, topic) values (uid, sender, body, about) returning * into t;
    insert into ts_private.support_events(ticket_id, author, body) values (t.id, 'customer', body);
    perform ts_private.mail(sender, 'ticket_received', jsonb_build_object('reference', t.reference));
    perform ts_private.mail(ts_private.setting('team_email'), 'ticket_team', jsonb_build_object('reference', t.reference, 'topic', t.topic));
  end if;
  return jsonb_build_object('reference', t.reference, 'mail', ts_private.mail_ready());
end $$;
insert into ts_private.support_events(ticket_id, at, author, body) select id, created_at, 'customer', message from ts_private.support_requests;

create function ts_private.ticket_json(t ts_private.support_requests) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'reference', t.reference, 'topic', t.topic, 'status', t.status, 'createdAt', t.created_at,
    'updatedAt', t.updated_at, 'events', (select jsonb_agg(jsonb_build_object('at', e.at, 'author', e.author, 'body', e.body) order by e.id)
      from ts_private.support_events e where e.ticket_id = t.id))
$$;

-- ---------------------------------------------------------------- customer API

create or replace function ts_private.api(op text, args jsonb) returns jsonb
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
  want jsonb;
  e ts_private.emergencies;
  raw text;
begin
  if uid is null then perform ts_private.fail('signed_out', 'Please sign in again.'); end if;
  plan := ts_private.access(uid);

  if op = 'overview' then
    for d in select * from ts_private.devices where owner_id = uid and status = 'completed' and purge_after <= now() for update loop
      perform ts_private.purge(d.id);
    end loop;
    return jsonb_build_object('now', now(), 'account', plan, 'devices', coalesce((
      select jsonb_agg(ts_private.device_json(x) order by x.created_at) from ts_private.devices x where owner_id = uid), '[]'),
      'history', coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'device', h.device_name, 'kind', h.kind, 'startedAt', h.started_at,
        'endsAt', h.ends_at, 'days', h.days, 'doneDays', case when h.ended_early_at is null and h.ends_at <= now() then h.days else h.done_days end,
        'extensions', h.extensions, 'endedEarlyAt', h.ended_early_at) order by h.started_at desc) from ts_private.history h where h.owner_id = uid), '[]'),
      'practiced', exists (select 1 from ts_private.history h where h.owner_id = uid)
        or exists (select 1 from ts_private.devices x where x.owner_id = uid and x.practiced_at is not null),
      'mail', ts_private.mail_ready(), 'soloLock', ts_private.setting('solo_lock') = 'on',
      'operator', exists (select 1 from ts_private.operators o where o.user_id = uid));
  end if;

  if op = 'support' then
    if (select count(*) from ts_private.support_requests where user_id = uid and created_at > now() - interval '1 day') >= 5 then
      perform ts_private.fail('rate_limited', 'You have sent several messages today. We will reply to those first.');
    end if;
    if coalesce(length(trim(args->>'message')), 0) not between 10 and 4000 then
      perform ts_private.fail('invalid', 'Tell us a little more so that we can help.');
    end if;
    return (select ts_private.ticket(uid, u.email, args->>'topic', trim(args->>'message')) from auth.users u where u.id = uid);
  end if;

  if op = 'tickets' then
    return coalesce((select jsonb_agg(ts_private.ticket_json(t) order by t.updated_at desc) from ts_private.support_requests t where t.user_id = uid), '[]');
  end if;

  if op = 'ticket_reply' then
    if coalesce(length(trim(args->>'message')), 0) not between 1 and 4000 then perform ts_private.fail('invalid', 'Write a message first.'); end if;
    if (select count(*) from ts_private.support_events v join ts_private.support_requests t on t.id = v.ticket_id
        where t.user_id = uid and v.author = 'customer' and v.at > now() - interval '1 day') >= 20 then
      perform ts_private.fail('rate_limited', 'You have sent several messages today. We will reply to those first.');
    end if;
    update ts_private.support_requests set status = 'open', updated_at = now() where id = (args->>'ticket')::uuid and user_id = uid returning reference into raw;
    if raw is null then perform ts_private.fail('not_found', 'We could not find that message.'); end if;
    insert into ts_private.support_events(ticket_id, author, body) values ((args->>'ticket')::uuid, 'customer', trim(args->>'message'));
    perform ts_private.mail(ts_private.setting('team_email'), 'ticket_team', jsonb_build_object('reference', raw, 'topic', 'reply'));
    return jsonb_build_object('reference', raw);
  end if;

  if op = 'delete_account' then
    perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
    if exists (select 1 from ts_private.devices where owner_id = uid
        and status in ('passcode_issued','awaiting_confirmation','recovery_required','active','extended','revealed')) then
      perform ts_private.fail('codes_held', 'We still hold a passcode for one of your devices. Finish with that device first, or you could be locked out of its settings.');
    end if;
    for d in select * from ts_private.devices where owner_id = uid loop perform ts_private.purge(d.id); end loop;
    delete from ts_private.devices where owner_id = uid;
    delete from ts_private.support_requests where user_id = uid;
    delete from ts_private.outbox where recipient = (select email from auth.users where id = uid) and template <> 'ticket_team';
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
    if n is null or n < 1 or n > 365 or coalesce(args->>'recovery', '') not in ('own', 'partner', 'solo')
      or coalesce(args->>'os', d.os) not in ('27', '26')
      or args->>'recovery' = 'solo' and ts_private.setting('solo_lock') <> 'on' then
      perform ts_private.fail('invalid', 'Check your choices and try again.');
    end if;
    want := ts_private.restrictions(args->'restrictions');
    if n > (plan->>'maxDays')::int then
      perform ts_private.fail('day_limit', case when (plan->>'entitled')::boolean
        then 'Your plan allows up to ' || (plan->>'maxDays') || ' days at a time.' else 'Your plan has ended. Renew it to continue.' end);
    end if;
    if (args->>'terms')::boolean is not true then
      perform ts_private.fail('terms', 'Please confirm that you understand the commitment.');
    end if;
    update ts_private.devices set days = n, recovery = args->>'recovery', restrictions = want,
      os = coalesce(args->>'os', os), terms_accepted_at = now(), guide_step = 0 where id = d.id;
    if args->>'recovery' <> 'solo' and d.share_id is not null then
      update ts_private.devices set share_id = null where id = d.id;
      delete from vault.secrets where id = d.share_id;
    end if;
    if st <> 'configuring' then perform ts_private.move(d, 'configuring'); end if;

  when 'version' then
    if st not in ('draft', 'configuring', 'ready_for_passcode') then
      perform ts_private.fail('wrong_state', 'The software version can no longer be changed.');
    end if;
    if coalesce(args->>'os', '') not in ('27', '26') then perform ts_private.fail('invalid', 'Choose your software version.'); end if;
    -- The steps differ between versions, so the guide starts again.
    update ts_private.devices set os = args->>'os', guide_step = 0 where id = d.id;
    if st = 'ready_for_passcode' then perform ts_private.move(d, 'configuring'); end if;

  when 'progress' then
    -- Saying nothing here would let the app claim that a place was saved when it was not.
    if st <> 'configuring' then perform ts_private.fail('wrong_state', 'This device has moved on to another step.'); end if;
    if coalesce(args->>'step', '') !~ '^[0-9]{1,3}$' or (args->>'step')::int > 200 then perform ts_private.fail('invalid', 'Unknown step.'); end if;
    update ts_private.devices set guide_step = (args->>'step')::int where id = d.id;

  when 'practiced' then
    update ts_private.devices set practiced_at = coalesce(practiced_at, now()) where id = d.id;

  when 'share' then
    -- Half of a recovery password made in the browser. Useless without the half the owner keeps.
    if d.recovery is distinct from 'solo' or ts_private.setting('solo_lock') <> 'on'
      or st not in ('configuring', 'ready_for_passcode', 'passcode_issued', 'awaiting_confirmation', 'recovery_required') then
      perform ts_private.fail('wrong_state', 'This device is not using a split recovery password.');
    end if;
    if coalesce(args->>'share', '') !~ '^[A-Z2-7]{16}$' then perform ts_private.fail('invalid', 'That recovery half is not valid.'); end if;
    update ts_private.devices set share_id = vault.create_secret(args->>'share') where id = d.id;
    delete from vault.secrets where id = d.share_id;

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
    update ts_private.devices set secret_id = secret, issued_at = now(), sealed = null, sealed_until = null where id = d.id;
    perform ts_private.move(d, 'passcode_issued');
    -- Mac keyboards have no letters under the numbers.
    first := ts_private.instructions(pin, d.kind <> 'mac');
    loop second := ts_private.instructions(pin, d.kind <> 'mac'); exit when second <> first; end loop;
    return jsonb_build_object('passes', jsonb_build_array(first, second), 'days', d.days);

  when 'seal' then
    if st <> 'passcode_issued' then perform ts_private.fail('wrong_state', 'This device has moved on to another step.'); end if;
    if coalesce(length(args->>'text'), 0) not between 100 and 4000 or coalesce(args->>'round', '') !~ '^[0-9]{1,10}$' then
      perform ts_private.fail('invalid', 'That sealed copy is not valid.');
    end if;
    -- drand quicknet: one round every three seconds since its first.
    update ts_private.devices set sealed = args->>'text', sealed_until = to_timestamp(1692803367 + ((args->>'round')::bigint - 1) * 3) where id = d.id;

  when 'sealed' then
    if st not in ('active', 'extended') or d.sealed is null then perform ts_private.fail('not_found', 'There is no sealed copy for this commitment.'); end if;
    perform ts_private.log('owner', 'sealed_copy_downloaded', d);
    return jsonb_build_object('text', d.sealed, 'until', d.sealed_until);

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
      perform ts_private.log('owner', 'returned_before_start', d);
    else perform ts_private.fail('invalid', 'Choose what your device shows.');
    end case;

  when 'activate' then
    if st not in ('active', 'extended') then
      if st <> 'awaiting_confirmation' then perform ts_private.fail('wrong_state', 'Finish the passcode step first.'); end if;
      if (args->>'confirmed')::boolean is not true then perform ts_private.fail('invalid', 'Check each item before you start.'); end if;
      if d.recovery = 'solo' and d.share_id is null then perform ts_private.fail('no_share', 'Finish setting up your recovery password first.'); end if;
      update ts_private.devices set started_at = now(), unlock_at = now() + d.days * interval '24 hours' where id = d.id;
      -- A request left over from the last commitment must not open this one.
      update ts_private.emergencies set cancelled_at = now() where device_id = d.id and cancelled_at is null and released_at is null;
      -- A copy sealed for an earlier date would open too soon, so it is dropped.
      update ts_private.devices set sealed = null, sealed_until = null where id = d.id and sealed_until < unlock_at + interval '7 days';
      perform ts_private.move(d, 'active');
      insert into ts_private.history(owner_id, device_id, device_name, kind, started_at, ends_at, days)
      values (uid, d.id, d.name, d.kind, now(), now() + d.days * interval '24 hours', d.days);
      perform ts_private.mail_owner(uid, 'started', jsonb_build_object('device', d.name, 'id', d.id, 'days', d.days, 'until', now() + d.days * interval '24 hours'));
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
    update ts_private.devices set days = n, unlock_at = now() + n * interval '24 hours', extensions = extensions + 1,
      sealed = null, sealed_until = null where id = d.id;
    update ts_private.emergencies set cancelled_at = now() where device_id = d.id and cancelled_at is null and released_at is null;
    perform ts_private.move(d, 'extended');
    update ts_private.history set done_days = days, days = days + n, extensions = extensions + 1, ends_at = now() + n * interval '24 hours'
    where device_id = d.id and started_at = d.started_at;

  when 'reveal' then
    -- Deliberately independent of billing: an ended plan never withholds a code.
    if st in ('active', 'extended') then
      select * into e from ts_private.emergencies where device_id = d.id and cancelled_at is null and released_at is null for update;
      if coalesce(ts_private.emergency_of(d.id)->>'stage', '') <> 'open' then perform ts_private.fail('still_locked', 'This commitment has not ended yet.'); end if;
      update ts_private.emergencies set released_at = now() where id = e.id;
      update ts_private.history set ended_early_at = now() where device_id = d.id and started_at = d.started_at;
      update ts_private.devices set revealed_at = now() where id = d.id;
      perform ts_private.move(d, 'revealed');
      perform ts_private.log('owner', 'emergency_release', d);
      perform ts_private.mail_owner(uid, 'emergency_released', jsonb_build_object('device', d.name, 'id', d.id));
      st := 'revealed';
    end if;
    if st not in ('expired', 'revealed', 'completed') or d.secret_id is null then
      perform ts_private.fail('wrong_state', 'There is no passcode to show for this device.');
    end if;
    if st = 'expired' then
      update ts_private.devices set revealed_at = now() where id = d.id;
      perform ts_private.move(d, 'revealed');
    end if;
    perform ts_private.log('owner', 'code_read', d);
    return jsonb_build_object('code', ts_private.read_code(d.secret_id),
      'share', case when d.share_id is not null then ts_private.read_code(d.share_id) end, 'earlier', coalesce((
      select jsonb_agg(ts_private.read_code(secret_id) order by retired_at desc)
      from ts_private.retired_codes where device_id = d.id), '[]'));

  when 'emergency' then
    if st not in ('active', 'extended') then perform ts_private.fail('wrong_state', 'You do not need an emergency release for this device.'); end if;
    if coalesce(args->>'reason', '') not in ('safety', 'health', 'work', 'other') then perform ts_private.fail('invalid', 'Choose what has happened.'); end if;
    if ts_private.emergency_of(d.id)->>'stage' in ('waiting', 'open') then perform ts_private.fail('already_asked', 'You already have a request for this device.'); end if;
    if (select count(*) from ts_private.emergencies where owner_id = uid and requested_at > now() - interval '1 day') >= 5 then
      perform ts_private.fail('rate_limited', 'That is a lot of requests for one day. Write to us and we will help.');
    end if;
    update ts_private.emergencies set cancelled_at = now() where device_id = d.id and cancelled_at is null and released_at is null;
    if ts_private.mail_ready() then
      raw := encode(extensions.gen_random_bytes(24), 'hex');
      insert into ts_private.emergencies(device_id, owner_id, reason, token_hash) values (d.id, uid, args->>'reason', extensions.digest(raw, 'sha256'));
      perform ts_private.mail_owner(uid, 'emergency_confirm', jsonb_build_object('device', d.name, 'id', d.id, 'token', raw));
    else -- Without email there is no second check to wait for, only the wait itself.
      insert into ts_private.emergencies(device_id, owner_id, reason, confirmed_at, release_at) values (d.id, uid, args->>'reason', now(), now() + interval '24 hours');
    end if;
    perform ts_private.mail(ts_private.setting('team_email'), 'emergency_team', jsonb_build_object('reason', args->>'reason'));
    perform ts_private.log('owner', 'emergency_requested', d, args->>'reason');

  when 'emergency_confirm' then
    if st not in ('active', 'extended') then perform ts_private.fail('wrong_state', 'You do not need an emergency release for this device.'); end if;
    update ts_private.emergencies set confirmed_at = now(), release_at = now() + interval '24 hours', token_hash = null
    where device_id = d.id and cancelled_at is null and released_at is null and confirmed_at is null and requested_at > now() - interval '1 hour'
      and token_hash = extensions.digest(coalesce(args->>'token', ''), 'sha256') returning * into e;
    if e.id is null then
      if ts_private.emergency_of(d.id)->>'stage' in ('waiting', 'open') then return ts_private.device_json(d); end if;
      perform ts_private.fail('bad_link', 'That link has expired or was already used. Ask for a new one.');
    end if;
    perform ts_private.log('owner', 'emergency_confirmed', d);
    perform ts_private.mail_owner(uid, 'emergency_waiting', jsonb_build_object('device', d.name, 'id', d.id, 'until', e.release_at));

  when 'emergency_cancel' then
    update ts_private.emergencies set cancelled_at = now() where device_id = d.id and cancelled_at is null and released_at is null;
    if found then perform ts_private.log('owner', 'emergency_cancelled', d); end if;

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
      revealed_at = null, guide_step = 0, terms_accepted_at = null, end_notice_for = null where id = d.id;
    perform ts_private.move(d, 'draft');

  when 'remove' then
    if st not in ('draft', 'configuring', 'ready_for_passcode', 'completed') then
      perform ts_private.fail('codes_held', 'We still hold the passcode for this device. Finish with it before removing the device.');
    end if;
    if (d.secret_id is not null or exists (select 1 from ts_private.retired_codes r where r.device_id = d.id))
      and (args->>'confirmed')::boolean is not true then
      perform ts_private.fail('confirm_remove', 'Confirm that your device no longer has a Screen Time passcode from us.');
    end if;
    perform ts_private.purge(d.id);
    delete from ts_private.devices where id = d.id;
    return 'true';

  else perform ts_private.fail('invalid', 'Unknown action.');
  end case;

  select * into d from ts_private.devices where id = d.id;
  return ts_private.device_json(d);
end $$;

drop function public.ts_contact(text, text);
drop function ts_private.contact(text, text);
create function ts_private.contact(sender text, body text, topic text) returns jsonb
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
  return ts_private.ticket(null, sender, topic, trim(body));
end $$;
create function public.ts_contact(sender text, body text, topic text default 'other') returns jsonb
language sql security invoker set search_path = '' as $$ select ts_private.contact(sender, body, topic) $$;

-- ---------------------------------------------------------------- operator API

-- For the people who answer support. It can shorten a wait, but it never returns a code.
create function ts_private.operator(op text, args jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); t ts_private.support_requests; e ts_private.emergencies; d ts_private.devices; note text := trim(coalesce(args->>'body', ''));
begin
  if uid is null or not exists (select 1 from ts_private.operators where user_id = uid) then perform ts_private.fail('not_found', 'We could not find that page.'); end if;
  case op
  when 'overview' then
    return jsonb_build_object('now', now(), 'mail', ts_private.mail_ready(),
      'unsent', (select count(*) from ts_private.outbox where status in ('failed', 'expired') and created_at > now() - interval '7 days'),
      'tickets', coalesce((select jsonb_agg(ts_private.ticket_json(x) || jsonb_build_object('email', x.email, 'member', x.user_id is not null) order by x.status = 'open' desc, x.updated_at)
        from (select * from ts_private.support_requests where status <> 'closed' or updated_at > now() - interval '14 days' order by updated_at desc limit 200) x), '[]'),
      'emergencies', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'email', u.email, 'kind', v.kind, 'reason', x.reason, 'requestedAt', x.requested_at,
          'releaseAt', x.release_at, 'state', ts_private.emergency_of(x.device_id)->>'stage') order by x.requested_at)
        from ts_private.emergencies x join auth.users u on u.id = x.owner_id join ts_private.devices v on v.id = x.device_id
        where x.cancelled_at is null and x.released_at is null and ts_private.emergency_of(x.device_id) is not null), '[]'));
  when 'reply' then
    if length(note) not between 1 and 4000 then perform ts_private.fail('invalid', 'Write a reply first.'); end if;
    update ts_private.support_requests set status = 'answered', updated_at = now() where id = (args->>'id')::uuid returning * into t;
    if t.id is null then perform ts_private.fail('not_found', 'We could not find that message.'); end if;
    insert into ts_private.support_events(ticket_id, author, body) values (t.id, 'team', note);
    perform ts_private.mail(t.email, 'ticket_reply', jsonb_build_object('reference', t.reference, 'body', note, 'member', t.user_id is not null));
    insert into ts_private.audit(actor, role, action, owner_id, note) values (uid, 'operator', 'ticket_reply', t.user_id, t.reference);
  when 'close' then
    update ts_private.support_requests set status = 'closed', updated_at = now() where id = (args->>'id')::uuid returning * into t;
    if t.id is null then perform ts_private.fail('not_found', 'We could not find that message.'); end if;
    insert into ts_private.audit(actor, role, action, owner_id, note) values (uid, 'operator', 'ticket_closed', t.user_id, t.reference);
  when 'release' then
    -- Only after the owner has confirmed by email, so an operator alone cannot open a device.
    if length(note) not between 10 and 500 then perform ts_private.fail('invalid', 'Write down why, in at least 10 characters.'); end if;
    update ts_private.emergencies set release_at = now() where id = (args->>'id')::uuid and confirmed_at is not null and cancelled_at is null
      and released_at is null and release_at > now() returning * into e;
    if e.id is null then perform ts_private.fail('wrong_state', 'That request is not waiting for a release.'); end if;
    select * into d from ts_private.devices where id = e.device_id;
    perform ts_private.log('operator', 'emergency_shortened', d, note);
    perform ts_private.mail_owner(e.owner_id, 'emergency_open', jsonb_build_object('device', d.name, 'id', d.id));
  else perform ts_private.fail('invalid', 'Unknown action.');
  end case;
  return 'true';
end $$;
create function public.ts_operator(op text, args jsonb default '{}') returns jsonb
language sql security invoker set search_path = '' as $$ select ts_private.operator(op, args) $$;

-- From the SQL editor, after support has checked the owner. Now logged, and the owner is told.
create or replace function ts_private.emergency_release(device uuid) returns void
language plpgsql set search_path = '' as $$
declare d ts_private.devices;
begin
  select * into strict d from ts_private.devices where id = device and status in ('active', 'extended') for update;
  update ts_private.devices set unlock_at = now(), end_notice_for = now() where id = device;
  update ts_private.history set ended_early_at = now() where device_id = d.id and started_at = d.started_at;
  insert into ts_private.device_events(device_id, owner_id, from_status, to_status) values (d.id, d.owner_id, d.status, 'emergency_release');
  perform ts_private.log('system', 'emergency_release', d);
  perform ts_private.mail_owner(d.owner_id, 'emergency_open', jsonb_build_object('device', d.name, 'id', d.id));
end $$;

-- ---------------------------------------------------------------- email

-- Subjects stay plain: they show on lock screens and in shared inboxes.
create function ts_private.render(template text, v jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  site text := ts_private.setting('site_url'); page text := site || '/devices/' || coalesce(v->>'id', '');
  day text := to_char((v->>'until')::timestamptz at time zone 'UTC', 'FMMonth FMDD, YYYY, HH24:MI "UTC"');
  subject text; lines text[]; label text; link text; body text; html text;
  esc text;
begin
  case template
  when 'ticket_received' then subject := 'We have your message (' || (v->>'reference') || ')';
    lines := array['Thanks for writing. Your reference is ' || (v->>'reference') || '.', 'We read every message and will reply to this address. Never send us a passcode, an Apple password or a card number.'];
  when 'ticket_team' then subject := 'Support: ' || (v->>'reference') || ' (' || (v->>'topic') || ')';
    lines := array['There is a message waiting.']; label := 'Open support'; link := site || '/operator';
  when 'ticket_reply' then subject := 'Reply to ' || (v->>'reference');
    lines := string_to_array(v->>'body', E'\n\n');
    if (v->>'member')::boolean then label := 'Reply'; link := site || '/support'; end if;
  when 'started' then subject := 'You are all set';
    lines := array[(v->>'device') || ' is set for ' || (v->>'days') || case when v->>'days' = '1' then ' day' else ' days' end || ', until ' || day || '.',
      'We will email you when it ends. The first few days are usually the noisiest, so we wrote down what tends to help.'];
    label := 'The first few days'; link := site || '/guides/first-days';
  when 'ended' then subject := 'Your date has arrived';
    lines := array['The time you chose for ' || (v->>'device') || ' is up. Nothing changes on your device until you change it.', 'You can keep going, or get your code back.'];
    label := 'Choose what is next'; link := page;
  when 'emergency_confirm' then subject := 'Confirm your request';
    lines := array['You asked for early access to ' || (v->>'device') || '. Confirm that it was you, and a 24 hour wait begins.', 'The link lasts one hour. If this was not you, ignore this message and change your password.'];
    label := 'Yes, it was me'; link := page || '/emergency?token=' || (v->>'token');
  when 'emergency_waiting' then subject := 'Your request is confirmed';
    lines := array['Your code for ' || (v->>'device') || ' can be opened from ' || day || ', for two days after that.', 'If things have calmed down, you can cancel the request and carry on.'];
    label := 'See or cancel the request'; link := page;
  when 'emergency_open' then subject := 'Your request is ready';
    lines := array['You can now open your code for ' || (v->>'device') || '.']; label := 'Open it'; link := page;
  when 'emergency_released' then subject := 'Your code was opened';
    lines := array['The code for ' || (v->>'device') || ' was shown early, after an emergency request. If this was not you, change your password and write to us.'];
    label := 'Get help'; link := site || '/support';
  when 'emergency_team' then subject := 'Emergency request (' || (v->>'reason') || ')';
    lines := array['Someone has asked for early access.']; label := 'Open support'; link := site || '/operator';
  end case;
  body := array_to_string(lines, E'\n\n') || coalesce(E'\n\n' || label || ': ' || link, '') || E'\n\nDETOXXX\n' || site;
  esc := replace(replace(replace(replace(array_to_string(lines, E'\n\n'), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;');
  html := '<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px 20px;color:#0e0d0c;font-size:16px;line-height:1.55">'
    || '<p style="font-weight:800;letter-spacing:.02em;margin:0 0 28px">DETO<span style="color:#c8260b">XXX</span></p><p style="margin:0 0 16px">'
    || replace(replace(esc, E'\n\n', '</p><p style="margin:0 0 16px">'), E'\n', '<br>') || '</p>'
    || coalesce('<p style="margin:28px 0"><a href="' || link || '" style="background:#0e0d0c;color:#fff;text-decoration:none;padding:13px 22px;display:inline-block;font-weight:600">' || label || '</a></p>', '')
    || '</div>';
  return jsonb_build_object('subject', subject, 'text', body, 'html', html);
end $$;

-- Sends what is due and learns what happened to earlier messages. The provider's idempotency key
-- is the message id, so a retry after a lost answer is not a second email.
create function ts_private.deliver() returns void
language plpgsql set search_path = '' as $$
declare m ts_private.outbox; r record; k text; body jsonb;
begin
  for m in select * from ts_private.outbox where status = 'sending' for update skip locked loop
    select status_code, timed_out, error_msg into r from net._http_response where id = m.request_id;
    if not found and m.next_at > now() then continue; end if;
    if r.status_code between 200 and 299 then
      update ts_private.outbox set status = 'sent', sent_at = now(), data = '{}', error = null where id = m.id;
    else
      update ts_private.outbox set status = case when attempts >= 6 or r.status_code in (400, 422) then 'failed' else 'queued' end,
        error = coalesce('HTTP ' || r.status_code, r.error_msg, 'no answer'), next_at = now() + interval '1 minute' * power(2, attempts) where id = m.id;
    end if;
  end loop;
  update ts_private.outbox set status = 'expired', data = '{}' where status = 'queued' and created_at < now() - interval '1 day';
  if not ts_private.mail_ready() then return; end if;
  select decrypted_secret into k from vault.decrypted_secrets where name = 'email_api_key';
  for m in select * from ts_private.outbox where status = 'queued' and next_at <= now() order by created_at limit 20 for update skip locked loop
    begin
      body := ts_private.render(m.template, m.data) || jsonb_build_object('from', ts_private.setting('mail_from'), 'to', jsonb_build_array(m.recipient));
      update ts_private.outbox set status = 'sending', attempts = attempts + 1, next_at = now() + interval '5 minutes', request_id =
        net.http_post(url := ts_private.setting('mail_endpoint'), body := body, timeout_milliseconds := 15000,
          headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || k, 'idempotency-key', m.id::text))
      where id = m.id;
    exception when others then -- One bad message must not hold up the rest.
      update ts_private.outbox set status = 'failed', error = sqlstate where id = m.id;
    end;
  end loop;
end $$;

-- Runs every minute. One part failing never stops the others.
create function ts_private.tick() returns void
language plpgsql set search_path = '' as $$
declare d ts_private.devices;
begin
  begin
    for d in select * from ts_private.devices where status in ('active', 'extended') and unlock_at <= now()
        and end_notice_for is distinct from unlock_at for update skip locked loop
      update ts_private.devices set end_notice_for = unlock_at where id = d.id;
      perform ts_private.mail_owner(d.owner_id, 'ended', jsonb_build_object('device', d.name, 'id', d.id));
    end loop;
  exception when others then raise warning 'end notices failed: %', sqlstate; end;
  begin
    for d in select * from ts_private.devices where status = 'completed' and purge_after <= now() for update skip locked loop
      perform ts_private.purge(d.id);
    end loop;
  exception when others then raise warning 'purge failed: %', sqlstate; end;
  begin perform ts_private.deliver(); exception when others then raise warning 'email failed: %', sqlstate; end;
  delete from ts_private.outbox where status <> 'queued' and created_at < now() - interval '30 days';
end $$;
select cron.schedule('ts-minute', '* * * * *', 'select ts_private.tick()');

-- ---------------------------------------------------------------- grants

revoke execute on all functions in schema ts_private from public, anon, authenticated;
revoke execute on function public.ts_contact(text, text, text), public.ts_operator(text, jsonb) from public, anon, authenticated;
grant execute on function ts_private.api(text, jsonb), ts_private.billing_ids(), ts_private.operator(text, jsonb), public.ts_operator(text, jsonb) to authenticated;
grant execute on function ts_private.billing(text, text) to anon;
grant execute on function ts_private.contact(text, text, text), public.ts_contact(text, text, text) to anon, authenticated;
