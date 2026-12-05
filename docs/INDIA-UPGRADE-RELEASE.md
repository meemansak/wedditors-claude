# Wedditors India, enquiry and attribution upgrade

## Release scope

The site uses Node.js and Express on Hostinger. The build generates static pages in `dist/`. MySQL stores enquiries through the existing API, and a signed Google Apps Script receiver mirrors them into the Enquiries sheet. GitHub's production branch triggers Hostinger deployment. This upgrade was prepared on `codex/india-seo-attribution-responsive-upgrade` from production-source commit `d06d57f`.

The live baseline returned 200 for the canonical homepage, robots.txt and sitemap.xml, 301 from the apex domain to www, and 404 for a nonexistent URL. The new route and integrations described below are local changes.

## Backstage Partner form

First name, email, WhatsApp number, Instagram handle, business country and city are required. The calling-code selector is part of the WhatsApp field. Last name, partnership and existing production questions remain editable and optional. Business base, filming destinations and self-reported discovery are independent. Referral or other details appear when relevant.

Business regions come from the English names in `i18n-iso-countries@7.14.0` (250 entries, including XK). Phone regions come from the geographic numbering metadata in `libphonenumber-js@1.13.18` (245 supported entries), including countries that share a prefix and supported territories. Tests compare both selectors with the complete installed datasets and verify the flag artwork for their union. `flag-icons@7.6.0` supplies the SVGs. The two datasets serve different purposes, so one selector does not limit the other.

The server normalizes valid national and international phone numbers to E.164 and stores the selected ISO region and calling code. A shared prefix does not automatically make a number valid for every associated region. Validating the number's format cannot confirm that the account is registered on WhatsApp. Instagram accepts supported profile URLs and handles and stores a normalized handle. It does not look up the account. The API keeps signed sessions, input bounds, same-origin checks, rate limits, idempotency, and retry behavior. Form data and credentials stay out of GA4.

## Lead attribution and campaigns

First touch is retained and a later attributable external or tagged visit updates the recent touch. Internal navigation and missing referrers preserve existing attribution. Tagged sources have `tagged` confidence, recognizable referrers have `referrer` confidence, and missing evidence is `direct / unattributed`. Self-reported discovery stays separate. The server revalidates every field and sets the conversion time on the original insert.

Browser storage retains first and recent acquisition for up to 90 days after a meaningful attributed visit when the visitor allows optional analytics. Declining, Global Privacy Control, or Do Not Track clears that storage. Without storage, attribution is limited to the current visit where evidence is available. The site records a hostname and sanitized pathname, never the referrer's query or fragment. Campaign data is informational and can be user-supplied.

Example tagged destinations on `https://www.wedditors.com`:

| Campaign | Destination and query |
| --- | --- |
| India Instagram profile | `/wedding-video-editing-india/?utm_source=instagram&utm_medium=organic_social&utm_campaign=india_studios&utm_content=bio` |
| International outreach | `/outsource-wedding-video-editing/?utm_source=studio_outreach&utm_medium=email&utm_campaign=international_studios` |
| Client referral | `/contact/?utm_source=client_referral&utm_medium=referral&utm_campaign=studio_partners` |
| LinkedIn | `/portfolio/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=studio_portfolio` |
| Paid Meta campaign | `/wedding-video-editing-india/?utm_source=facebook&utm_medium=paid_social&utm_campaign=india_studios&utm_id=india_01` |

Keep campaign tags free of names, email addresses, phone numbers, and other personal details.

## MySQL and Google Sheets

No schema migration is needed. The existing enquiry JSON stores the extended fields, with the existing row identifier, payload fingerprint and retry bookkeeping intact. Historical records and the first 21 sheet columns retain their original layout. The receiver appends named columns for WhatsApp, Instagram, business base, filming locations, discovery, first and recent acquisition, campaign dimensions, market, and conversion timestamps. Sheet IDs are deduplicated under the existing script lock. Values that look like spreadsheet formulas are escaped; phone values remain text.

Update the existing Apps Script web-app deployment from `tools/google-sheets/Code.gs` before accepting upgraded submissions. Keep the existing deployment, runtime secrets and spreadsheet private. The old receiver can acknowledge an upgraded record while writing only the legacy columns, so receiver order matters. Verify the header update and duplicate replay against a test sheet before production. The fake Sheet test verifies signature rejection, duplicate delivery, old rows, and new columns. Live credentials and a production write were outside this release check.

## GA4 setup

Set `GA4_MEASUREMENT_ID` in the build environment and rebuild when the GA4 web stream is ready. The optional analytics prompt controls tag loading. Confirm that the link/form features of Enhanced Measurement are off for this stream so built-in events do not duplicate custom events or include unfiltered URLs. In DebugView, test consent allow and decline, portfolio and India views, WhatsApp and Instagram clicks, enquiry CTA and package selection. Verify one `generate_lead` and one `contact_form_success` for one saved enquiry, including retries. Mark only `generate_lead` as the GA4 key event. No measurement ID or live GA4 traffic was used for the local build.

## SEO and competitor findings

| Route | Search intent |
| --- | --- |
| `/` | Global wedding video editing services for filmmakers and studios |
| `/outsource-wedding-video-editing/` | White-label outsourcing, process and handoff |
| `/wedding-video-editing-india/` | Indian studio outsourcing, multi-day editing and tailored INR quotes |
| `/portfolio/` | Evidence by format, plus the verified Traditional Films NRI collection |
| `/packages/` | Partnership comparison and quote considerations |
| `/contact/` | Enquiry and editing quote |

- The Timelapse Studio describes studio handoff and format-based offers. Wedditors can answer similar buying questions with its workflow and actual scope factors. [Studio page](https://thetimelapsestudio.com/for-studios)
- EditMyDay addresses volume and white-label production. The India page can differentiate through wedding-specific multi-event coverage and the connection to real films. [EditMyDay](https://editmyday.in/)
- PostFrame includes examples by format and emphasizes style matching. The relevant opportunity is to connect each visitor's final deliverable to an approved proof point. [PostFrame](https://postframe.io/)
- Eterna Edits provides format-based pricing and a clear trial proposition. Wedditors can make the one-film starting point visible while continuing to quote by scope. [Eterna Edits](https://eternaedits.com/outsource-wedding-video-editing/)

The [India keyword map](INDIA-KEYWORD-MAP.csv) supplements the [existing keyword research](SEO-KEYWORD-MASTER.csv). Search volumes and rankings for the new keyword map remain unverified. Hold city and format-specific pages until distinct footage, customer proof and search intent support them. Only published collection metadata was used to identify NRI work. Individual market labels require project confirmation. Avoid copying an international testimonial into a context that implies an Indian customer.

## Responsive and technical checks

The masthead previously used a width-driven font size within a pinned hero. Short desktop screens left too little vertical room for the copy and controls. The hero retains its brand and animation, with height-aware type sizing for short desktop viewports. The country controls use a search dialog with a native select fallback. Mobile stacks the phone selector and number at 430px and below.

Chromium preview checks measured no route-level horizontal overflow on the home, portfolio, packages and India pages at 320, 390, 768 and 1440 px. The contact page also passed checks at 375 and 1024 px. In the 390px form, searching `+91` found India and the business country could independently be set to United Kingdom. Real-device Safari, production Core Web Vitals and real network throttling remain unmeasured. Local builds do not demonstrate live page speed.

The attribution script is 2.5 KB uncompressed on public pages. The 223 KB uncompressed numbering bundle loads only on contact. The 1.74 MB uncompressed flags sprite loads when a picker opens. Confirm its transfer time with production compression before release.

The Hostinger and GitHub Pages builds, generated JavaScript syntax check, site audit (seven pages, zero findings), all 13 tests and npm production dependency audit (zero advisories) passed locally. The tagged India CTA opens contact with The First Cut selected. The browser confirmed analytics preferences can be saved and that the no-ID build makes no Google tag request.

## Release and rollback

1. Confirm the working branch, exact diff, Hostinger auto-deploy settings and earlier deployable commit. Keep staging previews behind their existing noindex policy.
2. In approved staging, run `npm ci`, `npm run build`, `npm run check`, `npm run audit` and `npm test`. Use the same Express entry file, Node version and private runtime configuration already used by Hostinger.
3. With separate release approval, update the existing Sheets receiver, confirm its staging checks, and then deploy the approved branch to production. If old cached form clients need a transition window, configure `ENQUIRY_ALLOW_LEGACY=true` temporarily and unset it after verifying the new form. Leaving it unset requires all new fields.
4. Smoke-test the two formats, package preselection, attribution privacy controls, approved film collections and production HTTPS. Verify one agreed test enquiry in MySQL, Sheets and GA4. Never put credentials in a URL or commit.
5. To roll back, redeploy the previous known-good app commit and remove the temporary legacy override if it was added. The extended receiver accepts legacy records. Leave added Sheet columns and enquiry JSON intact to preserve data written during the release.

## Search Console and follow-up

After release, inspect the canonical India URL as a live page, confirm indexing is allowed, submit the current sitemap, and request indexing for the new page. Check that the selected canonical matches the declared URL. Review the Indexing and Core Web Vitals reports, then segment Search Performance by country and page.

- **30 days** — Check indexing, consent and enquiry data quality, branded/nonbranded impressions, and the number of qualified studio leads. Tag spam and tests separately.
- **60 days** — Compare India and international leads by landing page and source. Build one case study with an approved studio partner and a permissioned film example.
- **90 days** — Compare enquiries and qualified opportunities with the baseline. Expand pages by actual search queries and the portfolio available. Seek relevant mentions through studio partnerships, industry publications and case studies.
