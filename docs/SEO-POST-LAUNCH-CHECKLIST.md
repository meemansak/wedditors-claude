# Post-launch SEO checks

## Release day

- Check production HTTPS and apex redirect, the five HTTP 200 canonical pages, slashless and index.html redirects with a package and UTM, real 404, and noindex on preview and API. Verify that `robots.txt` advertises the sitemap and that sitemap contains exactly the five canonical URLs.
- Use Search Console URL Inspection on the new outsourcing page and refreshed homepage, portfolio, packages and contact. Record Google-selected canonical, index status and crawl date. Check the submitted sitemap for successful processing and discovered URLs. Request inspection or indexing where appropriate.
- Walk from homepage and portfolio to the First Cut enquiry on mobile and desktop. If approved, submit one clearly labelled test using the actual production form and verify one MySQL record and the Sheet copy. Distinguish test rows from leads.
- Run mobile lab checks for home, portfolio, outsourcing and contact with the same settings before and after release. Record transfer size, LCP element, CLS and long tasks. Use Search Console or CrUX field reports for LCP, INP and CLS once data is available.
- If the owner configures analytics, attach the existing consent-managed container and map `wedditors_enquiry_saved` to GA4 `generate_lead`. Track `wedditors_cta_click` with its fixed placement values. Use Preview/DebugView and test consent states. Verify a successful saved form produces one lead event and that validation or server failure produces none. Form values and enquiry identifiers are excluded from event payloads. [GA4 recommended events](https://support.google.com/analytics/answer/9267735)

## Measurement framework

| KPI | Source and definition | Compare |
|---|---|---|
| International non-branded impressions and clicks | Search Console Web search, exclude India for the international rollup and exclude Wedditors spelling variants and competitor-brand queries in a separate defined filter. Keep brand and ambiguous terms separately. | Last 28 days vs previous 28 and year-over-year where available, split US/UK/CA/AU then other markets |
| Top 3 and Top 10 coverage | Fixed non-branded query list by country and device. Report measured position bands separately from Search Console average position. Mark low-volume or missing rows unknown. | Same list, same locale and device. Include observed query coverage. |
| Commercial service-page traffic | Search Console clicks and consented analytics organic landing sessions by clean canonical path. | Homepage, outsourcing, portfolio and packages independently |
| Organic enquiries | Confirmed saved enquiry events from organic sessions, with test records excluded. Use backend totals for cross-checks. | By landing page and market where data is sufficient |
| Qualified organic leads | Sales marks whether a lead is a studio/filmmaker with a viable editing brief and timeline. Use only approved attribution. | Qualified / confirmed attributable enquiries |
| Organic lead-to-client conversion | Won first projects / qualified organic leads for the same enquiry cohort, allowing time to close. | Monthly cohort, report unattributed separately |
| Core Web Vitals | Mobile and desktop p75 field LCP, INP and CLS. Mark insufficient field data explicitly. | Good benchmarks LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 |
| Indexed commercial landing pages | URL Inspection and Pages report for canonical URLs. | Count, status, selected canonical and exclusions |

Search Console query filtering excludes anonymized data. Keep totals and filtered views separate. [Search Console data filtering](https://developers.google.com/search/blog/2022/10/performance-data-deep-dive) · [Core Web Vitals report](https://support.google.com/webmasters/answer/9205520)

## Checkpoints after the approved production release

- **Day 30** Establish a fresh 28-day baseline. Export country, query, page and device. Check crawl and index coverage. Review the first CTA and lead data and confirm that form records and analytics definitions reconcile.
- **Day 60** Review non-branded queries in positions 4–20 with enough impressions. Investigate pages with high impressions and low CTR by country and device. Compare landing pages and qualified leads, then consider one targeted title or content change.
- **Day 90** Compare equal periods and available year-over-year seasonality. Review lead-to-client cohorts, mobile field data, keyword coverage and the next article. Prioritize a localized page only if there is recurring demand and approved local proof. Record all decisions and mark unavailable or low-sample data clearly.
