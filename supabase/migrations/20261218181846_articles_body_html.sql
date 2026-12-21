-- Article bodies are now sanitised HTML from the rich text editor (ADR-0200); allow more room than plain text needed.
-- Legacy rows may still hold plain text (a blank line = new paragraph); the page renders both.

alter table public.articles drop constraint articles_body_check;
alter table public.articles add constraint articles_body_check check (char_length(body) <= 200000);
comment on column public.articles.body is 'Sanitised HTML from the editor (legacy rows may be plain text, a blank line = new paragraph).';
