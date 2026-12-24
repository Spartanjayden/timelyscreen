-- Three modes, held apart by who can reset the passcode at Apple: 'own' (Standard), 'partner'
-- (Accountability) and 'skip' (Strict, where only we hold the code). Strict stays closed until its
-- behaviour is proven on real devices (IPHONE_TEST.md, test B). Also splits the way out in three.
-- Only adds: the app released before this keeps working, and commitments agreed under the old rules
-- keep them.

insert into ts_private.settings values
  ('strict', 'off'),          -- 'on' only after test B has passed and backups have been restored once
  ('strict_versions', '');    -- what was tested, for example 'iphone:27,iphone:26'

alter table ts_private.devices drop constraint devices_recovery_check;
alter table ts_private.devices add constraint devices_recovery_check check (recovery in ('own', 'partner', 'solo', 'skip'));
alter table ts_private.devices
  add column rules smallint not null default 1 check (rules in (1, 2)), -- 1: one 24 hour route. 2: three routes.
  add column proofs smallint not null default 0,
  add column proved_at timestamptz,        -- the owner saw our code open the lock
  add column sealed_saved_at timestamptz;  -- the spare that opens without us was downloaded
alter table ts_private.history add column recovery text;
update ts_private.history h set recovery = d.recovery from ts_private.devices d where d.id = h.device_id;

alter table ts_private.emergencies drop constraint emergencies_reason_check;
alter table ts_private.emergencies add constraint emergencies_reason_check check (reason in ('safety', 'health', 'work', 'fault', 'other'));
alter table ts_private.emergencies
  add column kind text not null default 'help' check (kind in ('help', 'mind')),
  add column note text;

-- ---------------------------------------------------------------- Strict

-- Every place Strict may be chosen now. It also needs working email and someone to answer, because
-- in this mode there is nobody else who can help.
create function ts_private.strict_open() returns jsonb
language sql stable set search_path = '' as $$
  select case when ts_private.setting('strict') = 'on' and ts_private.mail_ready() and exists (select 1 from ts_private.operators)
    then coalesce((select jsonb_agg(trim(v)) from unnest(string_to_array(ts_private.setting('strict_versions'), ',')) v where trim(v) <> ''), '[]') else '[]' end
$$;
create function ts_private.strict_finished(uid uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from ts_private.history h where h.owner_id = uid and h.recovery = 'skip' and h.ended_early_at is null and (h.ends_at <= now() or h.done_days > 0))
$$;
-- Visitors see what is on offer before they sign up or pay.
create function ts_private.offers() returns jsonb
language sql stable security definer set search_path = '' as $$ select jsonb_build_object('strict', ts_private.strict_open()) $$;
create function public.ts_offers() returns jsonb
language sql stable security invoker set search_path = '' as $$ select ts_private.offers() $$;

-- ---------------------------------------------------------------- the ways out

create or replace function ts_private.emergency_of(device uuid) returns jsonb
language sql stable set search_path = '' as $$
  select case
    when e.confirmed_at is null and e.requested_at > now() - interval '1 hour' then jsonb_build_object('stage', 'confirm', 'requestedAt', e.requested_at)
    when e.confirmed_at is not null and e.release_at = 'infinity' then jsonb_build_object('stage', 'review', 'requestedAt', e.requested_at)
    when e.confirmed_at is not null and e.release_at > now() then jsonb_build_object('stage', 'waiting', 'releaseAt', e.release_at)
    when e.confirmed_at is not null and e.closes > now() then jsonb_build_object('stage', 'open', 'closesAt', e.closes)
  end || jsonb_build_object('kind', e.kind)
  from (select *, release_at + case kind when 'mind' then interval '12 hours' else interval '48 hours' end closes from ts_private.emergencies) e
  where e.device_id = device and e.cancelled_at is null and e.released_at is null
$$;
-- A change of mind that was cancelled, or left to lapse, can be asked for again three days later.
create function ts_private.mind_from(d ts_private.devices) returns timestamptz
language sql stable set search_path = '' as $$
  select max(least(e.cancelled_at, e.release_at + interval '12 hours')) + interval '72 hours'
  from ts_private.emergencies e where e.device_id = d.id and e.kind = 'mind' and e.requested_at >= d.started_at and e.released_at is null
$$;
-- The first confirmed problem in a commitment opens after a day even if nobody answers. Later ones
-- wait for a person, or this would be a standing way out. Older commitments keep their old terms.
create function ts_private.help_opens_alone(d ts_private.devices) returns boolean
language sql stable set search_path = '' as $$
  select d.rules = 1 or not exists (select 1 from ts_private.emergencies e where e.device_id = d.id and e.kind = 'help'
    and e.confirmed_at is not null and e.requested_at >= d.unlock_at - d.days * interval '24 hours')
$$;

-- ---------------------------------------------------------------- the voice

-- A clue for the same digit that is not the clue used last time: another kind where there is one, or
-- at least another sum. Somebody who mishears one clue then hears a different one, so the same
-- mistake cannot slip through twice and set a code that nobody knows.
create function ts_private.cue_apart(digit int, letters boolean, used text) returns text
language plpgsql volatile set search_path = '' as $$
declare c text;
begin
  loop
    c := ts_private.cue(digit, letters);
    exit when used is null or c <> used and (digit < 2 or not letters or left(c, 1) <> left(used, 1));
  end loop;
  return c;
end $$;

-- Twelve instructions: four digits, three decoys that are deleted again, and two sums that must not
-- be tapped. One of those always stands between the third and fourth digit. A decoy cannot go there,
-- because Apple submits on the fourth digit, and without it the last two digits were always spoken
-- back to back, which made half the code easy to keep.
create function ts_private.weave(digits text[], letters boolean) returns text[]
language plpgsql volatile set search_path = '' as $$
declare decoys int[] := array[0, 0, 0]; out text[] := '{}'; c int; slot int; quiet int := ts_private.rnd(2) + 1;
begin
  for i in 1..3 loop slot := ts_private.rnd(3) + 1; decoys[slot] := decoys[slot] + 1; end loop;
  for i in 0..3 loop
    if i = 3 or i = quiet then out := out || ('n' || ts_private.rnd(8)); end if;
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
    out := out || digits[i + 1];
  end loop;
  return out;
end $$;
create function ts_private.script(pin text, letters boolean, times int) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare used text[] := array[null, null, null, null]::text[]; out jsonb := '[]';
begin
  for t in 1..times loop
    for i in 1..4 loop used[i] := ts_private.cue_apart(substr(pin, i, 1)::int, letters, used[i]); end loop;
    out := out || jsonb_build_array(to_jsonb(ts_private.weave(used, letters)));
  end loop;
  return out;
end $$;

-- ---------------------------------------------------------------- replaced functions

create or replace function ts_private.device_json(d ts_private.devices) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', d.id, 'name', d.name, 'kind', d.kind, 'os', d.os,
    'status', ts_private.status_of(d), 'days', d.days, 'recovery', d.recovery,
    'restrictions', d.restrictions, 'guideStep', d.guide_step, 'issuedAt', d.issued_at,
    'startedAt', d.started_at, 'unlockAt', d.unlock_at, 'extensions', d.extensions,
    'purgeAfter', d.purge_after, 'hasCode', d.secret_id is not null, 'hasShare', d.share_id is not null, 'sealedUntil', d.sealed_until,
    'emergency', case when d.status in ('active', 'extended') and d.unlock_at > now() then ts_private.emergency_of(d.id) end,
    'rules', d.rules, 'provedAt', d.proved_at, 'proofs', d.proofs, 'spareSaved', d.sealed_saved_at is not null,
    -- Which ways out are open now. The server decides; the page only shows it.
    'exits', case when d.rules = 2 and d.status in ('active', 'extended') and d.unlock_at > now() then jsonb_build_object(
      'fixUntil', case when d.status = 'active' and now() < d.started_at + interval '1 hour' then d.started_at + interval '1 hour' end,
      'mindFrom', case when ts_private.mind_from(d) > now() then ts_private.mind_from(d) end,
      'endsFirst', d.unlock_at <= now() + interval '72 hours', 'helpOpensAlone', ts_private.help_opens_alone(d)) end,
    'earlierCodes', (select count(*) from ts_private.retired_codes r where r.device_id = d.id))
$$;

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
      -- Where Strict may be chosen now, and whether a first, shorter run comes first.
      'strict', ts_private.strict_open(), 'strictFirst', not ts_private.strict_finished(uid),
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
    if n is null or n < 1 or n > 365 or coalesce(args->>'recovery', '') not in ('own', 'partner', 'solo', 'skip')
      or coalesce(args->>'os', d.os) not in ('27', '26')
      or args->>'recovery' = 'solo' and ts_private.setting('solo_lock') <> 'on' then
      perform ts_private.fail('invalid', 'Check your choices and try again.');
    end if;
    want := ts_private.restrictions(args->'restrictions');
    if args->>'recovery' = 'skip' then
      if not ts_private.strict_open() ? (d.kind || ':' || coalesce(args->>'os', d.os)) then
        perform ts_private.fail('strict_closed', 'Strict is not available for this device yet. Choose another mode.');
      end if;
      if args->>'rules' is distinct from '2' or want->'install' is distinct from 'true' or want->'account' is distinct from 'true' then
        perform ts_private.fail('invalid', 'Strict needs new apps and account changes to be blocked.');
      end if;
      if n > 7 and not ts_private.strict_finished(uid) then
        perform ts_private.fail('strict_first', 'Your first Strict commitment can be up to 7 days. After that, choose any length.');
      end if;
    end if;
    if n > (plan->>'maxDays')::int then
      perform ts_private.fail('day_limit', case when (plan->>'entitled')::boolean
        then 'Your plan allows up to ' || (plan->>'maxDays') || ' days at a time.' else 'Your plan has ended. Renew it to continue.' end);
    end if;
    if (args->>'terms')::boolean is not true then
      perform ts_private.fail('terms', 'Please confirm that you understand the commitment.');
    end if;
    update ts_private.devices set days = n, recovery = args->>'recovery', restrictions = want,
      os = coalesce(args->>'os', os), terms_accepted_at = now(), guide_step = 0,
      -- The way out is part of what was agreed, so it is fixed here and never changed later.
      rules = case when args->>'rules' = '2' then 2 else 1 end where id = d.id;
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
    if d.recovery = 'skip' and not ts_private.strict_open() ? (d.kind || ':' || (args->>'os')) then
      perform ts_private.fail('strict_closed', 'Strict is not available on that version. Change your choices first.');
    end if;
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
    if d.recovery = 'skip' and not ts_private.strict_open() ? (d.kind || ':' || d.os) then
      perform ts_private.fail('strict_closed', 'Strict is paused at the moment, so no passcode was made. Change your choices to carry on.');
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
    update ts_private.devices set secret_id = secret, issued_at = now(), sealed = null, sealed_until = null,
      proofs = 0, proved_at = null, sealed_saved_at = null where id = d.id;
    perform ts_private.move(d, 'passcode_issued');
    -- Mac keyboards have no letters under the numbers.
    if args->>'voice' = '2' then
      return jsonb_build_object('passes', ts_private.script(pin, d.kind <> 'mac', 2), 'days', d.days, 'recovery', d.recovery);
    end if;
    -- What the app released before this one can play.
    first := ts_private.instructions(pin, d.kind <> 'mac');
    loop second := ts_private.instructions(pin, d.kind <> 'mac'); exit when second <> first; end loop;
    return jsonb_build_object('passes', jsonb_build_array(first, second), 'days', d.days);

  when 'proof' then
    -- The same code once more, to open the lock it just set. The only way to know, before anything
    -- starts, that the code we hold is the one on the device.
    if st <> 'awaiting_confirmation' or d.recovery is distinct from 'skip' then perform ts_private.fail('wrong_state', 'This device has moved on to another step.'); end if;
    if d.proofs >= 5 then perform ts_private.fail('proof_limit', 'That is five checks. Choose “Something is not right” to get your passcode back and start again.'); end if;
    update ts_private.devices set proofs = proofs + 1, proved_at = null, sealed = null, sealed_until = null, sealed_saved_at = null where id = d.id;
    return jsonb_build_object('passes', ts_private.script(ts_private.read_code(d.secret_id), d.kind <> 'mac', 1), 'days', d.days);

  when 'proved' then
    if st <> 'awaiting_confirmation' or d.recovery is distinct from 'skip' or d.proofs = 0 then perform ts_private.fail('wrong_state', 'Play the check first.'); end if;
    update ts_private.devices set proved_at = now() where id = d.id;

  when 'seal' then
    if st <> 'passcode_issued' and not (st = 'awaiting_confirmation' and d.recovery = 'skip') then perform ts_private.fail('wrong_state', 'This device has moved on to another step.'); end if;
    if coalesce(length(args->>'text'), 0) not between 100 and 4000 or coalesce(args->>'round', '') !~ '^[0-9]{1,10}$' then
      perform ts_private.fail('invalid', 'That sealed copy is not valid.');
    end if;
    -- drand quicknet: one round every three seconds since its first.
    update ts_private.devices set sealed = args->>'text', sealed_saved_at = null, sealed_until = to_timestamp(1692803367 + ((args->>'round')::bigint - 1) * 3) where id = d.id;

  when 'sealed' then
    if st not in ('active', 'extended') and not (st = 'awaiting_confirmation' and d.recovery = 'skip') or d.sealed is null then perform ts_private.fail('not_found', 'There is no sealed copy for this commitment.'); end if;
    update ts_private.devices set sealed_saved_at = now() where id = d.id;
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
      if d.recovery = 'skip' then
        if not ts_private.strict_open() ? (d.kind || ':' || d.os) then perform ts_private.fail('strict_closed', 'Strict is paused at the moment, so nothing has started. Choose “Something is not right” to get your passcode back.'); end if;
        if d.proved_at is null then perform ts_private.fail('no_proof', 'Check the lock with the voice first.'); end if;
        if d.sealed_saved_at is null or d.sealed is null or d.sealed_until < now() + (d.days + 7) * interval '24 hours' then
          perform ts_private.fail('no_spare', 'Save your sealed file first. If you already did, check the lock again to make a fresh one.');
        end if;
      end if;
      update ts_private.devices set started_at = now(), unlock_at = now() + d.days * interval '24 hours' where id = d.id;
      -- A request left over from the last commitment must not open this one.
      update ts_private.emergencies set cancelled_at = now() where device_id = d.id and cancelled_at is null and released_at is null;
      -- A copy sealed for an earlier date would open too soon, so it is dropped.
      update ts_private.devices set sealed = null, sealed_until = null where id = d.id and sealed_until < unlock_at + interval '7 days';
      perform ts_private.move(d, 'active');
      insert into ts_private.history(owner_id, device_id, device_name, kind, started_at, ends_at, days, recovery)
      values (uid, d.id, d.name, d.kind, now(), now() + d.days * interval '24 hours', d.days, d.recovery);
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
      perform ts_private.log('owner', case e.kind when 'mind' then 'change_of_mind' else 'emergency_release' end, d);
      perform ts_private.mail_owner(uid, case e.kind when 'mind' then 'opened_early' else 'emergency_released' end, jsonb_build_object('device', d.name, 'id', d.id));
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

  when 'setup_wrong' then
    -- The first hour only: a mistake in the setup is not a change of heart at 2 AM.
    if st <> 'active' or d.rules <> 2 or now() >= d.started_at + interval '1 hour' then
      perform ts_private.fail('too_late', 'The first hour is over. Choose one of the other ways below.');
    end if;
    update ts_private.emergencies set cancelled_at = now() where device_id = d.id and cancelled_at is null and released_at is null;
    update ts_private.history set ended_early_at = now() where device_id = d.id and started_at = d.started_at;
    update ts_private.devices set revealed_at = now() where id = d.id;
    perform ts_private.move(d, 'revealed');
    perform ts_private.log('owner', 'setup_undone', d);
    perform ts_private.mail_owner(uid, 'opened_early', jsonb_build_object('device', d.name, 'id', d.id));

  when 'change_mind' then
    if st not in ('active', 'extended') or d.rules <> 2 then perform ts_private.fail('wrong_state', 'You do not need this for this device.'); end if;
    if ts_private.emergency_of(d.id) is not null then perform ts_private.fail('already_asked', 'You already have a request for this device.'); end if;
    if d.unlock_at <= now() + interval '72 hours' then perform ts_private.fail('ends_first', 'Your date comes before the three days would be up.'); end if;
    if ts_private.mind_from(d) > now() then perform ts_private.fail('cooling_off', 'You asked recently. You can ask again three days after that request ended.'); end if;
    update ts_private.emergencies set cancelled_at = now() where device_id = d.id and cancelled_at is null and released_at is null;
    insert into ts_private.emergencies(device_id, owner_id, reason, kind, confirmed_at, release_at) values (d.id, uid, 'other', 'mind', now(), now() + interval '72 hours');
    perform ts_private.log('owner', 'change_of_mind_requested', d);
    perform ts_private.mail_owner(uid, 'mind_waiting', jsonb_build_object('device', d.name, 'id', d.id, 'until', now() + interval '72 hours'));

  when 'emergency' then
    if st not in ('active', 'extended') then perform ts_private.fail('wrong_state', 'You do not need an emergency release for this device.'); end if;
    if coalesce(args->>'reason', '') not in ('safety', 'health', 'work', 'fault', 'other') or d.rules = 2 and args->>'reason' = 'other' then
      perform ts_private.fail('invalid', 'Choose what has happened.');
    end if;
    if d.rules = 2 and coalesce(length(trim(args->>'note')), 0) not between 10 and 1000 then
      perform ts_private.fail('invalid', 'Tell us in a sentence what has happened.');
    end if;
    -- A real problem may replace a waiting change of mind, never the other way round.
    if ts_private.emergency_of(d.id)->>'stage' in ('waiting', 'open', 'review') and ts_private.emergency_of(d.id)->>'kind' = 'help' then
      perform ts_private.fail('already_asked', 'You already have a request for this device.');
    end if;
    if (select count(*) from ts_private.emergencies where owner_id = uid and requested_at > now() - interval '1 day') >= 5 then
      perform ts_private.fail('rate_limited', 'That is a lot of requests for one day. Write to us and we will help.');
    end if;
    update ts_private.emergencies set cancelled_at = now() where device_id = d.id and cancelled_at is null and released_at is null;
    if ts_private.mail_ready() then
      raw := encode(extensions.gen_random_bytes(24), 'hex');
      insert into ts_private.emergencies(device_id, owner_id, reason, note, token_hash)
      values (d.id, uid, args->>'reason', nullif(trim(args->>'note'), ''), extensions.digest(raw, 'sha256'));
      perform ts_private.mail_owner(uid, 'emergency_confirm', jsonb_build_object('device', d.name, 'id', d.id, 'token', raw, 'review', not ts_private.help_opens_alone(d)));
    else -- Without email there is no second check to wait for, only the wait itself.
      insert into ts_private.emergencies(device_id, owner_id, reason, note, confirmed_at, release_at)
      values (d.id, uid, args->>'reason', nullif(trim(args->>'note'), ''), now(), case when ts_private.help_opens_alone(d) then now() + interval '24 hours' else 'infinity' end);
    end if;
    perform ts_private.mail(ts_private.setting('team_email'), 'emergency_team', jsonb_build_object('reason', args->>'reason'));
    perform ts_private.log('owner', 'emergency_requested', d, args->>'reason');

  when 'emergency_confirm' then
    if st not in ('active', 'extended') then perform ts_private.fail('wrong_state', 'You do not need an emergency release for this device.'); end if;
    update ts_private.emergencies set confirmed_at = now(), token_hash = null,
      release_at = case when ts_private.help_opens_alone(d) then now() + interval '24 hours' else 'infinity' end
    where device_id = d.id and cancelled_at is null and released_at is null and confirmed_at is null and requested_at > now() - interval '1 hour'
      and token_hash = extensions.digest(coalesce(args->>'token', ''), 'sha256') returning * into e;
    if e.id is null then
      if ts_private.emergency_of(d.id)->>'stage' in ('waiting', 'open', 'review') then return ts_private.device_json(d); end if;
      perform ts_private.fail('bad_link', 'That link has expired or was already used. Ask for a new one.');
    end if;
    perform ts_private.log('owner', 'emergency_confirmed', d);
    if e.release_at = 'infinity' then perform ts_private.mail_owner(uid, 'emergency_review', jsonb_build_object('device', d.name, 'id', d.id));
    else perform ts_private.mail_owner(uid, 'emergency_waiting', jsonb_build_object('device', d.name, 'id', d.id, 'until', e.release_at)); end if;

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
      revealed_at = null, guide_step = 0, terms_accepted_at = null, end_notice_for = null,
      proofs = 0, proved_at = null, sealed_saved_at = null where id = d.id;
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

create or replace function ts_private.operator(op text, args jsonb) returns jsonb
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
      'emergencies', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'email', u.email, 'kind', v.kind, 'reason', x.reason, 'note', x.note, 'recovery', v.recovery, 'requestedAt', x.requested_at,
          'releaseAt', nullif(x.release_at, 'infinity'), 'state', ts_private.emergency_of(x.device_id)->>'stage') order by x.requested_at)
        from ts_private.emergencies x join auth.users u on u.id = x.owner_id join ts_private.devices v on v.id = x.device_id
        where x.kind = 'help' and x.cancelled_at is null and x.released_at is null and ts_private.emergency_of(x.device_id) is not null), '[]'));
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
    -- Only after the owner has confirmed by email, so an operator alone cannot open a device, and
    -- never for a change of mind: nobody here should be talked into shortening that.
    if length(note) not between 10 and 500 then perform ts_private.fail('invalid', 'Write down why, in at least 10 characters.'); end if;
    update ts_private.emergencies set release_at = now() where id = (args->>'id')::uuid and kind = 'help' and confirmed_at is not null and cancelled_at is null
      and released_at is null and release_at > now() returning * into e;
    if e.id is null then perform ts_private.fail('wrong_state', 'That request is not waiting for a release.'); end if;
    select * into d from ts_private.devices where id = e.device_id;
    perform ts_private.log('operator', 'emergency_shortened', d, note);
    perform ts_private.mail_owner(e.owner_id, 'emergency_open', jsonb_build_object('device', d.name, 'id', d.id));
  else perform ts_private.fail('invalid', 'Unknown action.');
  end case;
  return 'true';
end $$;

-- ---------------------------------------------------------------- email

create or replace function ts_private.render(template text, v jsonb) returns jsonb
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
    lines := array['You asked for early access to ' || (v->>'device') || '. ' || case when (v->>'review')::boolean then 'Confirm that it was you, and a person will look at it.' else 'Confirm that it was you, and a 24 hour wait begins.' end, 'The link lasts one hour. If this was not you, ignore this message and change your password.'];
    label := 'Yes, it was me'; link := page || '/emergency?token=' || (v->>'token');
  when 'emergency_waiting' then subject := 'Your request is confirmed';
    lines := array['Your code for ' || (v->>'device') || ' can be opened from ' || day || ', for two days after that.', 'If things have calmed down, you can cancel the request and carry on.'];
    label := 'See or cancel the request'; link := page;
  when 'emergency_review' then subject := 'Your request is confirmed';
    lines := array['A person will read your request for ' || (v->>'device') || ' and reply. Because this is not the first one, it does not open by itself.', 'If someone is in danger, call your local emergency number. Calls always work.'];
    label := 'See or cancel the request'; link := page;
  when 'mind_waiting' then subject := 'Three days, starting now';
    lines := array['You asked to stop early on ' || (v->>'device') || '. Your code can be opened from ' || day || ', for 12 hours. If you do nothing, everything simply carries on.', 'Most people feel differently after a night or two. You can cancel at any time.'];
    label := 'See or cancel the request'; link := page;
  when 'opened_early' then subject := 'Your code was opened';
    lines := array['The code for ' || (v->>'device') || ' was opened before its date, from your account. If this was not you, change your password and write to us.'];
    label := 'Get help'; link := site || '/support';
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

create or replace function ts_private.tick() returns void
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
  -- What someone wrote about a problem is not kept longer than it is useful.
  update ts_private.emergencies set note = null where note is not null and requested_at < now() - interval '30 days';
  delete from ts_private.outbox where status <> 'queued' and created_at < now() - interval '30 days';
end $$;

-- ---------------------------------------------------------------- grants

revoke execute on all functions in schema ts_private from public, anon, authenticated;
revoke execute on function public.ts_offers() from public, anon, authenticated;
grant execute on function ts_private.api(text, jsonb), ts_private.billing_ids(), ts_private.operator(text, jsonb) to authenticated;
grant execute on function ts_private.billing(text, text) to anon;
grant execute on function ts_private.contact(text, text, text), ts_private.offers(), public.ts_offers() to anon, authenticated;
