-- Vanduo Marse: articles (blog). Owners write them at /admin/straipsniai; published ones are public at /straipsniai.
-- Body is plain text: blank line = new paragraph. Covers live in the public `page-photos` bucket under `straipsniai/`.

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title text not null check (char_length(title) between 1 and 160),
  excerpt text not null default '' check (char_length(excerpt) <= 300),
  body text not null default '' check (char_length(body) <= 50000),
  cover_url text,
  cover_alt text not null default '' check (char_length(cover_alt) <= 200),
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index articles_published_idx on public.articles (published_at desc) where published;

create trigger articles_updated_at before update on public.articles
  for each row execute function public.set_updated_at();

comment on table public.articles is 'Blog articles. Owners write; anyone reads published ones.';

alter table public.articles enable row level security;

create policy "anyone reads published articles" on public.articles
  for select to anon, authenticated using (published and published_at <= now());
create policy "owner reads articles" on public.articles
  for select to authenticated using ((select private.is_owner()));
create policy "owner inserts articles" on public.articles
  for insert to authenticated with check ((select private.is_owner()));
create policy "owner updates articles" on public.articles
  for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "owner deletes articles" on public.articles
  for delete to authenticated using ((select private.is_owner()));

revoke all on public.articles from anon;
grant select on public.articles to anon;
revoke truncate, references, trigger on public.articles from authenticated;
