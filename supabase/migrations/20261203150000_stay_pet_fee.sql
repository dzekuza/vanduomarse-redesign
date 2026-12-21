-- Pet fee for stays (ADR-0172).
--
-- `stay_types.pet_fee` is the flat price per booking for bringing a pet; 0 = the website does not offer it.
-- `bookings.pet_fee` stores what was charged. The fee joins the subtotal before discount codes and coupons.
-- Additive: both stay RPCs gain `p_pet boolean default false`, so the deployed app keeps working.

alter table public.stay_types add column pet_fee numeric(10, 2) not null default 0 check (pet_fee >= 0 and pet_fee <= 10000);
comment on column public.stay_types.pet_fee is 'Flat fee per booking for bringing a pet, EUR incl. PVM; 0 = pets not offered online.';

alter table public.bookings add column pet_fee numeric(10, 2) not null default 0 check (pet_fee >= 0);
comment on column public.bookings.pet_fee is 'Pet fee included in total; 0 = no pet.';

update public.stay_types set pet_fee = 20 where kind = 'namelis';

-- Re-create the booking function from its live definition, so nothing else in it is touched.
do $$
declare
  v_def text;
  v_old text;
  v_new text;
  v_pairs text[][] := array[
    ['p_discount_code text DEFAULT NULL::text)', 'p_discount_code text DEFAULT NULL::text, p_pet boolean DEFAULT false)'],
    ['  v_ref text;', E'  v_ref text;\n  v_pet_fee numeric := 0;'],
    ['  v_subtotal := private.stay_price(t, p_date, p_nights) * p_units;',
     E'  if coalesce(p_pet, false) then\n    if t.pet_fee <= 0 then\n      raise exception ''Pets are not offered for this stay type'' using errcode = ''23514'', hint = ''stay_pet'';\n    end if;\n    v_pet_fee := t.pet_fee;\n    v_note := left(concat_ws('' · '', v_note, ''Su augintiniu +'' || trim_scale(v_pet_fee) || '' €''), 300);\n  end if;\n\n  v_subtotal := private.stay_price(t, p_date, p_nights) * p_units + v_pet_fee;'],
    ['stay_units, guests, total, status, source, note, discount_code_id, discount_code, discount_amount)',
     'stay_units, guests, total, status, source, note, discount_code_id, discount_code, discount_amount, pet_fee)'],
    ['v_code_id, v_code_text, v_code_discount)', 'v_code_id, v_code_text, v_code_discount, v_pet_fee)']
  ];
begin
  select pg_get_functiondef('public.create_stay_booking_with_units(text,date,smallint,smallint,text,smallint,text,text,text,text,text)'::regprocedure) into v_def;
  for i in 1 .. array_length(v_pairs, 1) loop
    v_old := v_pairs[i][1];
    v_new := v_pairs[i][2];
    if position(v_old in v_def) = 0 then
      raise exception 'create_stay_booking_with_units: expected text not found: %', v_old;
    end if;
    v_def := replace(v_def, v_old, v_new);
  end loop;
  drop function public.create_stay_booking(text, date, smallint, smallint, text, text, text, text, text, text);
  drop function public.create_stay_booking_with_units(text, date, smallint, smallint, text, smallint, text, text, text, text, text);
  execute v_def;

  -- save_stay_type with the new key; a caller that does not send `pet_fee` keeps the stored value.
  select pg_get_functiondef('public.save_stay_type(jsonb,jsonb)'::regprocedure) into v_def;
  v_pairs := array[
    ['sort_order, bookable_until)', 'sort_order, bookable_until, pet_fee)'],
    [E'(p_type ->> ''bookable_until'')::date\n', E'(p_type ->> ''bookable_until'')::date,\n    coalesce((p_type ->> ''pet_fee'')::numeric, 0)\n'],
    ['    updated_at = now();', E'    pet_fee = case when p_type ? ''pet_fee'' then excluded.pet_fee else public.stay_types.pet_fee end,\n    updated_at = now();']
  ];
  for i in 1 .. array_length(v_pairs, 1) loop
    v_old := v_pairs[i][1];
    v_new := v_pairs[i][2];
    if position(v_old in v_def) = 0 then
      raise exception 'save_stay_type: expected text not found: %', v_old;
    end if;
    v_def := replace(v_def, v_old, v_new);
  end loop;
  execute v_def;
end;
$$;

create function public.create_stay_booking(
  p_stay_type_id text,
  p_date date,
  p_nights smallint,
  p_guests smallint,
  p_name text,
  p_email text default null,
  p_phone text default null,
  p_note text default null,
  p_coupon text default null,
  p_discount_code text default null,
  p_pet boolean default false
)
returns table (id uuid, reference text, total numeric, discount numeric, code_discount numeric)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_guests is null then
    raise exception 'Guest count required' using errcode = '23514', hint = 'stay_guests';
  end if;
  return query select * from public.create_stay_booking_with_units(
    p_stay_type_id, p_date, p_nights, 1::smallint, p_name, p_guests, p_email, p_phone, p_note, p_coupon, p_discount_code, p_pet
  );
end;
$$;

revoke execute on function public.create_stay_booking_with_units(text, date, smallint, smallint, text, smallint, text, text, text, text, text, boolean) from public;
revoke execute on function public.create_stay_booking(text, date, smallint, smallint, text, text, text, text, text, text, boolean) from public;
grant execute on function public.create_stay_booking_with_units(text, date, smallint, smallint, text, smallint, text, text, text, text, text, boolean) to anon, authenticated;
grant execute on function public.create_stay_booking(text, date, smallint, smallint, text, text, text, text, text, text, boolean) to anon, authenticated;

notify pgrst, 'reload schema';
