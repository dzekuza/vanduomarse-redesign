-- Removing a discount code from /admin/nuolaidos (ADR-0187).
--
-- A used code could only be switched off, so old codes stayed on the list for good. A hard delete would unlink
-- its requests (`on delete set null`) and lose the code's use history, so removing a code now stamps
-- `deleted_at`: the row stays, the list and every checkout ignore it, and the same text can be created again.
-- Past requests are untouched: each keeps its own discount_code and discount_amount.

alter table public.discount_codes add column deleted_at timestamptz;

-- A removed code is always off, so `check_discount_code` (active codes only) never returns it.
alter table public.discount_codes add constraint discount_codes_deleted_off check (deleted_at is null or not active);

alter table public.discount_codes drop constraint discount_codes_code_key;
create unique index discount_codes_code_live_key on public.discount_codes (code) where deleted_at is null;

-- Same body as 20261105150000, but picks the live row when a removed code had the same text.
create or replace function private.apply_discount_code(p_code text, p_service text, p_subtotal numeric)
returns table (code_id uuid, code text, amount numeric)
language plpgsql set search_path = '' as $$
declare
  d public.discount_codes;
  v_code text := private.normalize_discount_code(p_code);
  v_today date := (now() at time zone 'Europe/Vilnius')::date;
begin
  if v_code = '' then
    return;
  end if;
  select * into d from public.discount_codes where discount_codes.code = v_code and discount_codes.deleted_at is null for update;
  if not found or not d.active or not (p_service = any (d.services))
     or (d.valid_from is not null and v_today < d.valid_from)
     or (d.valid_until is not null and v_today > d.valid_until) then
    raise exception 'Discount code not valid' using errcode = '23514', hint = 'discount_invalid';
  end if;
  if d.max_uses is not null and private.discount_code_uses(d.id) >= d.max_uses then
    raise exception 'Discount code used up' using errcode = '23514', hint = 'discount_used_up';
  end if;
  return query select d.id, d.code,
    case d.kind
      when 'procentai' then round(greatest(p_subtotal, 0) * d.value / 100, 2)
      else least(d.value, greatest(p_subtotal, 0))
    end;
end;
$$;
