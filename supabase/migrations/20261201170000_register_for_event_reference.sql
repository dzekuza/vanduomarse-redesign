-- ADR-0164: a free registration is a confirmed ticket, so the visitor gets the usual confirmation (SMS / e-mail with the
-- PR- reference) like any other booking. `register_for_event` now returns the ticket reference as well as its id.
-- The return type changes, so the function is dropped and created again with the same limits and grants.

drop function public.register_for_event(uuid, smallint, text, text, text, text);

create function public.register_for_event(
  p_event_id uuid,
  p_people smallint,
  p_name text,
  p_email text default null,
  p_phone text default null,
  p_message text default null
)
returns table (id uuid, reference text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.events;
  v_email text := nullif(btrim(coalesce(p_email, '')), '');
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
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
  if length(btrim(coalesce(p_name, ''))) not between 2 and 120 then
    raise exception 'Invalid name' using errcode = '23514', hint = 'event_people';
  end if;

  if (select count(*) from public.event_tickets t
       where t.source = 'svetaine' and t.total = 0 and t.created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Too many pending requests' using errcode = '54000', hint = 'too_many_requests';
  end if;

  if (select count(*) from public.event_tickets t
       where t.source = 'svetaine' and t.total = 0 and t.status <> 'atsaukta'
         and t.created_at > now() - interval '24 hours'
         and ((v_email is not null and lower(t.customer_email) = lower(v_email))
           or (v_phone is not null
               and regexp_replace(coalesce(t.customer_phone, ''), '\D', '', 'g') = regexp_replace(v_phone, '\D', '', 'g')))
      ) >= 5 then
    raise exception 'Too many registrations for this contact' using errcode = '54000', hint = 'too_many_pending';
  end if;

  return query
  insert into public.event_tickets (event_id, customer_name, customer_email, customer_phone,
                                    people, total, status, source)
  values (e.id, btrim(p_name), v_email, v_phone, p_people, 0, 'patvirtinta', 'svetaine')
  returning event_tickets.id, event_tickets.reference;
end;
$$;

revoke execute on function public.register_for_event(uuid, smallint, text, text, text, text) from public;
grant execute on function public.register_for_event(uuid, smallint, text, text, text, text) to anon, authenticated;
