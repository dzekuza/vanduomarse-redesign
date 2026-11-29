-- No long dashes on the site (owner, 2026-11-29): ranges use a short hyphen ("9:00-15:00", "I-V").
-- 1. The seminar layout's blurb, shown on /skaiciuokle and /sventes.
update public.spaces
   set blurb = replace(replace(blurb, '–', '-'), '—', '-')
 where blurb ~ '[–—]';

-- 2. The clash message staff see when a space is already hired ("nuoma 2027-06-11 12:00-18:00").
create or replace function private.space_window_taken(p_spaces text[], p_from timestamp without time zone, p_to timestamp without time zone, p_event uuid, p_booking uuid)
 returns text
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce(
    (select format('nuoma %s %s-%s', b.date, b.start_time, b.end_time)
       from public.space_bookings b
      where b.status <> 'atsaukta'
        and b.id is distinct from p_booking
        and (b.date + b.start_time) < p_to
        and p_from < (b.end_date + b.end_time)
        and private.spaces_clash(p_spaces, b.spaces)
      limit 1),
    (select format('renginys „%s“ %s %s', e.title, e.date, e.start_time)
       from public.events e
      where e.space_id is not null
        and e.id is distinct from p_event
        and (e.date + e.start_time) < p_to
        and p_from < (e.date + e.start_time + make_interval(mins => e.duration_minutes))
        and private.spaces_clash(p_spaces, array[e.space_id])
      limit 1)
  );
$function$;
