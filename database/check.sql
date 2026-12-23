-- Isolated, rolled-back database smoke test. Never returns a code.
begin;
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); k uuid; old_id uuid; p text; old_pin text; pass jsonb; cue text; typed text; result jsonb;
begin
  insert into auth.users(id) values (a),(b);
  perform set_config('request.jwt.claim.sub',a::text,true);
  k := (public.timelyscreen('prepare',null,'test',1)->>'id')::uuid;
  select decrypted_secret into old_pin from vault.decrypted_secrets where id=(select secret_id from ts_private.commitments where id=k);
  perform public.timelyscreen('issue',k);
  old_id:=k;
  k := (public.timelyscreen('restart',k)->>'id')::uuid;
  assert k<>old_id;
  select decrypted_secret into p from vault.decrypted_secrets where id=(select secret_id from ts_private.commitments where id=k);
  assert p<>old_pin;
  begin
    perform public.timelyscreen('activate',k);
    raise exception 'Activated without issuing';
  exception when others then if sqlerrm <> 'Invalid action.' then raise; end if; end;
  result:=public.timelyscreen('issue',k);
  assert jsonb_array_length(result->'passes')=2;
  assert not (result ? 'pin');
  for pass in select jsonb_array_elements(result->'passes') loop
    typed:='';
    for cue in select jsonb_array_elements_text(pass) loop
      assert length(typed)<4;
      if cue='erase' then
        assert length(typed)>0;
        typed:=left(typed,-1);
      else
        assert cue ~ '^([dm][0-9]|l[2-9])$';
        typed:=typed||right(cue,1);
      end if;
    end loop;
    assert typed=p;
  end loop;
  begin
    perform public.timelyscreen('issue',k);
    raise exception 'Replay';
  exception when others then if sqlerrm not like 'Already played%' then raise; end if; end;
  begin
    perform public.timelyscreen('reveal',k);
    raise exception 'Pending reveal';
  exception when others then if sqlerrm <> 'Invalid action.' then raise; end if; end;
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
  perform public.timelyscreen('extend',k,null,90);
  assert (public.timelyscreen('list')->'items'->0->>'unlock')::timestamptz=now()+interval '2160 hours';
  update ts_private.commitments set unlock_at=now()-interval '1 minute' where id=k;
  assert public.timelyscreen('reveal',k)->>'pin'=p;
  begin
    perform public.timelyscreen('extend',k,null,90);
    raise exception 'Extended exposed code';
  exception when others then if sqlerrm <> 'Invalid action.' then raise; end if; end;
  perform public.timelyscreen('remove',k);
  assert jsonb_array_length(public.timelyscreen('list')->'items')=0;
end $$;
select has_function_privilege('authenticated','public.timelyscreen(text,uuid,text,int)','execute') as signed_in,
  has_function_privilege('anon','public.timelyscreen(text,uuid,text,int)','execute') as anonymous,
  has_table_privilege('authenticated','ts_private.commitments','select') as direct_read;
rollback;
