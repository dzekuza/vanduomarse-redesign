-- Publishing from the SEO dashboard (seo.gvozdovic.com): its signed webhook calls POST /api/seo/publish, which
-- runs this function with the service role. Like the other service-role entry points it is the only write path:
-- the route never touches `articles` directly. Upserts by slug so a repeated publish updates the same article.

create function public.publish_article_from_seo(
  p_slug text,
  p_title text,
  p_excerpt text,
  p_body text,
  p_published_at timestamptz
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text;
begin
  insert into public.articles (slug, title, excerpt, body, published, published_at)
  values (p_slug, left(p_title, 160), left(coalesce(p_excerpt, ''), 300), p_body, true, p_published_at)
  on conflict (slug) do update
    set title = excluded.title,
        excerpt = excluded.excerpt,
        body = excluded.body,
        published = true,
        published_at = coalesce(public.articles.published_at, excluded.published_at)
  returning slug into v_slug;
  return v_slug;
end;
$$;

revoke execute on function public.publish_article_from_seo(text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.publish_article_from_seo(text, text, text, text, timestamptz) to service_role;
