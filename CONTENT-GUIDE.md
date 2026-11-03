# Updating Wedditors content

Edit `site-content.json` in the project root, then run this from `D:\Wedditors Website`:

```powershell
node tools/build-local.mjs .
```

The output is regenerated in `dist/`. Existing downloaded imagery stays in `dist/assets/`. Place new media there before using its path in the content file. Edits made directly to generated HTML are overwritten on the next build.

## Current content

The achievement is 2,300+ wedding films, as supplied by the owner. The markets are USA, UK, Canada, Europe, New Zealand and Australia. These are presented as markets rather than an invented country count.

Meemansak Bharti appears on the left, then Swapnil on the right. Both are labelled Co-founder and use equal portrait dimensions. Meemansak’s title is Director of Operations and Post Production.

The current three text testimonials come from the owner's November 2026 website blueprint: Joey Gaskell, Brandon and Jonatan. The previous Wix entries are retained in `source/recovered-reviews.json` as historical references.

## Add a client logo

Add an entry to `clients`. The original logos stay; extra entries append to the same moving row. An entry with the same image path updates its label.

```json
{"name":"Client studio name","image":"/assets/client-studio.png"}
```

## Add a vertical video testimonial

Add to `videoTestimonials`:

```json
{"name":"Client name","caption":"Client studio","file":"/assets/client-testimonial.mp4","poster":"/assets/client-poster.jpg"}
```

Portrait 9:16 video is the intended format. Videos use native controls and do not preload the entire file. You can instead supply a YouTube ID:

```json
{"caption":"Client studio","youtubeId":"YOUR_11_CHAR_ID"}
```

Until real media is added, the section honestly displays coming-soon panels, with no fake playback button.

## Add an Instagram reel or another vertical film

Add a public reel URL to `reels`:

```json
{"caption":"Film title","instagramUrl":"https://www.instagram.com/reel/YOUR_REEL_ID/"}
```

Alternatively use the same `file`, `poster`, or `youtubeId` fields as video testimonials. Instagram playback depends on the post allowing embeds; test each supplied URL before launch. No real reel URL has been supplied yet, so current live embeds cannot be verified.

## Update reviews or founders

`testimonials` contains `name` and `quote`. `founders` contains `name`, `role`, `imageAlt` and `bio`. The order in `founders` is the displayed left-to-right order. `imageAlt` maps to the archived asset names. To use a new portrait, add an `image` field such as `/assets/meemansak-portrait.jpg`; it takes priority over `imageAlt`.

## Preview and deployment

Start the local preview with `node server.mjs dist 4174`. The page remains a local design draft; private Wix data, automatic enquiry delivery and deployment are still separate production tasks.


## Self-hosted portfolio films
Add filmMedia to site-content.json, keyed by existing film ID from dist/films.json. Example: "filmMedia": {"7y0stmMmj7w":{"file":"/assets/videos/emily-daniel.mp4","poster":"/assets/poster.jpg"}}. Copy your licensed MP4 to that path in dist; rebuild. Configured films use the native player with no YouTube link. Other films retain existing YouTube playback until replaced. Browser-playable media URLs can still be discovered; this is not download protection. Testimonials remain an editable array; append entries freely. Instagram reels require individual public post/reel URLs in reels; a profile URL cannot supply a curated films-only feed.

Instagram feed requirement: show latest 5 posts, newest first, all post types, automatic refresh target 30 minutes. instagramFeed settings are recorded in site-content.json. Live fetching is pending an authorized Instagram account connection and server integration; this configuration alone does not activate a feed.


## Film collections and rotating testimonials
Edit filmCollections in site-content.json to change the five category names, descriptions and YouTube playlist IDs. Cards open the matching playlist in the on-page collection viewer. videoTestimonials remains editable; each entry needs name, file and poster. Testimonials rotate with page scroll and open in the custom play/pause lightbox. Run node tools/build-local.mjs before deploying generated dist files.


## Packages
Edit packages-content.json for the three partnerships, comparison rows, add-ons, pricing explanation and FAQs. tools/packages.mjs generates /packages/, adds the homepage overview and the Packages navigation link to every page. WhatsApp: +91 8700709969. Plan links pass the package name to the contact form and saved enquiry. The form now uses the Node/MySQL API; see ENQUIRY-SETUP.md for the Google Sheets sync and verification steps.


## SEO content
Page titles/descriptions and preferred domain are in seo-config.json. tools/seo.mjs applies metadata after the editorial generators. Keep copy aimed at wedding filmmakers/studios in India and worldwide. Follow SEO-SETUP.md before changing indexing or launching the custom domain.

## November blueprint content
Read CONTENT-UPDATE-NOTES.md. website-content.json now owns the core editorial copy; tools/website-content.mjs applies it after the existing layout/media/packages generators and before asset versioning. Update that source rather than generated HTML. The first-film CTA reuses the existing contact form and selects The First Cut; keep payment, revisions and turnaround consistent with packages-content.json and source/faqs.json.

## Before/after grading films
The supplied landscape pair is configured in website-content.json → beforeAfter.media.landscape. Optimized muted MP4s and posters live under dist/assets/grading/. tools/grade-comparison.mjs, .css and .js provide synchronized playback, a shared play/pause button and offscreen pause. The supplied versions have differing framing and use a paired presentation. Only paired comparison is supported; do not add a draggable slider without separate approval.

Both real pairs are now configured: beforeAfter.media.landscape and beforeAfter.media.vertical each have before, after, beforePoster and afterPoster paths. The owner's portrait exports are optimized under dist/assets/grading/vertical-*.mp4 and .jpg. Originals remain at E:\Wedditors Office\Before & After Grade\Before P.mp4 and After P.mp4. Both portrait web copies are 720×1280, approximately 40.46 seconds at the original 23.976 fps, with BT.709 tags and no audio.

The Landscape / Vertical control uses an animated pill, a brief fade/depth transition and a smooth container-height change. Switching keeps the timeline position and manual pause state, pauses hidden players and handles interrupted/rapid clicks. Mobile starts in vertical; desktop starts in landscape. Resizing does not override an explicit choice. Reduced-motion mode switches immediately and starts with explicit playback. Keep matching start points, duration and frame rate within each replacement pair; rebuild and test both orientations after media updates.

## Phase 1 UI and content maintenance — 3 November 2026
Package desktop and mobile comparisons share packages-content.json → comparison. Mobile uses three expandable specification cards. Keep the example annual volumes descriptive, not eligibility rules; First Cut starts with one wedding. Existing benefit and financial terms are unchanged.

The contact form has one partnership select populated from the three plan names. Valid package query strings preselect it; enquiries save that value and the existing weddings volume answer. See ENQUIRY-SETUP.md; do not put credentials in public files.

Shared cleanup styles live in tools/phase-one.css. tools/modern-media.mjs generates the reusable collection viewer on home and portfolio; Feature Films uses its existing playlist. tools/reel-gallery.mjs and .js support real vertical assets/YouTube/Instagram entries in site-content.json → reels; an empty list emits no gallery. Automatic Instagram feed fetching remains pending; the profile CTA is the active fallback.

Run npm run build, npm run check, npm test and npm run audit. PHASE-1-REPORT.md records responsive checks and integration limits.

## Playlist thumbnail grids — 3 November 2026
Collection cards now open a real thumbnail grid, not YouTube's automatically playing playlist iframe. source/playlist-catalog.json stores verified public video IDs/titles for the five supplied playlists (4/9/5/6/8 videos). Run node tools/refresh-playlists.mjs when those playlists change, then npm run build. Refresh validates each playlist's reported count and writes only after all five are complete; an upstream format change fails without replacing the existing catalog. No YouTube API key or runtime metadata request is required.

Selecting a grid item creates one manual-play iframe (autoplay=0); category changes, Back, close and Escape remove it. The viewer works on home and portfolio with responsive 3/2/1-column grids. Background scroll animation work pauses while a media dialog is open, and closing preserves the underlying scroll position. Browser verified all five counts, zero iframes on category open, one on selection, zero on Back/close, real YouTube play/pause, Escape and 390px layout. Existing backend tests and public audit passed.

## Approved demo-site typography — 4 November 2026
The owner approved publishing the preview pairing to the live demo website: Juana Alt Regular for H1/H2 and masthead, Newsreader for H3/subheadings/lead lines, and existing Manrope for body/UI. tools/typography.css is appended after other styles; tools/seo.mjs preloads Juana. The exact supplied Juana DEMO OTF and official Google Newsreader TTF are under dist/assets/fonts/ (Newsreader OFL included). Demo glyph substitutions are expected. This supersedes the earlier local-preview-only note; it does not assert commercial licensing. No body content, media players or enquiry integrations were changed.

## Lightweight glass masthead — 4 November 2026
The large WEDDITORS word has a muted translucent gradient, subtle edge reflection and four clipped pointer-following lights with delayed trails. tools/glass-masthead.css controls colours/finish; tools/brand-polish.js controls easing/fade. It uses existing CSS and JavaScript only: no new dependency, WebGL, canvas, model or media. Pointer/touch movement wakes the frame loop, which stops when settled or faded; reduced motion keeps a static glass finish, and hidden/offscreen states or video dialogs stop the effect. Main content, links and font selection remain independent.

The owner's GitHub upload/editorial-today.thin.ttf font edits were incorporated before publishing. tools/seo.mjs now derives its heading-font preload from the first font face in tools/typography.css, avoiding the deleted Juana font URL. Browser checked pointer/trail lag, mobile 320/390px overflow and fade-out; source/build/audit and backend/SEO regression checks apply. Backup: ignored backups/before-glass-masthead-2026-11-04/.

## Original typography restored — 4 November 2026
At the owner's request, typography now matches the 3 November 2026 setup (commit 1ed6eae, before the early-4-November font experiments): Italiana/WedditorsFashion headings, HelveticaSite body and Manrope/WedditorsNavigation UI. tools/typography.css retains only the original font face and variables, allowing the established component sizes, weights and exceptions to apply. Heading-font preload returns to italiana.ttf automatically. The glass masthead, playlists, responsive layout and enquiry integration remain. No Git history reset or media deletion was used. Backup: ignored backups/before-font-restore-2026-11-04/.

## Site-wide cursor ambience — 4 November 2026
The owner requested the soft cursor light/trail across the whole public website. tools/cursor-flow.js creates five pointer-transparent decorative patches only when a fine mouse pointer moves; tools/cursor-flow.css supplies mint/champagne radial shading and light/dark background blending. Motion stops after the short trail fades, on window blur, hidden tabs, resize, or a video dialog opening. Coarse/touch devices, reduced motion and forced-colour modes omit the effect. The real cursor and all link/form controls remain unchanged. No external library, canvas, WebGL, new asset or background network request is used. The shared build appends this enhancement to public pages only; the separate operations app is untouched. Browser verified distinct trailing positions, complete idle fade, light/dark surface selection, pointer-events:none, working portfolio links and suppression behind the film viewer.

## Liquid cursor revision — 4 November 2026
The owner rejected the five soft cursor patches as gimmicky. tools/cursor-flow.js/.css now render one connected, tapered SVG liquid ribbon with damped spring inertia, curvature-dependent thickness and thin restrained iridescent reflections. There are no individual circular glow elements. Its shape stretches, bends and collapses as pointer velocity changes; it dissolves on idle. Uses native SVG and plain JS only, with no external dependency, WebGL, canvas, fluid-simulation bundle or media. It is a light liquid-motion approximation, not physical refraction of the page behind it. Existing fine-pointer, reduced-motion, hidden-tab and video-dialog guards remain. Reference clip was viewed locally for the narrow continuous highlight/low-colour direction. Backup: ignored backups/before-liquid-cursor-2026-11-04/.
The final revision also clips a broader, softly iridescent liquid band precisely to the WEDDITORS glyphs, using a native inline SVG text mask aligned to the current font's DOM baseline. The previous independent masthead spotlights are retired; the static glass finish remains. All other areas retain a narrow understated liquid rim. This better follows the reference's letter-contained sheen without a whole-page refractive renderer.
