-- Security review of 20261202140000: the 9-character short code never expired. It now resolves only for 30 days after
-- the request row was created (the cron asks the morning after a visit, so real use is within a day or two). The
-- 64-hex token in the e-mail link keeps working without a limit.

create or replace function public.review_by_token(p_token text)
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
   where r.token = p_token
      or (r.code = lower(p_token) and r.created_at > now() - interval '30 days');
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
  select * into v_row from public.reviews
   where token = p_token or (code = lower(p_token) and created_at > now() - interval '30 days')
   for update;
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
  select * into v_row from public.reviews
   where token = p_token or (code = lower(p_token) and created_at > now() - interval '30 days');
  if not found then return false; end if;
  insert into public.review_opt_outs (contact_key)
  select k from unnest(array[v_row.phone_key, v_row.email_key]) k where k is not null
  on conflict do nothing;
  return true;
end;
$$;
