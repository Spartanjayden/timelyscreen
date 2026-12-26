-- One porn blocker, one setup. A new lockdown always has the adult website filter, no new apps and no
-- account changes. Blocking Reddit too is the only choice, and the length is separate. App limits,
-- schedules, website lists and app deletion are shelved with the earlier modes: 'on' in
-- settings.modes brings them all back. Only replaces one function. Nothing saved is changed.
create or replace function ts_private.restrictions(raw jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare k text; clean jsonb := '{}'; n int; s jsonb := raw->'schedule';
begin
  if jsonb_typeof(raw) is distinct from 'object' then perform ts_private.fail('invalid', 'Check your choices and try again.'); end if;
  foreach k in array array['web', 'sites', 'install', 'remove', 'account', 'reddit'] loop
    if raw ? k and jsonb_typeof(raw->k) <> 'boolean' then perform ts_private.fail('invalid', 'Check your choices and try again.'); end if;
    if raw->k = 'true' and (k not in ('sites', 'reddit') or raw->'web' = 'true') then clean := clean || jsonb_build_object(k, true); end if;
  end loop;
  -- What is always on is decided here, not in the browser.
  if ts_private.setting('modes') <> 'on' then
    return '{"web": true, "install": true, "account": true}'::jsonb || case when raw->'reddit' = 'true' then '{"reddit": true}'::jsonb else '{}'::jsonb end;
  end if;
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

revoke execute on function ts_private.restrictions(jsonb) from public, anon, authenticated;
