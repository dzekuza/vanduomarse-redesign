**Latest (2026-12-18): the article body has a rich text editor (Tiptap, HTML sanitised; ADR-0200); uncommitted on `feat/article-rich-editor`. Image upload and YouTube insert not clicked through.**

**Earlier (2026-12-18): articles are linked from header, menu, footer and the home page (last section `#straipsniai`); uncommitted on `feat/articles-links`.**

**Earlier (2026-12-18): articles (blog) added: /admin/straipsniai and public /straipsniai (ADR-0199).**

- **Done:** table `articles` applied live; owner editor (texts, cover, publish switch, delete); public list and article pages with Article JSON-LD and sitemap; `tsc`, eslint, tests pass; public pages checked with a temporary row.
- **Next:** try the editor signed in; add a footer/menu link when the first article exists; commit and push.
- **Blockers:** none. Not checked: the admin screen signed in, cover upload, phone width.

**Earlier (2026-12-18): /rezervacija/pirtis-kalendorius test page.**

- **Done:** sauna photo cards, date field as a popover with the cabin calendar (`StayRangeCalendar` `single`), rounded Pirtys / Pirtininkai / Atsiliepimai cards and session card; `tsc`, eslint, 458 tests pass; browser-checked on desktop. Wake Pamokos-first tiles also done. All uncommitted.
- **Next:** decide whether the Tipas / sauna / people controls should become selects too; check phone width (popover vs bottom sheet); commit and push.
- **Blockers:** none. Not checked: phone width; whether the total's display font matches the cabin summary (cabin shows none until dates are picked).
