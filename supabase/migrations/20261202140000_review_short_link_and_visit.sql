-- ADR-0165 addendum: a short link and the visit's time and title in the review request.
--
-- 1. `reviews.code`: a 9-character lower-case code (31 symbols without look-alikes, about 44 bits) for the SMS link
--    /a/<code>. The 64-hex token keeps working. Every function that takes a token also takes a code.
-- 2. `reviews.starts_on`, `visit_time`, `visit_title`: what the customer visited, copied when the request is claimed
--    (sauna: its name + start hour; stay: the stay type label; ticket: the event title + start time; quads: rental + start hour).

create function private.new_review_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  result text := '';
begin
  for i in 0..8 loop
    result := result || substr(alphabet, (get_byte(bytes, i) % 31) + 1, 1);
  end loop;
  return result;
end;
$$;

alter table public.reviews
  add column code text,
  add column starts_on date,
  add column visit_time text,
  add column visit_title text;

update public.reviews set code = private.new_review_code() where code is null;
update public.reviews set starts_on = visit_date where starts_on is null;

alter table public.reviews
  alter column code set not null,
  alter column code set default private.new_review_code(),
  add constraint reviews_code_key unique (code),
  add constraint reviews_code_shape check (code ~ '^[a-hj-km-np-z2-9]{9}$');

-- Claim: same rules as before, now also returning the short code and the visit details.
drop function public.claim_review_requests(integer);

create function public.claim_review_requests(p_limit integer default 50)
returns table (id uuid, token text, code text, service text, reference text, customer_name text, phone text, email text,
               starts_on date, visit_time text, visit_title text)
language plpgsql
security definer
set search_path = ''
as $$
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
                 e.date,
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
$$;

revoke execute on function public.claim_review_requests(integer) from public, anon, authenticated;
grant execute on function public.claim_review_requests(integer) to service_role;

-- The three public functions find the row by the long token or the short code.
drop function public.review_by_token(text);

create function public.review_by_token(p_token text)
returns table (service text, reference text, visit_date date, first_name text, rated boolean, rating smallint,
               starts_on date, visit_time text, visit_title text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.service, r.reference, r.visit_date, split_part(btrim(r.customer_name), ' ', 1), r.rating is not null, r.rating,
         coalesce(r.starts_on, r.visit_date), r.visit_time, r.visit_title
    from public.reviews r
   where r.token = p_token or r.code = lower(p_token);
$$;

create or replace function public.submit_review(p_token text, p_rating smallint, p_comment text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.reviews;
begin
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'Invalid rating' using errcode = '23514', hint = 'review_rating';
  end if;
  select * into v_row from public.reviews where token = p_token or code = lower(p_token) for update;
  if not found then return 'unknown'; end if;
  if v_row.rating is not null then return 'already'; end if;
  update public.reviews
     set rating = p_rating,
         comment = left(nullif(btrim(coalesce(p_comment, '')), ''), 1000),
         submitted_at = now()
   where id = v_row.id;
  return 'ok';
end;
$$;

create or replace function public.opt_out_review(p_token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.reviews;
begin
  select * into v_row from public.reviews where token = p_token or code = lower(p_token);
  if not found then return false; end if;
  insert into public.review_opt_outs (contact_key)
  select k from unnest(array[v_row.phone_key, v_row.email_key]) k where k is not null
  on conflict do nothing;
  return true;
end;
$$;

revoke execute on function public.review_by_token(text) from public;
grant execute on function public.review_by_token(text) to anon, authenticated;
revoke execute on function private.new_review_code() from public;
