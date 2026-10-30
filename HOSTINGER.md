# Hostinger deployment

Repository: meemansak/wedditors-hostinger-live, branch main (private). Hostinger auto-deploys this branch to https://darkorchid-mosquito-657657.hostingersite.com/.

## Runtime settings

| Setting | Value |
| --- | --- |
| Framework | Express |
| Node | 24 |
| Root directory | . |
| Package manager | npm |
| Build command | npm run build |
| Output directory | . |
| Entry file | app.mjs |
| Start locally | npm start |

The runtime needs app.mjs, backend/, dependencies and generated dist/. Express exposes only dist/ as public files and handles the contact API. This replaces the former static-only deployment. Keep dist/assets/ tracked; those media are inputs to the build. Do not use .pages or build:pages for Hostinger.

Configure private environment values as described in ENQUIRY-SETUP.md. PORT is supplied by the platform; the app binds to 0.0.0.0. Keep secrets out of Git and the public build. Full environment replacement must preserve every existing real value.

Before pushing: npm ci, npm run build, npm run check, npm test; review source and generated changes. Push to origin main only after review. Wait for Hostinger's deployment to complete. Check /, /packages/, /portfolio/, /contact/, /api/health and a synthetic form submission. /package.json, /app.mjs and /.private/backend-settings.json must return 404.

The old GitHub repositories are archived/private. Do not deploy to them. The Wix custom domain has not been migrated; no DNS changes are part of this backend setup. Instagram latest-five integration remains pending.

## Temporary operations preview — 31 October 2026

The root build now appends the operations sample-preview generator and serves the result at /app-preview/ on this same temporary Hostinger site. The preview has a sample-data banner, browser-local fixture records and a role selector; no real account login, API, database, Google Sheets sync or private project data is connected. It uses the existing GitHub-to-Hostinger automatic deployment. The actual operations server remains a separate app in operations/, with its setup documented in operations/README.md.

