-- An Instruktorius reads the answered reviews of the tickets sold for their own group lessons (first names only), like my_sauna_reviews does for a Pirtininkas (ADR-0190).
create function public.my_lesson_reviews()
returns table (id uuid, visit_date date, rating smallint, comment text, customer text, session_title text, submitted_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.visit_date, r.rating, r.comment, split_part(btrim(r.customer_name), ' ', 1), e.title, r.submitted_at
    from public.reviews r
    join public.event_tickets t on r.source = 'ticket' and t.id = r.source_id
    join public.events e on e.id = t.event_id and e.category = 'akademija'
    join public.lesson_instructors l on l.id = e.instructor_id
   where l.user_id = (select auth.uid())
     and r.submitted_at is not null
     and (select private.has_permission('instruktorius'))
   order by r.submitted_at desc
   limit 200;
$$;

revoke execute on function public.my_lesson_reviews() from public, anon;
grant execute on function public.my_lesson_reviews() to authenticated;
