# Wedditors premium corrections

Updated 27 October 2026 from the owner’s detailed corrections. The complete previous version is backed up at `backups/before-premium-corrections-2026-10-27/`, including dist, tools, source, the server and project notes.

## Presentation

The analogue 3D reel is removed from the live presentation. The opening now uses authentic photography from the existing website, cinematic zoom and cross-fades, with the existing fonts and green/cream brand colours. No WebGL scene or Three.js runtime loads in the page.

The showreel button, chapter numbers, numbered section prefixes and visible Reduce/Restore motion control are removed. Operating-system reduced-motion support remains.

The fixed header matches the section beneath its bottom edge. It is transparent over the photographic opening, cream with green text over light sections, and green with cream text over dark sections. Services use a scroll-driven light switch; the header follows the resulting background. The footer matches the closing section and uses real Instagram, LinkedIn and Facebook SVG icons.

Decorative borders and table-style dividers have been removed. Buttons are rounded pills; content cards use soft corners and lighting.

## Scroll experiences

- Partnership: photograph movement and word-by-word emphasis.
- Workflow: four equal cards rise, tilt and stack as the page scrolls.
- Achievements: 2,300+ edited films and the owner-supplied international markets replace the old portfolio/service/step counts.
- Services: the original hover-thumbnail list is replaced with eight scroll scenes. Each service name receives a light sweep, followed by imagery and supporting copy.
- Trust: scroll-revealed cards on a dark surface.
- Formats: all four options are visible together without tabs or selection clicks, with subtle pointer/focus lighting.
- Reviews: three real excerpts restored from the Wix page.
- Video and social: editable vertical video testimonial and Instagram reel sections, ready for the owner’s files and links.
- Clients: one slow, continuous row moving from left to right; it pauses on hover or keyboard focus.
- Founders: Meemansak Bharti left, Swapnil right, equal portrait and name dimensions, both labelled Co-founder, with the corrected director title.
- FAQ and close: rounded, scroll-revealed FAQ cards and a soft lighting reveal into the closing invitation.

Mobile uses normal vertical flow for the long scenes and preserves all content without hover being required. System reduced-motion preference removes the heavy movement.

## Editing

`site-content.json` stores the count, markets, founders, quotes and future media/logo entries. See CONTENT-GUIDE.md. The new rendering layer is `tools/refinements.mjs`, the stylesheet is `tools/refinements.css`, and the scroll controller is `tools/refined-motion.js`.

The original files and previous design remain available in the backup. The new live page does not reference the old reel assets.

## Limits

Actual new vertical videos and Instagram reel URLs have not yet been supplied, so the new sections have honest coming-soon content. The original portfolio remains functional. No live Wix changes, DNS changes or Hostinger deployment have been made.


## Editorial typography — 28 October 2026
Headings now use self-hosted Libre Bodoni (SIL OFL). Ivy italic accents and Helvetica body text retain the wedding character and readability. The original wordmark, colors, and motion remain. The type layer is tools/typography.css; assets and license are in tools/fonts. Backup: backups/before-editorial-typography-2026-10-28 (tools, configuration, documentation and generated HTML/CSS; existing media is unchanged). Font source: https://github.com/google/fonts/tree/main/ofl/librebodoni

## Masthead polish — 28 October 2026
Large WEDDITORS title now uses Libre Bodoni instead of Baskervville, with a local radial text glow following the pointer and fading on leave. Header uses the original assets/logo.png with section-aware tint. Navigation uses self-hosted Manrope at 11px desktop / 13px mobile. Decorative link arrows removed from every generated route. Layers: tools/brand-polish.css and tools/brand-polish.js. Backup: backups/before-masthead-polish-2026-10-28. Font source: https://github.com/google/fonts/tree/main/ofl/manrope


Masthead refinement: self-hosted Italiana replaces Libre Bodoni only for the large WEDDITORS title, for finer strokes and a lighter fashion feel. Local pointer glow retained. Source and license: https://github.com/google/fonts/tree/main/ofl/italiana . Backup: backups/before-thin-masthead-2026-10-28.

