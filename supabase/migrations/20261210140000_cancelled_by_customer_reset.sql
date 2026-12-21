-- Vanduo Marse: a request that is no longer cancelled forgets that the customer cancelled it (ADR-0181).
-- A trigger, because staff actions and the payment functions both move requests out of 'atsaukta'.

create function public.reset_cancelled_by_customer() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status <> 'atsaukta' then
    new.cancelled_by_customer := false;
  end if;
  return new;
end;
$$;

create trigger reset_cancelled_by_customer before update on public.bookings
  for each row execute function public.reset_cancelled_by_customer();
create trigger reset_cancelled_by_customer before update on public.quad_rentals
  for each row execute function public.reset_cancelled_by_customer();
create trigger reset_cancelled_by_customer before update on public.event_tickets
  for each row execute function public.reset_cancelled_by_customer();
