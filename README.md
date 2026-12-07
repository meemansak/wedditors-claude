# Wedditors local rebuild

This is an editable first design draft based on the public Wix website, collected on 24 October 2026. It is a rebuild, not an exported Wix project.

## Preview

From this folder, run:

```powershell
node server.mjs dist 4174
```

Open http://127.0.0.1:4174. The preview server binds only to your computer.

## Files

- `dist/`: editable HTML, CSS, JavaScript, downloaded assets and portfolio data.
- `source/`: original public content inventories, asset download manifest and preserved full-size copies of display images.
- `tools/`: collection and page-generation scripts, CSS and JS. To regenerate pages, run `node tools/build-local.mjs .` from this folder. Edit the templates and tools/style.css or tools/app.js before regenerating. Direct edits to `dist/` also work but will be overwritten by regeneration. Collection scripts are retained for reference and expect the originally collected inventories in their working directory.

## Included

- Home, portfolio, contact and 404 pages.
- Original green #132319 and cream #F4F1E8.
- Original Baskervville, IvyPresto Display Light Italic and Helvetica font files collected from the published site.
- Original logo, hero MP4, service photos, founder portraits and 12 client logos.
- All 35 public portfolio film titles and YouTube IDs: 4 teasers, 20 highlights, 5 short films, 6 documentary films.
- Original FAQs and form fields, responsive layouts, scroll reveal, sticky process section, mobile navigation, accessible film modal and reduced-motion support.

## Remaining before production

1. Review this redesigned draft and approve final text and layouts. Public source content is preserved in `source/`; the homepage copy has been condensed and restructured.
2. The contact form prepares an email with a copy fallback. It does not save enquiries to a server or recreate Wix automations. Configure and test a production form endpoint/email service before replacing the Wix site.
3. Existing Wix CMS collections, private files, historic submissions, contacts, analytics settings and automations have not been exported; they need dashboard access or user-supplied exports.
4. Homepage before/after and testimonial video players did not expose playable sources during collection and are not recreated. Provide original files or URLs to restore those components. The text testimonial and full portfolio are included.
5. YouTube films remain external embeds, with YouTube thumbnails. This is not an offline archive of the films. Some videos may restrict playback outside Wix; verify each before launch. The modal provides a direct YouTube fallback.
6. Confirm permission to self-host the existing fonts on the new hosting; published font file access does not establish a licence.
7. This preview intentionally uses `noindex,nofollow` and a robots block. Remove those only on production launch, add sitemap.xml and verify redirects, canonical URLs, metadata, analytics and mobile performance.
8. Original URLs `/`, `/portfolio`, and `/contact` have corresponding local pages. Hostinger may redirect folder routes to their trailing-slash versions; verify and configure redirects at launch. Use the appropriate server configuration for 404.html.
9. No hosting purchase, Wix cancellation, DNS change, domain transfer or deployment has been performed.

## Hostinger preparation

For static hosting, upload the contents of `dist/` into the web root (usually `public_html`), after completing the production checklist above. The Node preview server is not required for static hosting. Backend forms require a separate service or implementation compatible with your selected plan.

## Checks

See `source/verification.json` for automated route and local asset checks. Browser checks cover homepage media/fonts, portfolio filtering and modal open/close. Email sending and all external film playback are not verified.

## Experience update 26 October 2026
See EXPERIENCE.md for the document-inspired scroll scenes, format chooser, accessibility controls and browser checks. Original colours and fonts are retained. The previous source version is backed up in source/before-experience-2026-10-26/.


## Cinematic rebuild 27 October 2026
The homepage now uses an original Three.js film reel and a continuous five-scene opening, informed by a live Oryzo walkthrough. See EXPERIENCE.md for the current design, fallbacks and checks. Previous source is backed up in source/before-cinematic-2026-10-27/.


## Current owner corrections 27 October 2026
The analogue reel and showreel/chapter controls are removed. The header follows each surface, content is borderless, and scroll-driven cards and light scenes are added. Owner data and future media are editable in site-content.json; see CONTENT-GUIDE.md. The full previous website is backed up in backups/before-premium-corrections-2026-10-27/. EXPERIENCE.md describes the current version.


## Premium upgrade (wedditors-claude, December 2026)
This repository is a duplicate of `wedditors-hostinger-live` used for the premium upgrade; the live Hostinger site is not connected to it. The upgrade is one final build layer, so every earlier layer and the brand (green #132319, cream #F4F1E8, logo, fonts) is unchanged:

- `tools/premium.css`, `tools/premium.js`: timecode loader that "cuts" open (first visit per session), Lenis inertial scrolling on desktop, word-mask headline reveals, rolling + magnetic buttons, "Play"/"Explore" cursor label over films, header that hides while reading, static film grain, cross-page view transitions, mobile heading fix. All motion is off under `prefers-reduced-motion`.
- `tools/premium.mjs`: runs after SEO. Adds intrinsic image sizes (less layout shift), WOFF2 font preload, YouTube image preconnect, web manifest, touch icon and og:locale.
- Fonts: Italiana and Manrope now ship as WOFF2 (`tools/fonts/*.woff2`, TTF kept as fallback).
- `tools/vendor/lenis.min.js`: Lenis 1.3.30 (MIT, see `LENIS-LICENSE.txt`).

Design references: "Premium Website Build — Resource Guide (Montaj playbook)", adapted to a static multi-page site.
