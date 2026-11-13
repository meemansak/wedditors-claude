# SEO audit

## Verified 13 November 2026

Hostinger serves prebuilt HTML from the Node 22/24 Express project. The site generator is `tools/build-local.mjs`, content lives in JSON and generator modules, and Express serves `dist/`. There is no CMS dependency, React, Next.js or Wix runtime in the checked public marketing paths. `app.mjs` runs the contact API with MySQL persistence and a signed Google Sheets sync. The operations runtime is separate and the marketing host exposes a fictional demo at `/app-preview/`.

Four canonical pages returned HTTP 200 with indexable HTML and self-canonicals. Slashless portfolio/contact returned 301. Contact with a package and UTM returned 200 and canonicalized to the clean URL. Robots and XML sitemap returned 200, the demo sent noindex, and an unknown URL returned a noindex 404. The sitemap was submitted 10 November per the existing project screenshot. URL Inspection status has not been retrieved. No GA tag was observed in the tested page source.

## Supplied historical property baseline

Google Search Console property `https://www.wedditors.com/`, 9 May to 9 November 2026. US 460 impressions, 7 clicks, average position 11.6. UK 56, 5, 6.9. Canada 69, 5, 10.6. Australia 20, 3, 6.3. Home 126 clicks / 1,175 impressions, contact 6 / 275, portfolio 3 / 226. Queries: wedditors 86 / 154, wedditor 5 / 423, wedding film editing services 0 / 1. These are separate cuts; sums can differ and small samples can fluctuate. Commercial search visibility is the main observed gap. No query row means unknown in this dataset.

## Gaps and scope

Homepage title was studio-focused but its H1 did not name the buying category. Outsourcing, delivery review and style handoff were scattered across the homepage, FAQ and plans. Portfolio discovery relied on grids, dialogs and limited text context. The first-film route already worked through package prefill. Preview protections, forms, current visuals and public URLs are release constraints. Initial HTML contained a 588 kB hero JPEG and shared JS/CSS. The archived showreel is 77 MB and already requires an explicit action. Video crawlability is a separate goal because the current portfolio is a collection with on-demand players.

## Research limits

No competitor keyword CSV surfaced in the workspace. The 23 historical seeds supplied in the brief were included. Current Search Console, localized Google rank data, Keyword Planner, clickstream, backlink and CrUX exports were unavailable. Public result samples provide evidence of intent and competing pages, not measured demand or rank. No live form record was created during research.
