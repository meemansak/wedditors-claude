# SEO implementation

## Verified

- Live baseline on 13 November 2026. Four public pages return HTTP 200 with self-canonicals and indexable HTML. The old portfolio and contact paths redirect to trailing-slash versions. The sitemap and robots file return 200. Preview and 404 responses carry noindex.
- The site is prebuilt HTML, CSS and browser JavaScript on Hostinger Node/Express. The contact form uses the existing same-origin signed API, MySQL and Google Sheets sync. The public app preview is sample-only and the operations runtime is separate.
- Local build, JavaScript syntax check, prefixed preview build and six-page HTML/link/SEO audit passed. Nine backend, receiver and SEO tests passed. Chrome checked 320×640, 390×844, 844×390 and 1440×900. It verified hero image selection, layout, mobile navigation, all 35 portfolio cards, Highlights filter, dialog opening and closing, package prefill, form save to a mock store, and CTA and saved-enquiry events. With JavaScript disabled, the checklist rendered and its link reached the right film card. The video dialog test checked player creation and dismissal. Google PageSpeed Insights returned HTTP 429. Field CWV and production form delivery for this release remain unmeasured.

## Implemented locally

- Homepage now leads with wedding video editing for filmmakers, the cinematic brand line, white-label positioning and the original first-film and portfolio journeys.
- New `/outsource-wedding-video-editing/` page explains when to outsource, how to brief an editor, footage prep, review, approval and seasonal capacity. It links to the actual Emily and Daniel teaser and Chris & Jade highlight in the portfolio. It uses the site's existing typography and shell.
- Portfolio now sets expectations for format comparison, with an editorial handoff link, direct card anchors, lazy image decoding and a first-film CTA. Existing player and category controls remain in use. Packages links to proof and workflow. Contact explains what to send and preserves package prefill and the backend contract.
- All five public pages have unique metadata and matching social titles/descriptions. The page configuration drives the XML sitemap, audit and canonical redirects. Inner pages connect WebPage and BreadcrumbList, while the outsourcing page references the shared Service. The new page includes a visible breadcrumb. Sitemap, preview policy and 404 handling are verified. The production site uses one English URL per intent.
- The homepage uses four WebP candidates and a matching responsive preload, retaining the original JPEG fallback. In Chrome at 1× density, phone views selected an 89,672-byte variant instead of a 587,556-byte original (85% smaller for this asset). The short-landscape CSS was adjusted to fit the title and CTA below the navigation. Portfolio players still load on demand.
- Approved analytics containers can consume `wedditors_cta_click` and `wedditors_enquiry_saved`. Payloads contain fixed CTA placement or only an event name. Lead events fire after the backend confirms the save. No analytics container or consent configuration was installed.

## Exact SEO scope

| Area | Files |
|---|---|
| Content and metadata | `website-content.json`, `site-content.json`, `seo-config.json` |
| Build and rendering | `tools/build-local.mjs`, `tools/build-pages.mjs`, `tools/website-content.mjs`, `tools/outsourcing-page.mjs`, `tools/seo.mjs`, `tools/seo-growth.css` |
| Analytics and enquiry event | `tools/seo-events.js`, `tools/contact-submit.js` |
| Routing and tests | `backend/http.mjs`, `backend/seo.test.mjs`, `tools/audit-site.mjs` |
| Generated marketing files | `dist/index.html`, `dist/portfolio/index.html`, `dist/packages/index.html`, `dist/contact/index.html`, `dist/outsource-wedding-video-editing/index.html`, `dist/404.html`, `dist/style.css`, `dist/app.js`, `dist/sitemap.xml` |
| Generated image assets | `dist/assets/hero-topimage-768.webp`, `dist/assets/hero-topimage-1280.webp`, `dist/assets/hero-topimage-1920.webp`, `dist/assets/hero-topimage-2240.webp` |
| Research and release documentation | The ten SEO deliverables in `docs/` |

The rebuild retains the earlier local canonical-host indexing restoration in `dist/robots.txt` and the generated demo from the existing root build. Changes that were present at the beginning of the task are outside this release scope. Local branch `codex/global-seo` and ignored `backups/global-seo-2026-11-13/` provide a rollback checkpoint.

## Proposed

Run the [post-launch checklist](SEO-POST-LAUNCH-CHECKLIST.md) after release approval. Have production review the [content briefs](SEO-CONTENT-ROADMAP.md) and verified film material before publishing case studies, watch pages or broader guides. Prioritize the US, UK, Canada and Australia for measurement, followed by New Zealand and UAE research. Keep generic video outsourcing and regional landing pages out of this release.

## Blocked or pending manual configuration

- Current Google indexing, search positions, country-level monthly volume, CPC and backlinks require owner-authorized Search Console, Keyword Planner and/or a ranking platform. No competitor CSV was present. See the country matrix and keyword data for the distinction between historical inputs and public search observations.
- VideoObject and a video sitemap depend on a verified watch page and video dates, thumbnails and rights. The current portfolio is a collection. [Google video guidance](https://developers.google.com/search/docs/appearance/video)
- Configure consent and map analytics events in the owner’s container if requested. Test real form storage and sync on the approved release. Mobile field metrics are pending sufficient data.
- Hostinger publication requires production approval. Follow [Hostinger deployment](HOSTINGER-DEPLOYMENT.md) from a clean checkout based on current upstream and use the scoped review.
