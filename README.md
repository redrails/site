# iht.sh

Personal site: home, writing (MDX blog with tags + RSS), a flying page, and a
food map (linked from the homepage, not the nav). Built with [Astro](https://astro.build) + `@astrojs/mdx` —
static HTML output with no client-side framework, deployed to GitHub Pages by
CI. Dark by default with a persisted light-mode toggle.

## How it works

```
content/
  home.md          → /            (bio-as-homepage)
  flying.md        → /flying/     (aviation page: prose + widgets)
  food.md          → /food/       (prose above the embedded food map)
  posts/*.md(x)    → /writing/<slug>/  + /writing/ index + /feed.xml
                     also served raw at /writing/<slug>.md
src/               → Astro layouts, pages, components (Callout for MDX)
lib/               → airport-coords.json (build-time route lookup),
                     remark-reading-time.mjs
public/            → shipped as-is: style.css, main.js, post.js, CNAME, …
site.config.json   → site URL, name, GitHub link, VATSIM CID
```

Pushing to `main` (or the daily 05:00 UTC cron) triggers
`.github/workflows/deploy.yml`, which builds and deploys — publishing a post
is committing a `.md`/`.mdx` file.

## Writing a post

Create `content/posts/my-post.md` (or `.mdx` to use components):

```markdown
---
title: My Post Title
date: 2026-07-22
tags: [llms, evals]
description: One sentence used for SEO and the RSS feed.
---

Body in markdown. Code blocks get syntax highlighting at build time.
```

In `.mdx` files you can import components:

```mdx
import Callout from "../../src/components/Callout.astro";

<Callout type="tip">Rendered to static HTML at build.</Callout>
```

Posts get: a runway reading-progress bar, an "On this page" sidebar (sticky
on wide screens, collapsible above the post on narrow ones, current section
highlighted), hover anchor links on headings, "X min read" in the meta line,
and a post menu (view/copy/download as Markdown, APA citation, open in
Claude/ChatGPT/Gemini).

## The flying page

- **Logbook line** — hours flown/controlled, sessions, recent types and
  airfields — derived entirely from VATSIM at build time via `api.vatsim.net`
  (no CORS, so it can't happen in the browser). Flight plans are deduplicated
  by `connection_id` — only the latest plan per connection counts as a flight.
- **Route map**: Leaflet (CDN, this page only) over OSM-based CARTO light/dark
  basemaps that follow the site theme. Dots are derived from the routes — every
  dot is a dep/arr airfield of a recent flight, so lines always terminate on a
  dot. Routes render as great-circle arcs.
- **Now-flying line** appears when the configured CID is online (client-side,
  VATSIM's CORS-open live feed).
- Offline local builds simply omit the VATSIM strip and routes.

## The food page

`/food/` embeds my Google MyMaps food map (all halal) directly, so it always
shows the current pins with Google's own viewer handling dense clusters. The
place count under the embed is fetched live from the map's public KML feed.
The map ID lives in `site.config.json` as `foodMapId`. Note: the embed is the
one page that loads Google's scripts.

The footer on every page shows a live METAR from the large airport nearest
the visitor (geolocated via `get.geojs.io` — note this sends the visitor's IP
to a third party; hover for a plain-English decode).

## Local development

```sh
npm install
npm run dev       # dev server with hot reload
npm run build     # static build → dist/
npm run serve     # preview the built site
```

## First-deploy checklist

1. Replace the `[bracketed placeholders]` in `content/home.md` and
   `content/flying.md`; delete the sample posts/projects.
2. The GitHub link in `site.config.json` points at `redrails`.
3. Push to a GitHub repo, then in **Settings → Pages** set *Source* to
   **GitHub Actions**.
4. Custom domain: in Settings → Pages set `iht.sh`, and at your DNS provider
   point the apex at GitHub Pages (A records `185.199.108.153`, `.109.`,
   `.110.`, `.111.153`). Enable *Enforce HTTPS* once the cert issues.
