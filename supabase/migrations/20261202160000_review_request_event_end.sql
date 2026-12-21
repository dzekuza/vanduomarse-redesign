-- ADR-0165 addendum: a review request goes out the morning after the visit ENDS. An event ticket used the event's start
-- date as its end, so a camp or a session running past midnight was asked about while it was still on. The end is now
-- the date of start + duration (an event without a duration ends on its start date). Everything else in
-- claim_review_requests is unchanged from 20261202140000 / 20261202150000.

create or replace function public.claim_review_requests(p_limit integer default 50)
returns table(id uuid, token text, code text, service text, reference text, customer_name text, phone text, email text,
              starts_on date, visit_time text, visit_title text)
language plpgsql
security definer
set search_path to ''
as $function$
#variable_conflict use_column
declare
  v_today date := (now() at time zone 'Europe/Vilnius')::date;
begin
  insert into public.reviews (source, source_id, reference, service, visit_date, starts_on, visit_time, visit_title,
                              customer_name, phone, email, phone_key, email_key)
  select c.source, c.source_id, c.reference, c.service, c.ends_on, c.starts_on, c.visit_time, c.visit_title,
         c.customer_name, c.phone, c.email, c.phone_key, c.email_key
    from (
      select distinct on (coalesce(x.phone_key, x.email_key)) x.*
        from (
          select 'booking'::text as source, b.id as source_id, b.reference,
                 case when b.kind = 'pirtis' then 'pirtis' else 'nakvyne' end as service,
                 case when b.kind = 'pirtis' then b.date + ((coalesce(b.start_hour, 0) + coalesce(b.hours, 0)) / 24)
                      else b.date + coalesce(b.nights, 1) end as ends_on,
                 b.date as starts_on,
                 case when b.kind = 'pirtis' and b.start_hour is not null then lpad(b.start_hour::text, 2, '0') || ':00' end as visit_time,
                 case when b.kind = 'pirtis' then coalesce(s.name, 'Pirtis') else coalesce(st.label, 'Nakvynė') end as visit_title,
                 b.customer_name, b.customer_phone as phone, public.account_notify_email(b.user_id) as email,
                 nullif(regexp_replace(coalesce(b.customer_phone, ''), '\D', '', 'g'), '') as phone_key,
                 lower(public.account_notify_email(b.user_id)) as email_key
            from public.bookings b
            left join public.saunas s on s.id = b.sauna_id
            left join public.stay_types st on st.id = b.stay_type_id
           where b.status in ('patvirtinta', 'ivykdyta')
          union all
          select 'ticket', t.id, t.reference,
                 case e.category when 'pirtis' then 'pirtis' when 'keturratis' then 'keturraciai' else 'renginys' end,
                 (e.date + e.start_time + coalesce(e.duration_minutes, 0) * interval '1 minute')::date,
                 e.date,
                 to_char(e.start_time, 'HH24:MI'),
                 e.title,
                 t.customer_name, t.customer_phone, public.account_notify_email(t.user_id),
                 nullif(regexp_replace(coalesce(t.customer_phone, ''), '\D', '', 'g'), ''),
                 lower(public.account_notify_email(t.user_id))
            from public.event_tickets t
            join public.events e on e.id = t.event_id
           where t.status in ('patvirtinta', 'ivykdyta')
          union all
          select 'quad', q.id, q.reference, 'keturraciai',
                 q.date + ((q.start_hour + q.hours) / 24),
                 q.date,
                 lpad(q.start_hour::text, 2, '0') || ':00',
                 'Keturračių nuoma',
                 q.customer_name, q.customer_phone, public.account_notify_email(q.user_id),
                 nullif(regexp_replace(coalesce(q.customer_phone, ''), '\D', '', 'g'), ''),
                 lower(public.account_notify_email(q.user_id))
            from public.quad_rentals q
           where q.status in ('patvirtinta', 'ivykdyta')
        ) x
       where x.ends_on < v_today
         and x.ends_on >= v_today - 2
         and (x.phone_key is not null or x.email_key is not null)
         and not exists (select 1 from public.review_opt_outs o where o.contact_key in (x.phone_key, x.email_key))
         and not exists (
           select 1 from public.reviews r
            where r.created_at > now() - interval '30 days'
              and ((x.phone_key is not null and r.phone_key = x.phone_key) or (x.email_key is not null and r.email_key = x.email_key)))
         and not exists (select 1 from public.reviews r where r.source = x.source and r.source_id = x.source_id)
       order by coalesce(x.phone_key, x.email_key), x.ends_on desc
    ) c
   order by c.ends_on
   limit greatest(p_limit, 0)
  on conflict (source, source_id) do nothing;

  return query
  update public.reviews r
     set attempts = r.attempts + 1, last_attempt_at = now()
   where r.sent_at is null
     and r.attempts < 3
     and (r.last_attempt_at is null or r.last_attempt_at < now() - interval '45 minutes')
  returning r.id, r.token, r.code, r.service, r.reference, r.customer_name, r.phone, r.email,
            coalesce(r.starts_on, r.visit_date), r.visit_time, r.visit_title;
end;
$function$;
