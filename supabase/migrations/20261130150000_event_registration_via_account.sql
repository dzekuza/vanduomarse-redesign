-- ADR-0160: the booking gate signs visitors in with the account login (phone or email), so an event
-- registration (`register_for_event`, an inquiry with source 'renginys') may now be filed by a signed-in
-- account. Accept it when every contact on the row is the caller's own confirmed phone or email, as
-- bookings, quad rentals and event tickets already do (20261104150000_customer_accounts.sql). Anyone
-- else still needs a recently SMS-verified phone. Same function otherwise.

create or replace function private.require_verified_phone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text;
begin
  if coalesce(auth.role(), '') not in ('anon', 'authenticated') or private.is_staff() then
    return new;
  end if;

  case tg_table_name
    when 'coupons' then
      v_phone := new.buyer_phone;
    when 'inquiries' then
      if new.source <> 'renginys' then
        return new;
      end if;
      if private.account_owns_contact(new.customer_phone, new.customer_email) then
        return new;
      end if;
      v_phone := new.customer_phone;
    else
      if new.source <> 'svetaine' then
        return new;
      end if;
      if private.account_owns_contact(new.customer_phone, new.customer_email) then
        return new;
      end if;
      v_phone := new.customer_phone;
  end case;

  if not private.phone_recently_verified(v_phone) then
    raise exception 'Phone number not verified' using errcode = '42501', hint = 'phone_unverified';
  end if;
  return new;
end;
$$;
