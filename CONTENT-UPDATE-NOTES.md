# Website content update — 2 November 2026

Reference: the owner's six-page “Blue print Wedditors (Website)” PDF. Its screenshots were read visually because most pages contain images rather than selectable text. The PDF supplied content, not a replacement design.

## Content placement

| Reference content | Website placement |
| --- | --- |
| Post-production for filmmakers/studios; Indian, NRI, destination and Western work | Existing five-scene photographic hero |
| Peak-season problems | Existing backstage-partner section, with four concise points |
| Raw footage / finished film | New `/#before-after` banner with two empty, labelled frames |
| Editing formats, duration and included craft | Existing eight animated service scenes and five playable film collections |
| Multi-day / multi-camera / multilingual weddings | New regional expertise section after services; existing NRI playlist opens in the collection viewer |
| Four project stages | Existing animated workflow cards, with style brief, footage/plan, review, QC/delivery copy |
| Six reasons to work with Wedditors | Existing benefits section, including Your Style, Perfected as the sixth point |
| Films, client proof, founder story | Existing portfolio, reviews, client logo marquee and equal founder cards |
| Partnership options | Existing homepage overview and dedicated packages page |
| Practical questions | Updated homepage FAQ; package-specific questions stay on the packages page |
| First-film offer | One closing invitation on the homepage; it opens the existing contact form with The First Cut selected |

The owner corrected the PDF's figures to **400+ filmmakers/studios** and **9 in 10 returning with a second project**. These appear once in achievements, alongside the existing 2,300+ films and supplied regions. The PDF's 2020 start year is retained. The PDF's older 100+ / 8-in-10 claims and placeholder regions are not published.

The PDF's three testimonial quotes replace the previous text excerpts: Joey Gaskell (over **110%**, not 1,100%), Brandon (Canada), and Jonatan. Unprovided studio/city/photo details were omitted. Existing vertical video testimonials, film playlists, client logos and founders' images remain.

## First film and onboarding

“Send us one wedding. Approve it before you pay.” describes the first-film offer, not another form or a separate product. Both first-film invitations open `/contact/?package=The%20First%20Cut`. The existing selection code displays and submits that partnership.

The contact page explains that the brief, scope, quote and delivery date are confirmed before editing, with footage transfer arranged afterwards. Approval-before-payment applies to the first film; ongoing billing follows the agreed partnership. Revisions are within the agreed brief. Standard under-ten-day delivery starts with complete footage and notes, and the project date is confirmed before work begins. Packages and FAQ use the same terms.

The form retains its existing field names and MySQL/Google Sheets delivery. Country/city and start-date prompts were clarified; wedding type, deliverables and footage volume are requested in the existing project-message field, which is already saved and synced. No second form or new submission endpoint was created. The contact page no longer repeats a closing CTA that opens that same page.

## Edit and replace media later

- `website-content.json`: hero, problem points, workflow, services, regional expertise, promises, founder introduction, first-film offer and confirmed proof.
- `site-content.json`: testimonials, founder biographies, markets, video testimonials and playlist collection copy.
- `packages-content.json`: full partnership details, payment/revision/delivery wording and comparison.
- `source/faqs.json`: homepage questions and answers.
- `tools/website-content.mjs`: maps that content into existing interactive layouts after packages/media generation.
- `tools/website-content.css`: restrained layouts for newly added content, using the existing green/cream palette and font family.

The before/after banner deliberately has no video source, playback controls or simulated comparison. When the owner supplies both clips, replace its `.grade-placeholder` markup and add the agreed playback/comparison behaviour. Keep media in `dist/assets/`, preserve access to the existing testimonial and collection viewers, and rebuild. Do not upload or substitute unapproved footage.

`tools/seo.mjs` now applies metadata only; it no longer overwrites visible editorial copy after the content update. Existing pre-launch indexing safeguards remain in place. No domain or DNS change is included.

Backup: ignored `backups/before-blueprint-content-2026-11-02/`. The PDF reference is preserved under ignored `workspace-support-2026-11-02/`. Do not publish backup files or temporary PDF renders.
