-- Pet fee follow-up (ADR-0172, review of PR #207).
--
-- 1. Only cabins may carry a pet fee; camper pitches stay at 0.
-- 2. The "Su augintiniu" note goes first, so a long visitor note cannot push it past the 300-character cut.

alter table public.stay_types add constraint stay_types_pet_fee_cabins_only check (kind = 'namelis' or pet_fee = 0);

do $$
declare
  v_def text;
  v_old text := 'v_note := left(concat_ws('' · '', v_note, ''Su augintiniu +'' || trim_scale(v_pet_fee) || '' €''), 300);';
  v_new text := 'v_note := left(concat_ws('' · '', ''Su augintiniu +'' || trim_scale(v_pet_fee) || '' €'', v_note), 300);';
begin
  select pg_get_functiondef('public.create_stay_booking_with_units(text,date,smallint,smallint,text,smallint,text,text,text,text,text,boolean)'::regprocedure) into v_def;
  if position(v_old in v_def) = 0 then
    raise exception 'create_stay_booking_with_units: pet note expression not found';
  end if;
  execute replace(v_def, v_old, v_new);
end;
$$;
