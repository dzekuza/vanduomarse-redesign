-- Approved reviews per pirtininkas for the public /pirtis page (ADR-0195).
-- Same approval as the page reviews (show_on_site, 4 stars or more, ADR-0166): only tickets of sauna sessions a listed
-- pirtininkas led, with first name + initial, the 20 newest per person and their total and average.
create function public.public_sauna_master_reviews()
returns table (master_id text, rating smallint, comment text, name text, visit_date date, total integer, average numeric)
language sql
stable
security definer
set search_path = ''
as $$
  with approved as (
    select e.sauna_master_id as master_id, r.rating, r.comment, private.review_display_name(r.customer_name) as name,
           r.visit_date, r.submitted_at
      from public.reviews r
      join public.event_tickets t on r.source = 'ticket' and t.id = r.source_id
      join public.events e on e.id = t.event_id and e.category = 'pirtis'
      join public.sauna_masters m on m.id = e.sauna_master_id and m.active
     where r.show_on_site and r.rating >= 4
  ), ranked as (
    select a.*, count(*) over (partition by a.master_id)::integer as total, round(avg(a.rating) over (partition by a.master_id), 1) as average,
           row_number() over (partition by a.master_id order by a.submitted_at desc) as n
      from approved a
  )
  select master_id, rating, comment, name, visit_date, total, average
    from ranked
   where n <= 20
   order by master_id, n;
$$;

revoke execute on function public.public_sauna_master_reviews() from public;
grant execute on function public.public_sauna_master_reviews() to anon, authenticated;
