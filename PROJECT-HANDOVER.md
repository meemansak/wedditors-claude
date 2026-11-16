# Wedditors website — continue on another laptop

Mobile homepage update (16 November 2026) refined only the first-screen typography. WEDDITORS is larger, the service heading is smaller, copy uses 80% opacity, and the existing desktop lettering effect responds to passive touch on supported phones. Chrome checks covered 320px and 390px mobile layouts, vertical swipe, reduced motion, and the 1440px desktop effect.

Prepared: 29 October 2026. Owner: **Meemansak Bharti**.

This is the project handover, not a copy of the chat history. Read it with `CONTENT-GUIDE.md` and `ENQUIRY-SETUP.md`, then inspect the actual checkout before making changes. The repository's current state takes priority over this dated summary.

## 1. Start here

Give the new Codex chat this message:

> This is Meemansak Bharti's existing Wedditors website. Read PROJECT-HANDOVER.md, CONTENT-GUIDE.md and ENQUIRY-SETUP.md before editing. Inspect Git status and the current branch. If the working tree is clean, pull the latest main branch without overwriting local work. Continue this existing design and implementation; do not rebuild it from scratch. Explain what is already live and what remains pending, then follow my next request. Preserve the brand colors, thin luxury typography and completed interactions. Never publish private tokens. Make a backup before significant changes. Rebuild and verify affected pages before any requested GitHub push.

### Project identity

- Repository: https://github.com/meemansak/wedditors-hostinger-live
- Branch: `main`; remote: `origin`.
- Current Hostinger website: https://darkorchid-mosquito-657657.hostingersite.com/
- Legacy GitHub Pages preview (separate repo, no longer updated by default): https://meemansak.github.io/Wedditor-Website/
- Packages: https://darkorchid-mosquito-657657.hostingersite.com/packages/
- Existing production website: https://www.wedditors.com/ (Wix Studio).
- A copy is deployed on the temporary Hostinger domain. The Wix custom domain has **not** been migrated.
- Current authoritative checkout on the original PC: `D:\Wedditors Website`.
- The old app workspace `C:\Users\Mannu\Documents\ChatGPT\Wedditors Website` was used for staging. Do not treat it as the current deployed source on the original PC.
- On the new laptop, use the chosen clone location. Do not assume a D: drive exists.

Latest website implementation commit at handover: `15f21c8` — packages page, overview and specifications. Before that: `6826677` — rotating testimonials and film collection viewers. This document will be committed after those commits; use `git log` for the latest state.

## 2. Set up the second laptop once

Install Git, a supported Node.js version (the deployment workflow uses Node 22), and Codex. Sign in to Codex and authenticate GitHub for repository access/push. A Codex login alone does not authenticate Git pushes.

Clone the repository into a location you choose. Example PowerShell commands:

```powershell
# Run in the parent folder where you want the project.
git clone https://github.com/meemansak/wedditors-hostinger-live.git "Wedditors Website"
Set-Location -LiteralPath ".\Wedditors Website"
git status
git log -3 --oneline
node --version
```

Open that cloned folder as the project in Codex. The required website code, generated site, fonts and optimized public testimonial videos are tracked. The basic build uses Node's built-in modules; it does not require an npm dependency installation.

### Switching between laptops

Before leaving laptop A: review changes, commit them, then push. On laptop B: check `git status`, then pull before editing. Do the same when returning to A.

```powershell
# Start only after confirming there is no uncommitted work to preserve.
git status
git pull --ff-only origin main

# After edits, rebuild and verify first. Stage the intended files, then:
git commit -m "Describe the actual change"
git push origin main
```

If there are uncommitted changes, preserve them before pulling. If Git reports divergent history or conflicts, inspect and resolve them; never use a force push, hard reset or deletion to bypass the problem. Avoid editing the same files on both laptops simultaneously.

GitHub syncs committed code and assets. It does not carry this entire conversation, running preview servers, browser logins, local backups or ignored secrets. Account sign-in should not be treated as a guarantee that this local Codex chat appears on the other machine.

## 3. Build, preview and deploy

Run from the checkout root:

```powershell
node tools/build-local.mjs
node --check dist/app.js
node tools/build-pages.mjs .
node server.mjs dist 4174
```

The server stays running in that terminal. Open http://127.0.0.1:4174/ and http://127.0.0.1:4174/packages/. Stop the server with Ctrl+C when finished. If a preview server is already running on the port, reuse it rather than starting another one.

- `build-local.mjs` regenerates the website in `dist/`. Make lasting changes in the source/data/tool files, not only in generated HTML/CSS/JS.
- Commit the affected generated `dist/` files along with their sources. The GitHub workflow packages `dist/`; it does not run the local source generator.
- `build-pages.mjs` copies `dist/` into ignored `.pages/` and adds the `/Wedditor-Website` URL prefix. Its checks validate local links/assets on the generated routes.
- Hostinger auto-deploys pushes to `origin/main` from `meemansak/wedditors-hostinger-live`. Verify its deployment state and live URL after pushing. The retained GitHub Pages workflow is restricted to the legacy repository and skips in the Hostinger repository.
- Local routes use `/assets/...`. GitHub Pages uses `/Wedditor-Website/assets/...`; preserve the custom `data-video`/`data-poster` rewrites as well as normal `src`, `href` and `poster` rewrites.
- For eventual root-domain Hostinger hosting, the static site content is `dist/`. Do not upload `.pages/` unchanged to a root domain because its URLs contain the GitHub repository prefix. Validate the actual hosting path before uploading.

### Files to know

| File / folder | Purpose |
| --- | --- |
| `site-content.json` | Testimonials, founders, international markets, film collections, Instagram configuration and other editable data |
| `packages-content.json` | Three partnership plans, full comparison, add-ons, pricing explanation and FAQs |
| `CONTENT-GUIDE.md` | Content editing guidance |
| `ENQUIRY-SETUP.md` | Recommended hosted form setup; explicitly not active yet |
| `tools/build-local.mjs` | Main source-to-dist build and transformation order |
| `tools/refinements.mjs`, `tools/refinements.css`, `tools/refined-motion.js` | Main refined layouts and scroll behavior |
| `tools/brand-polish.css`, `tools/brand-polish.js` | Luxury typography, navigation/logo and pointer glow |
| `tools/flow-refinement.css` | Later visual refinements |
| `tools/modern-media.mjs`, `.css`, `.js` | Scroll-driven testimonial cards and on-page playlist viewers |
| `tools/packages.mjs`, `tools/packages.css` | Full packages page, homepage summary and shared navigation link |
| `tools/package-selection.js` | Shows the chosen partnership on the contact form |
| `tools/app.js` | Shared interactions and existing mailto contact form handler |
| `tools/build-pages.mjs` | GitHub Pages path preparation and route/asset validation |
| `source/`, `tools/fonts/`, `dist/assets/` | Archived source inventory, self-hosted fonts and public assets |
| `server.mjs` | Local static server, including MP4 range requests |

The build applies several refinement layers in sequence. Read the relevant final layer before editing an older template. Otherwise a later transformation may overwrite the change. Keep existing working sections intact while adding requested changes.

## 4. Design and communication preferences

- Existing brand colors: deep green `#132319`, warm cream `#F4F1E8`.
- Thin, elegant fashion/Vogue/wedding typography. Self-hosted Italiana is exposed as `WedditorsFashion`; navigation uses Manrope as `WedditorsNavigation`.
- Preserve those fonts/colors unless Meemansak requests a change. Avoid heavy/cartoonish type and illustrations.
- Premium, restrained cinematic movement: smooth scrolling, gentle glow, polished transitions, no sudden zoom resets or jump cuts. Avoid excessive particles/effects.
- Header should follow each section's surface: cream header/green text over light sections, green header/cream text over dark sections. Logos also change appropriately.
- Prefer readable copy and minimal labels. Avoid tiny code-like text, numbered section markers, decorative arrows and unnecessary borders.
- Use the actual logo in header/footer. Keep footer compact. Social icons green on a light surface.
- Preserve accessibility, keyboard controls and reduced-motion behavior internally; the old visible reduce/restore-motion toggle was intentionally removed.
- Meemansak prefers direct implementation, brief Hinglish updates and few clarification questions. Make backups before substantial changes. Do not discard existing work or publish secrets.

## 5. Completed website behavior

### Homepage and brand

The former cartoon-like reel hero was replaced with wedding imagery, thin editorial typography and pointer-following text glow. The selected films area says “Explore wedding films”; old numeric counts, numbered section labels and decorative arrows were removed. Existing scroll sections include backstage partnership, workflow cards, achievements and editing services.

Achievements supplied by the owner: **2,300+ films edited**; clients across **USA, UK, Canada, Europe, New Zealand, Australia**. Europe is retained as the owner's supplied region.

Founders have equal visual placement: **Meemansak Bharti first/left**, role **Director of Operations and Post Production**; **Swapnil second/right**, role **Business Development & Creative Strategy**. Do not revert to older name variants or unequal portrait placement.

Three editable text testimonials remain: Tony, Aakash and Michael. Client logos use a slow horizontal marquee. More testimonials, logos and media can be added through the existing data/configuration.

### Video testimonials

- Section: `/#video-testimonials`.
- Five vertical cards rotate in 3D as the user scrolls. Previous/next and keyboard controls provide another way to select a story.
- Click a card to open a custom portrait lightbox. The website remains visible behind a dark, slightly blurred backdrop.
- Native video controls/fullscreen are intentionally absent. A centered play/pause control appears on hover/focus; touch devices show the control. Close, Escape and backdrop interactions dismiss the viewer and stop playback.
- Public optimized videos/posters are under `dist/assets/testimonials/`; file paths are configured in `site-content.json`.
- Names: Joey; Justin · Lovelife; Mariah · Galaxy; Tina · LLC; Urray.
- Original vertical files on the first PC: `D:\Video Testimonials`. These originals are not automatically transferred to another laptop. The optimized versions needed to run the current website are in Git.

### Film collections

Under “One day. Your way of telling it.” there are **five** film categories, each opening the right playlist in an on-page viewer, rather than opening the same contact page. The viewer has category tabs and an external YouTube fallback.

| Category | YouTube playlist ID |
| --- | --- |
| Teaser | `PLTJYgOv-gLGxnwtKaJUSAVhdEFetGIQ0l` |
| Highlights | `PLTJYgOv-gLGyGXBqcTp2KVwifuH-9bVqJ` |
| Short Films | `PLTJYgOv-gLGzYg4VT92ZYntRnNjRx0Yym` |
| Feature Film | `PLTJYgOv-gLGzKwHuoKmDO-195R_iY17FO` |
| Traditional Films NRI | `PLTJYgOv-gLGwqnnWWfL8VfENibNW5Sh1J` |

The no-native-controls requirement applies to the testimonial clips. The film category viewer currently uses YouTube's embedded player. Do not claim its video URLs are hidden or download-protected.

### Packages

- Dedicated `/packages/` page and **Packages** link in the shared navigation.
- Homepage overview highlights three partnerships and links to the full packages/spec sheet.
- Original content source: https://www.wedditors.com/packages. Its main content was seven screenshot images; these were read and transcribed into editable text, not embedded as unreadable screenshots.
- Plans: **The First Cut**, **Season Partner**, **Studio Partnership**.
- Includes ten comparison features, six add-ons, pricing explanation and five package FAQs.
- No invented prices. Quotes depend on footage volume, event count and turnaround. The original source's internal drafting note about unpublished price points was not published as customer-facing copy.
- Responsive borderless comparison table scrolls horizontally on mobile.
- WhatsApp button: https://wa.me/918700709969 — **+91 8700709969**.
- Bottom CTA opens `/contact/`. Individual plan CTAs pass `?package=...`, display the partnership name in the contact form and include it in the prepared email.

## 6. Pending work — do not claim these are live

### A. Enquiry backend — updated 31 October 2026

The owner explicitly selected Hostinger MySQL plus a small custom backend and Google Sheets sync, superseding the previous hosted-form recommendation. The implementation uses app.mjs and backend/enquiries.mjs; contact-submit.js replaces mailto. See ENQUIRY-SETUP.md for the authoritative setup, private Sheet/project links, runtime secrets and verification requirements. Email alerts are not implemented. Deployment/sync must be verified before claiming live delivery.

### B. Instagram latest five posts

**Owner's preference:** always show the latest **five** posts from the business account `@wedditors`, newest first, with automatic refresh. This supersedes the earlier request for manually curated film-only embeds.

The current website does **not** have a verified working live feed. An account-connection/token/permissions investigation was in progress; configuration alone is not a working integration. There is no confirmed deployed server endpoint. GitHub Pages cannot execute a private token-based server integration.

The original PC may contain `D:\Wedditors Website\.private\instagram-token.txt`. It is intentionally ignored by Git. Never print it, commit it, put it into `dist/` or use a client-side environment variable to expose it. Recheck token validity and required permissions privately if this work resumes. Transfer secrets separately and securely only when needed; do not paste them into a public handover or repository.

### C. Hostinger / production domain

The temporary Hostinger website is deployed and auto-deploys from the primary repository. Custom-domain migration is a future task. Do not change Wix, DNS or hosting configuration just because the local clone exists. A future move needs the intended Hostinger account/hosting path and an explicit migration request. Keep the form and Instagram backend choices compatible with the selected hosting.

### D. Self-hosted portfolio videos

The owner may supply server-hosted videos later. `filmMedia` in `site-content.json` can map existing film IDs to local MP4/poster paths. Most portfolio/collection films still use YouTube. Browser-playable media cannot be promised as undiscoverable or download-proof. Do not claim all portfolio videos have already been migrated.

## 7. What is not in Git

Ignored folders include `.private/`, `backups/`, `workspace-support-*/`, `.pages/`, `node_modules/` and `.env` files. Review `.gitignore` before staging.

Original-PC reference locations (not required to run the current site):

- `D:\Wedditors Website\backups\before-rotating-testimonials-2026-10-29`
- `D:\Wedditors Website\backups\before-packages-2026-10-29`
- `D:\Wedditors Website\workspace-support-2026-10-29` — archived tooling, source screenshots, visual proofs.
- `D:\Video Testimonials` — original uploaded media.
- `C:\Users\Mannu\Downloads\Oryzo Experience Research.docx` — earlier experience reference.
- Design inspiration supplied by owner: https://oryzo.ai/ — inspiration for movement/experience, not permission to replace Wedditors branding.

If one of these becomes necessary, ask for that specific file or safely transfer it from the original PC. Do not assume local paths exist on another machine.

## 8. Verification and next-session checklist

Already checked for the latest implementation: desktop/mobile packages layout, package navigation and CTA context, expandable FAQs, horizontal spec comparison, all five playlist mappings, testimonial card rotation, custom video playback/pause and blurred backdrop. The associated GitHub Pages deployment completed successfully. Future edits still need their own relevant verification.

For each meaningful website update:

1. Read current Git state and the relevant source layer.
2. Preserve existing work; back up affected files under ignored `backups/`.
3. Make source/config changes, rebuild `dist/`, check JavaScript syntax and Pages asset validation.
4. Test the affected desktop/mobile behavior, links and video/form interactions. Do not send real enquiries or change external integrations unintentionally during testing.
5. Review the diff and ensure no secrets/private files are staged.
6. When publication is requested/authorized, commit and push the intended source plus generated files; wait for deployment success and inspect the live result.
7. Update this handover when a pending integration is actually connected or the project architecture changes.

The next chat should resume from the owner's next request, rather than automatically rebuilding completed work or treating all future integrations as already authorized to connect.

## Hostinger import preparation — 30 October 2026
Root package.json and package-lock.json now provide npm build/import metadata. Use npm ci then npm run build; output is dist. Node 22 and 24 are supported; Node 22 remains the documented Hostinger/GitHub setting. npm run preview serves the local dist site on 4174. npm run build:pages is for GitHub's prefixed URLs, not Hostinger. See HOSTINGER.md for full settings. Repository preparation does not mean Hostinger deployment or DNS migration has occurred.



## Active development repository — 30 October 2026

The owner requested using the Hostinger-connected repository for all further development. Local origin and main upstream now point to https://github.com/meemansak/wedditors-hostinger-live (branch main). Hostinger auto-deploy is enabled for this exact branch. Its settings are Node 24, npm run build, output dist, no entry file and no environment variables. The live URL is https://darkorchid-mosquito-657657.hostingersite.com/.

Both previous Git histories were merged without force-pushing or replacing website code. The old repository is retained as legacy-origin (https://github.com/meemansak/Wedditor-Website); do not push there by default. A backup branch codex/before-hostinger-link-2026-10-30 and ignored backups/before-hostinger-repo-link-2026-10-30 preserve the prior local state. The old GitHub Pages URL is a separate legacy preview and will not receive updates from the new origin automatically.

On another laptop, clone the new origin URL above. To switch an existing clone, first preserve its changes and inspect both histories rather than overwriting them. Build and test as usual, then git push origin main; this is the one push that updates the GitHub source and triggers Hostinger deployment.

## Backend runtime update — 31 October 2026

Current deployment settings supersede historical static settings above: Express, Node 24, root ., output ., entry app.mjs, npm run build. npm ci is now required (Express and mysql2). npm test validates API protection and sync failures; npm run check validates generated browser code. The 4174 server remains a static design preview and cannot save forms. Production serves only dist/ through Express and uses private MySQL runtime variables. See HOSTINGER.md and ENQUIRY-SETUP.md.

## Verified live — 31 October 2026

The Hostinger form was tested through the browser: a successful submission was committed to MySQL and automatically appeared in the private Enquiries sheet. The earlier saved test also arrived through the retry worker after the receiver was fixed. Apps Script deployment Version 3 explicitly uses UTF-8 for HMAC payloads, including Hindi, em dashes and arrows. Five backend/receiver tests pass, covering validation, sessions, storage failures, retry acknowledgement, Unicode signatures, tampering, duplicate delivery and formula escaping. Clearly labelled TEST rows remain as verification records, not customer leads.

The app entry starts unconditionally because Hostinger imports it; the testable Express app is in backend/http.mjs. Public app.js/style.css URLs are content-versioned so cached mailto handlers cannot survive deployment. Source/configuration paths are blocked (404; Hostinger blocks /.env with 403). The Google Sheet remains private to the owner's account. Email notifications remain pending.

## Mobile motion — 31 October 2026

The owner requested functioning mobile animations and Hostinger publication. Animation JS no longer gates hero/services and selected-film scrolling to desktop widths. tools/mobile-motion.css supplies phone/tablet and short landscape sticky layouts; tools/mobile-motion.js adds scroll reveals for film collection cards on touch layouts. The testimonial orbit now fits short phones and supports horizontal pointer swipes alongside native vertical scrolling and existing buttons/keyboard navigation. Service image travel is smaller on phones to avoid overlapping its copy. Fonts, colours, contact API and private settings are unchanged.

Verified in browser viewports 320×568, 360×640, 390×844, 844×390 and desktop 1280×900: scene changes, services, card rotation, next button, testimonial play/pause/close, no horizontal page overflow and no JS errors. The test browser reports Reduce Motion enabled; normal-motion media were temporarily emulated in local generated files for visual QA, then regenerated from unchanged accessibility-aware sources before publishing. OS reduced-motion preferences continue to use a readable static fallback. A physical iOS/Android device test remains useful for device-specific performance.

Backups: ignored backups/before-mobile-motion-2026-10-31. Changes must include source plus rebuilt dist and versioned public asset URLs.

## Operations app and temporary preview — 31 October 2026

operations/ adds a separate Node/Express/MySQL workspace with server-enforced admin, manager, QC, editor and client project scopes, reviews, private/internal conversations, payment records and an initial reviewed-import/reporting Sheets connector. It has not been configured as a separate Hostinger runtime or connected to real operational data. See operations/README.md for setup and remaining limitations.

At the owner's request, the public site's build additionally creates dist/app-preview/ as a temporary interactive demonstration. It uses fictional projects in browser-local storage, clearly labels sample data, disables credential management, exposes a role selector, and calls no server API or Sheet. The public website's existing build runs first; existing API, secrets, database, domain and navigation remain intact. GitHub main still triggers the existing Hostinger auto-deployment. The preview must never be described as real account authentication or private project isolation: it is a product review surface only.


## SEO pre-launch — 31 October 2026
The owner requested prerequisites before domain connection and SEO-friendly content for Indian and international studios. seo-config.json and tools/seo.mjs now generate page-specific metadata, canonical sitemap, social metadata and truthful organization/service structured data. Preview indexing stays disabled. Read SEO-SETUP.md for the domain, PUBLIC_ORIGIN, redirects, Search Console and launch sequence. No DNS or production indexing switch is authorized by this pre-launch request. SEO is applied after all content generators; edit the correct final layer.

## Blueprint content — 2 November 2026
The owner supplied a six-page content blueprint and requested preserving the existing design. See CONTENT-UPDATE-NOTES.md for the section mapping, corrected 400+ filmmakers / 9-in-10 return proof, first-film offer and empty before/after banner. website-content.json and tools/website-content.mjs now control the final visible copy; SEO only applies metadata. The existing contact endpoint and MySQL/Sheets flow remain unchanged. Backup and PDF reference are ignored locally.

## Grading comparison — 2 November 2026
The owner supplied Before L.mp4 and After L.mp4. The before/after placeholder is replaced by optimized landscape videos with synchronized playback, shared play/pause and offscreen pause. Existing fonts, colour and other video viewers remain. See CONTENT-GUIDE.md and CONTENT-UPDATE-NOTES.md for asset paths, paired vs aligned-wipe views and the pending real vertical pair; orientation controls appear only when both pairs are supplied. Backup: ignored backups/before-grading-media-2026-11-02.

## Vertical grading comparison — 3 November 2026
Both actual portrait exports are configured alongside landscape. The switch uses an animated pill and coordinated fade/depth/height transition, preserving playback time and manual pause. Phones start vertical; subsequent format choices survive resizing. Hidden media pause, rapid clicks are interruptible, and reduced-motion settings skip the transition. See CONTENT-GUIDE.md for paths and replacement guidance. Originals on E: are unchanged; backup is ignored backups/before-vertical-grading-2026-11-03.

## Phase 1 UI, form and responsive cleanup — 3 November 2026
Read PHASE-1-REPORT.md for scope, changed components, verification and remaining integration limits. Packages have a shared-data mobile accordion while the desktop table remains; positioning uses one-film First Cut and descriptive annual volumes. Hero has contact/portfolio CTAs. Form has one editable preselected partnership field and protected loading/error/retry states; MySQL/Sheets integration is unchanged. Shared collection viewer works on home and portfolio, including the real Feature Films playlist. Testimonials use arrows without a duplicate current-name label. The grading component is paired-only, retains real landscape/portrait footage and pauses behind video dialogs. Empty future reels stay hidden; Instagram has a working profile fallback but no automatic feed connection. tools/phase-one.css owns the scoped typography/responsive cleanup; npm run audit checks public build integrity. Source plus rebuilt dist must be deployed together. No new font/media files, prices, payment requirements or credentials were added.
