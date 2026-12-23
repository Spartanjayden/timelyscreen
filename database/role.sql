begin;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true) is not null as claims_ready;
insert into auth.users(id) values(auth.uid());
set local role authenticated;
do $$
declare id uuid;
begin
 id:=(public.timelyscreen('prepare',null,'role-test',1)->>'id')::uuid;
 assert jsonb_array_length(public.timelyscreen('issue',id)->'passes')=2;
 perform public.timelyscreen('activate',id);
 assert (public.timelyscreen('list')->'items'->0->>'unlock')::timestamptz>now();
end $$;
select current_user, jsonb_array_length(public.timelyscreen('list')->'items') as visible_test_records;
rollback;
