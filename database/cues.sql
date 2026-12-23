-- Test every possible four-digit input, including repeated and leading zeroes.
do $$
declare p text; seq jsonb; cue text; typed text;
begin
 for n in 0..9999 loop
  p:=lpad(n::text,4,'0');
  for pass in 0..1 loop
   typed:='';
   seq:=ts_private.cues(p,pass);
   assert jsonb_array_length(seq)=8;
   for cue in select jsonb_array_elements_text(seq) loop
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
 end loop;
end $$;
select 20000 as entries_checked;
