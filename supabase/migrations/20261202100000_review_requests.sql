-- ADR-0165: the morning after a visit the customer gets a link to rate it; the answer is stored here.
--
-- One row per visit (booking, event ticket or quad rental), created by the cron route when it asks for the review
-- and filled in when the customer answers on /atsiliepimas/<token>. The unique (source, source_id) is what makes
-- the request go out once per booking. Contact details are copied so a failed send can be retried without
-- re-reading the booking; the e-mail is only ever an account's confirmed one (ADR-0028).

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  source text not null check (source in ('booking', 'ticket', 'quad')),
  source_id uuid not null,
  reference text not null,
  service text not null check (service in ('pirtis', 'nakvyne', 'renginys', 'keturraciai')),
  visit_date date not null,
  customer_name text not null,
  phone text,
  email text,
  phone_key text,
  email_key text,
  attempts smallint not null default 0,
  last_attempt_at timestamptz,
  sent_at timestamptz,
  sent_via text[] not null default '{}',
  rating smallint check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (source, source_id),
  check ((rating is null) = (submitted_at is null))
);

comment on table public.reviews is 'Review request + answer per visit (ADR-0165). Written only by the security definer functions below.';

create index reviews_submitted_idx on public.reviews (submitted_at desc) where submitted_at is not null;
create index reviews_phone_key_idx on public.reviews (phone_key, created_at);
create index reviews_email_key_idx on public.reviews (email_key, created_at);

alter table public.reviews enable row level security;

create policy reviews_staff_read on public.reviews
  for select to authenticated using ((select private.has_permission('klientai')));

-- Contacts who asked not to be asked again (phone digits or lower-case e-mail).
create table public.review_opt_outs (
  contact_key text primary key,
  created_at timestamptz not null default now()
);

alter table public.review_opt_outs enable row level security;

-- Picks the visits that ended yesterday (or the day before, if a run was missed), creates their request rows and
-- returns every row still to be sent (new ones and failed ones, at most 3 attempts, 45 minutes apart). Qualifying:
-- confirmed or done (never waiting-for-payment or cancelled), a phone or an account's confirmed e-mail, not opted
-- out, and nobody the same contact was asked for in the last 30 days. Service role only.
create function public.claim_review_requests(p_limit integer default 50)
returns table (id uuid, token text, service text, reference text, customer_name text, phone text, email text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_today date := (now() at time zone 'Europe/Vilnius')::date;
begin
  insert into public.reviews (source, source_id, reference, service, visit_date, customer_name, phone, email, phone_key, email_key)
  select c.source, c.source_id, c.reference, c.service, c.ends_on, c.customer_name, c.phone, c.email, c.phone_key, c.email_key
    from (
      select distinct on (coalesce(x.phone_key, x.email_key)) x.*
        from (
          select 'booking'::text as source, b.id as source_id, b.reference,
                 case when b.kind = 'pirtis' then 'pirtis' else 'nakvyne' end as service,
                 case when b.kind = 'pirtis' then b.date + ((coalesce(b.start_hour, 0) + coalesce(b.hours, 0)) / 24)
                      else b.date + coalesce(b.nights, 1) end as ends_on,
                 b.customer_name, b.customer_phone as phone, public.account_notify_email(b.user_id) as email,
                 nullif(regexp_replace(coalesce(b.customer_phone, ''), '\D', '', 'g'), '') as phone_key,
                 lower(public.account_notify_email(b.user_id)) as email_key
            from public.bookings b
           where b.status in ('patvirtinta', 'ivykdyta')
          union all
          select 'ticket', t.id, t.reference,
                 case e.category when 'pirtis' then 'pirtis' when 'keturratis' then 'keturraciai' else 'renginys' end,
                 e.date,
                 t.customer_name, t.customer_phone, public.account_notify_email(t.user_id),
                 nullif(regexp_replace(coalesce(t.customer_phone, ''), '\D', '', 'g'), ''),
                 lower(public.account_notify_email(t.user_id))
            from public.event_tickets t
            join public.events e on e.id = t.event_id
           where t.status in ('patvirtinta', 'ivykdyta')
          union all
          select 'quad', q.id, q.reference, 'keturraciai',
                 q.date + ((q.start_hour + q.hours) / 24),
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
  returning r.id, r.token, r.service, r.reference, r.customer_name, r.phone, r.email;
end;
$$;

create function public.mark_review_sent(p_id uuid, p_via text[])
returns void
language sql
security definer
set search_path = ''
as $$
  update public.reviews set sent_at = now(), sent_via = p_via where id = p_id and sent_at is null;
$$;

-- What the review page shows for a token: the visit, the first name, and whether it was answered already.
create function public.review_by_token(p_token text)
returns table (service text, reference text, visit_date date, first_name text, rated boolean, rating smallint)
language sql
stable
security definer
set search_path = ''
as $$
  select r.service, r.reference, r.visit_date, split_part(btrim(r.customer_name), ' ', 1), r.rating is not null, r.rating
    from public.reviews r
   where r.token = p_token;
$$;

-- Saves the answer once. 'ok', 'already' (answered before) or 'unknown' (no such token).
create function public.submit_review(p_token text, p_rating smallint, p_comment text default null)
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
  select * into v_row from public.reviews where token = p_token for update;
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

-- "Do not ask me again": remembers the phone and the e-mail of that request.
create function public.opt_out_review(p_token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.reviews;
begin
  select * into v_row from public.reviews where token = p_token;
  if not found then return false; end if;
  insert into public.review_opt_outs (contact_key)
  select k from unnest(array[v_row.phone_key, v_row.email_key]) k where k is not null
  on conflict do nothing;
  return true;
end;
$$;

revoke execute on function public.claim_review_requests(integer) from public, anon, authenticated;
revoke execute on function public.mark_review_sent(uuid, text[]) from public, anon, authenticated;
revoke execute on function public.review_by_token(text) from public;
revoke execute on function public.submit_review(text, smallint, text) from public;
revoke execute on function public.opt_out_review(text) from public;
grant execute on function public.claim_review_requests(integer) to service_role;
grant execute on function public.mark_review_sent(uuid, text[]) to service_role;
grant execute on function public.review_by_token(text) to anon, authenticated;
grant execute on function public.submit_review(text, smallint, text) to anon, authenticated;
grant execute on function public.opt_out_review(text) to anon, authenticated;
