-- ADR-0211, step 1 of 2. Safe with the code already deployed.
-- The ticket functions take `p_user`, so the server can file a ticket for a signed-in customer with the service role
-- (the only role that may set it). `register_for_event` is free, so it now refuses a priced event.
-- Step 2 (the next migration) takes the two ticket functions away from browsers: apply it AFTER the new code is live.

drop function public.create_event_ticket(uuid, smallint, text, text, text);

create function public.create_event_ticket(
  p_event_id uuid,
  p_people smallint,
  p_name text,
  p_email text default null,
  p_phone text default null,
  p_user uuid default null
)
returns table (id uuid, reference text, total numeric)
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.events;
begin
  select * into e from public.events
   where events.id = p_event_id and category <> 'keturratis' and published and capacity is not null
     and program_id is null
     and date >= (now() at time zone 'Europe/Vilnius')::date;
  if not found then
    raise exception 'Event unavailable' using errcode = '23503', hint = 'event_unavailable';
  end if;
  if p_people < 1 or p_people > 20 then
    raise exception 'Invalid party size' using errcode = '23514', hint = 'event_people';
  end if;

  if (select count(*) from public.event_tickets t
       where t.status = 'laukia' and t.created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Too many pending requests' using errcode = '54000', hint = 'too_many_requests';
  end if;

  -- The capacity trigger raises 23P01 / event_full when the seats are gone;
  -- the PR- reference comes from the ticket reference trigger.
  return query
  insert into public.event_tickets (event_id, customer_name, customer_email, customer_phone,
                                    people, total, status, source, user_id)
  values (e.id, btrim(p_name), nullif(btrim(coalesce(p_email, '')), ''), nullif(btrim(coalesce(p_phone, '')), ''),
          p_people, p_people * coalesce(e.price, 0), 'laukia', 'svetaine',
          case when (select auth.role()) = 'service_role' then p_user else (select auth.uid()) end)
  returning event_tickets.id, event_tickets.reference, event_tickets.total;
end;
$$;

revoke execute on function public.create_event_ticket(uuid, smallint, text, text, text, uuid) from public;
grant execute on function public.create_event_ticket(uuid, smallint, text, text, text, uuid) to anon, authenticated, service_role;

drop function public.create_program_ticket(uuid, smallint, smallint, text, text, text, text);

create function public.create_program_ticket(
  p_event_id uuid,
  p_adults smallint,
  p_children smallint,
  p_name text,
  p_email text default null,
  p_phone text default null,
  p_discount_code text default null,
  p_user uuid default null
)
returns table (id uuid, reference text, total numeric, code_discount numeric)
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.events;
  pr public.sauna_programs;
  v_people integer := p_adults::integer + p_children;
  v_total numeric;
  v_code_id uuid;
  v_code_text text;
  v_code_discount numeric;
begin
  select * into e from public.events
   where events.id = p_event_id and events.category = 'pirtis'
     and events.published and events.capacity is not null
   for update;
  if not found or e.date + e.start_time <= (clock_timestamp() at time zone 'Europe/Vilnius') then
    raise exception 'Event unavailable' using errcode = '23503', hint = 'event_unavailable';
  end if;

  if e.program_id is not null then
    select * into pr from public.sauna_programs
     where sauna_programs.id = e.program_id and sauna_programs.active and sauna_programs.kind = 'session';
    if not found then
      raise exception 'Program unavailable' using errcode = '23503', hint = 'event_unavailable';
    end if;
  end if;

  if v_people is null or p_adults < 0 or p_children < 0 or v_people < 1 or v_people > 20
     or (pr.pricing is distinct from 'family' and p_children > 0)
     or (pr.pricing = 'family' and p_adults < 1) then
    raise exception 'Invalid party size' using errcode = '23514', hint = 'event_people';
  end if;

  if (select count(*) from public.event_tickets t
       where t.status = 'laukia' and t.created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Too many pending requests' using errcode = '54000', hint = 'too_many_requests';
  end if;

  v_total := case when e.program_id is null then v_people * coalesce(e.price, 0)
    else p_adults * pr.price + p_children * coalesce(pr.child_price, pr.price) end;

  select dc.code_id, dc.code, dc.amount into v_code_id, v_code_text, v_code_discount
  from private.apply_discount_code(p_discount_code, 'pirtis', v_total) dc;
  v_code_discount := coalesce(v_code_discount, 0);

  -- The existing trigger checks live capacity and raises event_full when needed.
  return query
  insert into public.event_tickets (event_id, customer_name, customer_email, customer_phone,
                                    people, children, total, status, source,
                                    discount_code_id, discount_code, discount_amount, user_id)
  values (e.id, btrim(p_name), nullif(btrim(coalesce(p_email, '')), ''), nullif(btrim(coalesce(p_phone, '')), ''),
          v_people, p_children, v_total - v_code_discount, 'laukia', 'svetaine',
          v_code_id, v_code_text, v_code_discount,
          case when (select auth.role()) = 'service_role' then p_user else (select auth.uid()) end)
  returning event_tickets.id, event_tickets.reference, event_tickets.total, event_tickets.discount_amount;
end;
$$;

revoke execute on function public.create_program_ticket(uuid, smallint, smallint, text, text, text, text, uuid) from public;
grant execute on function public.create_program_ticket(uuid, smallint, smallint, text, text, text, text, uuid) to anon, authenticated, service_role;

create or replace function public.register_for_event(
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
   where events.id = p_event_id and published and capacity is null and coalesce(price, 0) = 0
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
