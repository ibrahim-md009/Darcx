# DARCX website — context for an AI assistant

Repo `Darcx`, Vercel project `darcx` (darcx.vercel.app). Read together with `DARCX-CONTEXT.md` (content contract, Firestore model, shared rules, owner preferences). Last updated 2026-12-23.

Stack: React 18, Vite 5, react-router-dom 6, Firebase 12 (only `firebase/firestore/lite`, loaded lazily), `@vercel/analytics`. No UI library; one hand-written stylesheet. Arabic (default, RTL) + English (LTR).

## Structure
```
src/
  main.jsx          entry
  App.jsx           routes, per-page SEO (title/description/og), scroll + reveal-on-scroll
  context.jsx       AppProvider/useApp: lang, theme, data, t(), localize(), syncing  (React Context, kept on purpose)
  data.js           ALL default content, AR + EN (single source of truth for defaults)
  knowledge.js      Dalil's extra static answers: e([keys], ar, en, {go, wa, sound})
  channels.jsx      contact channels (icons, links); empty values are hidden
  lib/
    content.js      merge(remote), initialData (localStorage "dx-content"), fetchUpdate() (Firestore sync)
    firebaseConfig.js
    asset.js        asset(src): full http(s) stays, relative becomes "/path"; always render images through it
    guide.js        makeGuide: Dalil's answers built from live packages/projects/extras (prices come from data)
    likes.js (localStorage "dx-likes"), sfx.js (Web Audio sounds, mutable), flyer.js, glow.js, packagesCinema.js
  components/       Header, Footer, FooterWord, BottomNav, Buddy (Dalil chat panel), Dalil, HeroColumns, HeroGrid, HeroDalil,
                    Carousel (+lightbox), ProjectShowcase, ServiceStack, CurveStrip, SelectSheet, LikeButton, Alien, Critter, ui.jsx
  pages/            Home, Services (= the packages page), Projects, Project (/projects/:slug), About, Contact
  styles/styles.css everything; CSS variables on top (colours, radius); dark/light via data-theme
public/img/...      original project screenshots (paths like "img/keo/keo-main.webp"); public/assets
vercel.json         SPA rewrite to /index.html (excluding /assets/), old .html URLs redirect
```
Routes: `/`, `/services`, `/projects`, `/projects/:slug`, `/about`, `/contact`; anything else = 404 page. `App.jsx` decodes slugs safely.

## Content flow (details in DARCX-CONTEXT.md §2)
1. `context.jsx` starts with `initialData` (cached published copy or `data.js`).
2. `fetchUpdate()` reads `site/meta` (tiny); downloads `site/content` only if the version differs; merges; caches. Any failure is swallowed (`content sync failed` in console).
3. A visitor sees new content on the next page load after publishing (no live push, by design).
4. `syncing` stays true until the first check ends; `pages/Project.jsx` waits on it so a project that exists only in Firestore doesn't flash "not found".
5. `merge()` normalises arrays (`text()`, `lines()`), drops entries without `slug`/`id`, and shallow-merges `contact/buddy/seo/buddy.tips/i18n.ar/i18n.en`.

## i18n and bilingual values
- UI strings: `t("key")`, keys in `data.i18n.ar` **and** `data.i18n.en` (values: string, list, or list of `[title, text]`).
- Content values `{ar,en}`: render with `localize(value)`.
- `html.lang/dir` follow the language; theme in `localStorage["dx-theme"]`.

## Subscription package (id `menu`, the QR menu)
`billing:{monthly:5, yearly:50}` (`price` stays = monthly). `Services.jsx` `Price` shows a monthly/yearly radiogroup, a `−17%` badge and a "save $10" line (always rendered, hidden with `.off` when monthly so card height stays stable). Card styles: `.pk-card.is-sub`, `.pk-tag`, `.pk-plan`, `.pk-bill`, `.pk-save`. WhatsApp text uses `{plan}`. `guide.js` prints "5$ monthly or 50$ yearly". i18n keys: `pk_sub, pk_monthly, pk_yearly, pk_per_month, pk_per_year, pk_save`.
**Layout trap:** on wide screens `.pk-card` uses `@supports(subgrid)` with fixed rows (`.pk-price`, `.pk-offer`, `.pk-list`, `.pk-disc`, `.btn`); the plan switch + price + save line are wrapped in `.pk-bill` (grid-row 2). New card children need their own `grid-row`.

## Dalil (the assistant)
Answers = `buddy.faq` (data, editable in the dashboard) + generated answers from live data (`guide.js`) + `knowledge.js` (static, code only). Never hardcode prices in answers.

## Recipes
- **New package field:** `data.js` → `Services.jsx` card → `guide.js` if it affects answers → also the dashboard (see its README-AI) + `upgrade()` if existing packages need it.
- **New UI text:** key in both languages, `t("key")`.
- **New page:** page file, route in `App.jsx`, `pageId()` + `seo` entry, nav item (`Header`/`BottomNav`), i18n keys, dashboard SEO page list.
- **Add a project (code defaults):** entry in `data.js` `projects` (+ `showcase` if on Home), images in `public/img/<slug>/`. Remember published content overrides it.

## After changing the website
- Copy changed components/styles/lib into `Darcx-Dashboard/src/site/` (see the exceptions list in `DARCX-CONTEXT.md` §3) and keep `data.js` identical in the dashboard (`src/data/seed.js`, `src/site/data.js`).
- Check at 390px and 1280px, both languages, both themes.

## Traps specific to the site
- Splash overlay `.sp-out` blocks clicks in tests (`sessionStorage["dx-splash"]="1"`).
- Published Firestore content overrides `data.js` arrays (see context file).
- The site's own `README.md` (English) documents run commands and the "where to edit" table; this file is the AI-oriented complement.
