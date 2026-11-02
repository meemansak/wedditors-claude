# Wedditors studio workspace

A separate operations app for `app.wedditors.com`. The public website at the repository root, its enquiry database, and its Hostinger configuration are unchanged. Production starts `operations/app.mjs`; it never starts the fictional QA server.

## Included

- Admin-created usernames and passwords, forced first-login password change, 12-hour server sessions, logout, admin resets, and account lock/unlock. Meemansak and Swapnil can each have full admin accounts.
- Server-enforced project scope: clients see their studio's projects; editors, managers and QC see assigned work; admins see everything. Explicit permission grants/denials control available actions within that scope. Role and studio membership are fixed for an account; lock an old account and create a new one if its identity or role changes.
- Projects with deliverables, editor/manager/QC assignments, deadlines, priority, software, client instructions, internal instructions and footage/reference/delivery links. Trial projects are flagged separately.
- Editing, manager review, QC rounds, timestamped corrections, rechecks, client feedback, approval, delivery and closure. Editors cannot publish directly to clients. Client change requests generate an internal correction brief for the assigned team without exposing the client conversation.
- Separate client charges and editor amounts in INR/USD/EUR/GBP/CAD/AUD/NZD/NPR. Partial receipts/payouts, immutable payment ledger, transaction references, idempotent payment submissions, and totals grouped by currency. Money is stored as integer minor units. Reassigning an editor resets the agreed editor amount; old payouts remain in the admin ledger and are hidden from the new editor.
- Internal and client conversations, link attachments, in-app notifications and an admin activity log. Draft delivery links remain private until published to Client Review.
- Installable PWA with static-only offline caching. Project data, messages, credentials and API responses are never cached by the service worker. Working with live data requires an internet connection.
- Signed Google Sheets import/reporting connector, with stable keys, explicit admin import review, and duplicate protection.

## Hostinger deployment

Create a **second Node.js web app** in the existing hosting plan. Keep the public website's root, domain, environment and database intact.

| Setting | Operations app |
|---|---|
| Repository | `meemansak/wedditors-hostinger-live` |
| Branch | The reviewed operations branch, or `main` after merging |
| Root directory | `operations` |
| Framework | Express |
| Node | 24 (22 is also tested by CI) |
| Package manager | npm |
| Install | `npm ci` |
| Build command | `npm run build` |
| Output directory | `.` |
| Entry file | `app.mjs` |
| Production start | `npm start` |

If the Hostinger import flow does not offer a repository root directory, upload a ZIP containing the **contents of `operations/`** as the app root. Git auto-deploy for that arrangement still needs a root-aware setup; do not point the public website at this package.

1. Create a separate MySQL database and database user for the operations app in hPanel. Do not reuse or replace the website's enquiry database. The app creates only `ops_records` and `ops_lock` within the supplied database.
2. Set private runtime environment variables from `.env.example`. `PUBLIC_ORIGIN` must be the exact HTTPS app address without a trailing slash. Use the operations app's temporary Hostinger origin while testing; use `https://app.wedditors.com` only when that domain actually routes to this app. Do not paste passwords or database secrets into chat or commit them to Git.
3. For the first deployment only, set `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_NAME` and a unique `BOOTSTRAP_ADMIN_PASSWORD` of 12–128 characters. This creates one admin only if the database has no users. These values are not default credentials.
4. Deploy. Confirm `/api/health` returns `{"ok":true}`. Sign in, change the temporary password, and create Swapnil's admin account under People & access. Then remove bootstrap variables from Hostinger's private environment.
5. Add studios, create team/client accounts, and run a test project through the review and payment flow. Test each role using separate browser profiles. `/package.json`, `/http.mjs`, `/.env`, `/store.mjs`, `/demo/admin` and the repository documentation must return 404 on the production app.
6. Add `app.wedditors.com` to the operations app and use the DNS records Hostinger supplies. When it routes successfully with HTTPS, update `PUBLIC_ORIGIN` and the Apps Script `APP_ORIGIN`, then redeploy. Never migrate the root `wedditors.com` domain as part of this step.
7. On Android, install from the browser's app menu when offered. On iPhone, use Safari → Share → Add to Home Screen. This does not publish to either app store.

## Google Sheets setup

This connector intentionally starts with **reviewed import + separate reporting**, rather than an additional automatic writer to the existing status columns. Existing Client Master/Manager/QC scripts remain responsible for their current source cells.

1. Create a **new standalone Google Apps Script project** under the account that can read Client Master and edit Manager. Do not replace any existing workbook script.
2. Paste `google-sheets/Code.gs`.
3. Privately generate a long random secret (at least 32 characters; 32 random bytes encoded as hex is recommended). Set it as `SHEETS_SYNC_SECRET` in the operations app and `SYNC_SECRET` in Script Properties.
4. Set `APP_ORIGIN` in Script Properties to the app's exact HTTPS origin. Redeploy the app after setting its secret.
5. Run `syncNow` and authorize Google access. The script reads the existing `All Client Projects` staging tab, skips closed/archive-eligible records, and sends up to 100 candidates per run. If more than 100 exist, the next run continues from the saved offset.
6. In the app's Google Sheets screen, map each candidate to a studio and team, then import or ignore it. Imported projects start at Assigned. The original status/editor are retained in the internal note for review. Prices, historical payments, historical QC rounds, source deadlines and progress are **not migrated automatically** in this release; reconcile them before enabling staff/client accounts. A repeated stable source key does not create another project.
7. The script writes status/progress into a new `App Updates` tab in Manager. It does not overwrite Client Projects, Editor Projects, QC Tracker, or client billing columns. It refuses to overwrite an unrelated existing App Updates tab. The report contains no client charges, editor rates, raw file links, internal notes or passwords.
8. After a successful manual test, run `installThirtyMinuteSync`. Run `pauseSync` to remove this connector's own timer. Existing workbook triggers are untouched.

Automatic two-way updates to original workbook columns need a later field-ownership migration, including a review of the latest Apps Script versions. Do not run competing writers against the same fields. Historical QC migration needs matching verified project IDs; imported names alone are not sufficient.

## Security and persistence

Only `public/` is exposed. Passwords use scrypt with per-user random salts. Session cookies are HttpOnly, Secure and SameSite=Strict in production; only session-token hashes are stored. All browser writes require exact-origin checks and session CSRF tokens. Logins are rate-limited with durable attempt records; API traffic has a separate per-process limit. Access changes invalidate the account's sessions. A one-minute foreground heartbeat refreshes session validity and notification state.

Each mutation, audit entry and notification commits together. Project versions prevent stale form overwrites. MySQL records are private JSON documents indexed by record kind. The initial store uses a short database mutex and loads the record set per request, serializing updates across app processes. This is intended for a small agency workspace. Monitor record count, request latency and memory as history grows; indexed entity-specific queries and retention/export policies should precede a large rollout. Back up this database separately and test restoration.

Payments are records of money already transferred. The app does not charge cards, send Wise payments, issue tax invoices or delete ledger entries. Refunds, reversals and correction entries need a dedicated accounting extension. WhatsApp, email alerts and operating-system push notifications are not connected; current notifications are in-app only. File attachments use existing Dropbox/Drive URLs rather than uploading wedding footage to Hostinger.

## Development and verification

```sh
cd operations
npm ci
npm run build
npm test
```

`npm run dev` builds and serves the browser-only sample preview at `/app-preview/`. It uses sample records saved only in browser local storage and a role selector, with real credential controls disabled. `npm run dev:server` starts the disposable, in-memory **fictional server QA preview**. It does not connect to MySQL or Sheets. Its `/demo/admin`, `/demo/manager`, `/demo/qc`, `/demo/editor` and `/demo/client` routes select public demo personas without requiring real credentials. Those routes do not exist in production. The preview also accepts the documented fictional login in `scripts/preview.mjs`. Never deploy `npm run dev`, connect the preview to real records, or reuse its test password.

The GitHub workflow tests Node 22 and 24 with a disposable MySQL 8 database. MySQL HTTP tests refuse to run unless `DB_NAME=operations_ci`; they clear that test database's app records. Do not set `MYSQL_TESTS` on a live app. Production schema/persistence tests must pass before launch.

Local verification: syntax/asset checks; API integration tests for role isolation, financial privacy, assignment changes, locks, password changes, CSRF, stale edits, QC/client handoffs, partial and duplicate payments, signature/replay checks, transaction rollback, Unicode signatures and formula escaping. Browser QA uses fictional records and covers dashboard rendering, project creation, progress updates and client revision submission. A physical phone install test and live Hostinger/MySQL/Sheets checks remain required after environment setup.

## Temporary interactive preview

The public website build also generates `dist/app-preview/` from the same UI and domain functions. This route is an openly accessible sample demo, with an explicit sample-data banner and role selector. It does not make requests to the website API, authenticate users, connect to MySQL or Sheets, register a service worker, or store real passwords. Changes affect only the visitor's browser local storage and Reset samples restores the fixtures. Account/password controls are disabled. It is for reviewing the product before the separately hosted operations app is configured.

The root website build invokes `operations/scripts/build-demo.mjs --out dist/app-preview --base /app-preview/` after its existing site generator. Pushes to main use the existing Hostinger auto-deployment. No DNS, database, production secrets, contact form, or main-site navigation settings change for this preview.


## Import editor names without enabling login

People & access → Import editor names accepts one source label per line from Wedding Editors (workbook `1uXEkbJdRNYS1HGoJCa5Zzz46IbuDdBrV5EK2XsM6dC8`). Split the KFP Editor Name column into individual people; never import the season tab as a person. Exclude Payments and settings. Keep distinct labels and truncated names for admin review instead of guessing identities.

This admin-only import creates directory profiles with no password and login disabled. Repeating a normalized source name skips it, including an existing editor with the same name. Closed labels remain archived, Hold labels remain on hold, and available profiles can be assigned without granting login. Existing accounts, assignments and finance records are not changed. An admin must explicitly select Active and set a temporary password before an imported profile can sign in. The password must change on first login. This is a one-time name import, not scheduled editor-directory sync.
