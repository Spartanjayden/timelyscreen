-- Isolated, rolled-back database smoke test. Never returns a code.
begin;
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); k uuid; p text;
begin
  insert into auth.users(id) values (a),(b);
  perform set_config('request.jwt.claim.sub',a::text,true);
  k := (public.timelyscreen('prepare',null,'test',1)->>'id')::uuid;
  p := public.timelyscreen('reveal',k)->>'pin';
  assert p ~ '^[0-9]{4}$';
  assert not ((public.timelyscreen('list')->'items'->0) ? 'pin');
  perform set_config('request.jwt.claim.sub',b::text,true);
  assert jsonb_array_length(public.timelyscreen('list')->'items')=0;
  begin
    perform public.timelyscreen('reveal',k);
    raise exception 'Cross-account access';
  exception when others then if sqlerrm <> 'Device unavailable.' then raise; end if; end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform public.timelyscreen('activate',k);
  begin
    perform public.timelyscreen('reveal',k);
    raise exception 'Early access';
  exception when others then if sqlerrm <> 'This commitment is active.' then raise; end if; end;
  begin
    perform public.timelyscreen('remove',k);
    raise exception 'Early deletion';
  exception when others then if sqlerrm <> 'This commitment is active.' then raise; end if; end;
  update ts_private.commitments set unlock_at=now()-interval '1 minute' where id=k;
  assert public.timelyscreen('reveal',k)->>'pin'=p;
  perform public.timelyscreen('remove',k);
  assert jsonb_array_length(public.timelyscreen('list')->'items')=0;
end $$;
select has_function_privilege('authenticated','public.timelyscreen(text,uuid,text,int)','execute') as signed_in,
  has_function_privilege('anon','public.timelyscreen(text,uuid,text,int)','execute') as anonymous,
  has_table_privilege('authenticated','ts_private.commitments','select') as direct_read;
rollback;
