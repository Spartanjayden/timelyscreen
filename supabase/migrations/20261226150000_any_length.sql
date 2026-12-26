-- A first lockdown can be as long as the plan allows. The one-week cap is shelved, not deleted:
-- 'on' in settings.first_week brings it back. Nothing already agreed or running is changed.
insert into ts_private.settings(key, value) values ('first_week', 'off') on conflict (key) do nothing;
create or replace function ts_private.lockdown_finished(uid uuid) returns boolean
language sql stable set search_path = '' as $$
  select ts_private.setting('first_week') <> 'on' or exists (select 1 from ts_private.history h where h.owner_id = uid and h.recovery in ('skip', 'second') and h.ended_early_at is null and (h.ends_at <= now() or h.done_days > 0))
$$;
revoke execute on function ts_private.lockdown_finished(uuid) from public, anon, authenticated;
