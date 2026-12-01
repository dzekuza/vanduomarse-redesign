-- ADR-0163: a free registration for an event without a seat limit is an event ticket, like a paid, limited one.
-- It used to be an inquiry (source 'renginys'), which staff saw in /admin/uzklausos but the calendar never drew.
-- Now `register_for_event` inserts a confirmed ticket (total 0): it counts in events.sold, shows inside the event in
-- the calendar and opens as a normal booking. Same arguments, grants and gates (the phone / account trigger on
-- event_tickets). The free-text message has no ticket column and is dropped. Existing registrations are copied.

create or replace function public.register_for_event(
  p_event_id uuid,
  p_people smallint,
  p_name text,
  p_email text default null,
  p_phone text default null,
  p_message text default null
)
returns table (id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.events;
begin
  select * into e from public.events
   where events.id = p_event_id and published and capacity is null
     and date >= (now() at time zone 'Europe/Vilnius')::date;
  if not found then
    raise exception 'Event unavailable' using errcode = '23503', hint = 'event_unavailable';
  end if;
  if p_people < 1 or p_people > 200 then
    raise exception 'Invalid party size' using errcode = '23514', hint = 'event_people';
  end if;

  return query
  insert into public.event_tickets (event_id, customer_name, customer_email, customer_phone,
                                    people, total, status, source)
  values (e.id, btrim(p_name), nullif(btrim(coalesce(p_email, '')), ''), nullif(btrim(coalesce(p_phone, '')), ''),
          p_people, 0, 'patvirtinta', 'svetaine')
  returning event_tickets.id;
end;
$$;

-- Copy the registrations already filed as inquiries (upcoming events only) into tickets, then mark them handled.
with moved as (
  select q.id as inquiry_id, e.id as event_id, q.customer_name, q.customer_email, q.customer_phone, q.guests
    from public.inquiries q
    join public.events e on e.title = q.event_type and e.date = q.date and e.capacity is null and e.published
   where q.source = 'renginys' and q.status = 'nauja' and e.date >= (now() at time zone 'Europe/Vilnius')::date
), ins as (
  insert into public.event_tickets (event_id, customer_name, customer_email, customer_phone, people, total, status, source)
  select event_id, customer_name, customer_email, customer_phone, guests::smallint, 0, 'patvirtinta', 'svetaine' from moved
  returning 1
)
update public.inquiries set status = 'susisiekta'
 where id in (select inquiry_id from moved);
