-- ADR-0166: collected reviews on the public service pages, only when staff approve each one.
--
-- `reviews.service` (ADR-0165) already says which page a review belongs to (pirtis, nakvyne, renginys,
-- keturraciai), so no mapping column is needed. New: `show_on_site`, off by default and switched on by staff in
-- /admin/atsiliepimai. Only a 4-5 star review with a comment can be shown. The public sees nothing but rating,
-- comment, first name + last initial, visit date and service, through two narrow anon-callable functions.

alter table public.reviews add column show_on_site boolean not null default false;

-- A hidden review stays hidden if it ever loses its comment; shown ones always qualify.
alter table public.reviews add constraint reviews_show_needs_praise
  check (not show_on_site or (rating >= 4 and comment is not null));

-- Staff (page permission `klientai`) switch a review on or off for the website.
create function public.set_review_visibility(p_id uuid, p_show boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.has_permission('klientai')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  update public.reviews set show_on_site = p_show where id = p_id;
  if not found then
    raise exception 'Review not found' using errcode = 'P0002';
  end if;
end;
$$;

-- "Jonas P." (a single word stays as it is).
create function private.review_display_name(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(btrim(p_name), ' ', 1) = regexp_replace(btrim(p_name), '^.*\s', '')
      then split_part(btrim(p_name), ' ', 1)
    else split_part(btrim(p_name), ' ', 1) || ' ' || upper(left(regexp_replace(btrim(p_name), '^.*\s', ''), 1)) || '.'
  end;
$$;

create function public.public_reviews(p_service text, p_limit integer default 6)
returns table (rating smallint, comment text, name text, visit_date date)
language sql
stable
security definer
set search_path = ''
as $$
  select r.rating, r.comment, private.review_display_name(r.customer_name), r.visit_date
    from public.reviews r
   where r.service = p_service and r.show_on_site and r.rating >= 4 and r.comment is not null
   order by r.submitted_at desc
   limit least(greatest(p_limit, 1), 20);
$$;

create function public.public_review_summary(p_service text)
returns table (total integer, average numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer, round(avg(r.rating), 1)
    from public.reviews r
   where r.service = p_service and r.show_on_site and r.rating >= 4 and r.comment is not null;
$$;

revoke execute on function public.set_review_visibility(uuid, boolean) from public, anon;
revoke execute on function public.public_reviews(text, integer) from public;
revoke execute on function public.public_review_summary(text) from public;
revoke execute on function private.review_display_name(text) from public;
grant execute on function public.set_review_visibility(uuid, boolean) to authenticated;
grant execute on function public.public_reviews(text, integer) to anon, authenticated;
grant execute on function public.public_review_summary(text) to anon, authenticated;
grant execute on function private.review_display_name(text) to anon, authenticated;
