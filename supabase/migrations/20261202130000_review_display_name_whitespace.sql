-- Security review of 20261202120000: the display name split on a plain space but found the last word with \s, so a
-- name containing a tab or line break could be shown in full. Split once, on any whitespace, and use that array for both parts.
create or replace function private.review_display_name(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  with w as (select regexp_split_to_array(btrim(p_name), '\s+') as a)
  select case
    when coalesce(array_length(a, 1), 0) < 2 then coalesce(a[1], '')
    else a[1] || ' ' || upper(left(a[array_length(a, 1)], 1)) || '.'
  end
  from w;
$$;
