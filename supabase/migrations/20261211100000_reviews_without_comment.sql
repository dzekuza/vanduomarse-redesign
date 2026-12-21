-- A 4-5 star review without a comment can be shown too: stars and name only (ADR-0184).

alter table public.reviews drop constraint reviews_show_needs_praise;
alter table public.reviews add constraint reviews_show_needs_praise
  check (not show_on_site or coalesce(rating, 0) >= 4);

create or replace function public.public_reviews(p_service text, p_limit integer default 6)
returns table (rating smallint, comment text, name text, visit_date date)
language sql
stable
security definer
set search_path = ''
as $$
  select r.rating, r.comment, private.review_display_name(r.customer_name), r.visit_date
    from public.reviews r
   where r.service = p_service and r.show_on_site and r.rating >= 4
   order by r.submitted_at desc
   limit least(greatest(p_limit, 1), 20);
$$;

create or replace function public.public_review_summary(p_service text)
returns table (total integer, average numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer, round(avg(r.rating), 1)
    from public.reviews r
   where r.service = p_service and r.show_on_site and r.rating >= 4;
$$;
