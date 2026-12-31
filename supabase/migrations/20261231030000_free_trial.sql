-- A free trial covers lockdowns of up to 7 days, so nobody gets a year for nothing. The plan's own limit
-- applies from the first payment. Nothing already running is changed, and a passcode still comes back on
-- its date whether or not the trial becomes a plan. Must match `trialDays` in lib/plans.ts.
create or replace function ts_private.access(uid uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce((
    select jsonb_build_object('plan', e.plan_id, 'status', e.status, 'periodEnd', e.period_end,
      'cancelAtPeriodEnd', e.cancel_at_period_end, 'customer', e.customer_id is not null,
      'entitled', ok, 'maxDevices', case when ok then p.max_devices else 0 end,
      'maxDays', case when not ok then 0 when e.status = 'trialing' then least(p.max_days, 7) else p.max_days end)
    from ts_private.entitlements e left join ts_private.plans p on p.id = e.plan_id
    cross join lateral (select p.id is not null and e.status in ('active', 'trialing', 'past_due')
      and (e.period_end is null or e.period_end + interval '7 days' > now()) as ok) x
    where e.user_id = uid),
    jsonb_build_object('plan', null, 'status', 'none', 'periodEnd', null, 'cancelAtPeriodEnd', false,
      'customer', false, 'entitled', false, 'maxDevices', 0, 'maxDays', 0))
$$;
