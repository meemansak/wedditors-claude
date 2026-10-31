# Wedditors SEO — pre-launch setup

Prepared 31 October 2026. Target: wedding filmmakers and studios in India and international markets. Primary service: white-label wedding film/video editing and post-production. This is a B2B editing website; copy must not imply that Wedditors books wedding photography or filming crews for couples.

## Current state

- Preferred production origin: https://www.wedditors.com. This domain was verified as still serving Wix during this audit.
- New site preview: https://darkorchid-mosquito-657657.hostingersite.com/.
- `seo-config.json` is the source of truth. `indexingEnabled` stays **false** until the production domain serves this new site and launch checks pass.
- Each real page has its own title, description, canonical URL, Open Graph/Twitter image metadata and JSON-LD. Canonical URLs use the preferred final domain; package-selection parameters do not create extra canonical pages.
- Sitemap includes only the four real public pages. It deliberately omits artificial last-modified dates, error pages and API routes.
- Generated robots.txt permits crawling so crawlers can read `noindex,follow`; it does not advertise the production sitemap. Runtime `X-Robots-Tag` also keeps the preview host and API out of indexing. **Live verification:** Hostinger overrides robots.txt on the temporary host with `User-agent: Googlebot` / `Disallow: /`. Keep that preview protection for now. At launch, verify the externally served production robots.txt, because the generated file alone does not prove what crawlers receive. A crawler blocked by robots.txt cannot read page noindex directives.
- The 404 page remains noindex with a genuine 404 response and no misleading canonical. Explicit index.html aliases redirect permanently to their directory URLs.
- Organization, WebSite, WebPage, Service and inner-page BreadcrumbList markup uses actual public business details. No ratings, fake reviews, prices, office addresses or invented video dates were added.
- The heading font preload now loads the actual Italiana font instead of the superseded heading font. Existing CSS aspect ratios, deferred scripts, lazy images and on-demand video players remain in place.

Google's reference for [noindex and crawl access](https://developers.google.com/search/docs/crawling-indexing/block-indexing), [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), and [Organization structured data](https://developers.google.com/search/docs/appearance/structured-data/organization).

## Page and content map

| Page | Search intent | Main content |
| --- | --- | --- |
| `/` | Wedding film editing services; white-label wedding video editing | Who the service is for, editing formats, workflow, real work, client proof and partnership enquiry |
| `/portfolio/` | Wedding film editing portfolio | Teasers, highlights, short films and documentary examples |
| `/packages/` | Wedding video editing packages and outsourcing partnerships | Project-based/seasonal/studio plans, deliverables, revisions and tailored quotes |
| `/contact/` | Contact a wedding film editing partner | Footage volume, editing platform, style and selected partnership |

Copy now explicitly addresses filmmakers and studios in India and worldwide. Homepage $49 and blanket 8–10 day claims were replaced with tailored quotes and agreed turnaround, consistent with the current packages approach. Existing owner-supplied 2,300+ films, markets, founder details and first-project revision copy remain. Confirm any future numeric or commercial claims before publishing them.

Do not add lists of country/city keywords, pretend offices or near-identical country pages. Keep the brand typography, colours and cinematic interactions. Search phrases belong naturally in headings and useful explanations; an SEO text block or repeated keyword list is unnecessary.

## Domain connection and launch checklist

1. Confirm registrar/DNS access and take a record snapshot. Preserve email MX, SPF, DKIM, DMARC and existing Google verification records. No DNS changes were made in this SEO task.
2. Keep `https://www.wedditors.com` as the single preferred origin, or deliberately update `siteOrigin` if the owner chooses the apex instead. Align DNS, HTTPS and the apex-to-www permanent redirect. Do not redirect the temporary Hostinger preview to Wix before migration.
3. Preserve existing Wix paths. Its current pages sitemap contains `/`, `/portfolio`, `/packages` and `/contact`. The new site serves the same paths with trailing slashes; test their permanent slash redirects. If any additional old indexed URLs are found in Search Console, create a specific old-to-equivalent-new 301 mapping; do not redirect every unknown URL to the homepage.
4. Update Hostinger **PUBLIC_ORIGIN** to the exact production HTTPS origin. Preserve all other real environment values. This is required for form origin validation; do not forget it when moving the domain. MySQL and the Google Sheets endpoint remain private server settings.
5. Confirm HTTPS/certificate validity, mobile/desktop rendering, film viewers, forms and successful MySQL + Sheet delivery on the production domain. Test the chosen partnership parameter. Do not send a fake customer enquiry; label test records clearly.
6. Add an accurate privacy notice for the enquiry form and its storage destinations before launch. Confirm actual business details and commercial promises. Analytics/tracking choices should match the owner's privacy requirements; no analytics account or tracker was installed by this task.
7. Only after the above, set `indexingEnabled: true` in `seo-config.json`, rebuild and deploy. Check rendered meta robots, response headers, canonicals and robots.txt on the **real** domain. The temporary host should still have a noindex response header. Confirm production robots.txt does not retain the temporary host’s Googlebot `Disallow: /` override; resolve any platform-level override before requesting indexing.
8. Verify the production Domain property in Google Search Console using the owner's account. Preserve/reuse existing verification if available. Submit `https://www.wedditors.com/sitemap.xml` after it serves the new site. Inspect the homepage and key pages with URL Inspection and request indexing as appropriate. No sitemap was submitted and no Google account permission was granted by this task.
9. Run PageSpeed Insights on real mobile pages. Record Core Web Vitals/lab results and fix observed bottlenecks; no unmeasured performance score is claimed here. Monitor Search Console indexing, query impressions, clicks and enquiry quality after launch. Search appearance and rankings are not immediate or guaranteed.

## Useful next content, after launch

Prioritize real case studies over thin new landing pages: a filmmaker's brief, footage constraints, editing decisions, formats delivered, licensed frames and the client's approved testimonial. Obtain permission before naming a client or publishing project details.

Potential useful guides: how to prepare wedding footage for an editing partner; teaser vs highlight vs feature film deliverables; how to communicate editing style and review notes; planning editing capacity during wedding season. Write from the actual Wedditors workflow and answer filmmakers' questions.

Only add dedicated service pages when each can provide meaningful examples, process details and distinct answers. The current click-to-open YouTube portfolio supports viewing and enquiries; dedicated video watch pages with visible embeds and verified video metadata would be a separate video-search enhancement. No VideoObject metadata with invented dates was added.

## Verification and editing

Edit metadata in `seo-config.json`; the final `tools/seo.mjs` build layer applies it after the existing page generators. Run `npm run build`, `npm run check`, and `npm test`. Tests cover the configured indexing state, production/preview robots rules, canonical sitemap URLs, valid JSON-LD and unique titles/H1s. Retest affected responsive layouts after changing visible headings.

The content/technical foundation is prepared. Domain migration, production indexing, Search Console verification/submission, analytics and ongoing content work are launch/operations steps, not completed SEO rankings.
