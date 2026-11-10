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
- Admin-managed Google Sheets sync, with client workbook and editor tab discovery, stable project matching and separate client and editor amounts. The earlier import review is available for previously staged records.
- Personal profile settings, sortable lists, a mobile navigation dock, and studio Trash with restoration.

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

1. Update the standalone Wedditors Operations Sync Apps Script with `google-sheets/Code.gs`. Keep it separate from the scripts bound to the workbooks.
2. Set `APP_ORIGIN` to the exact HTTPS workspace origin. Set a matching random secret of at least 32 characters in `SYNC_SECRET` and the app's `SHEETS_SYNC_SECRET`. Optionally set `CLIENT_FOLDER_IDS` to comma-separated Drive folders that contain client workbooks.
3. With the workspace paused, the Google account owner can authorize and run `installWorkspaceSync`. Its first tick checks the signed control endpoint. It reads the sources only after an admin presses **Sync now**. **Pause sync** takes effect for scheduled and in-flight imports.
4. Once enabled, the connector checks approximately every minute for changed workbooks. Client files are matched by the suffix `x Wedditors`, case-insensitively. The connector reads project tabs in those files and in Wedding Editors. It links existing projects by source ID or an unambiguous studio and project name, and uses Wedding Editors' closed flag when the sources disagree. KFP has one editor identity. New editor tabs create assignable directory profiles.
5. Client prices prefer the quoted non-INR currency when a sheet supplies an INR conversion. Editor amounts are in INR. Sync preserves payment ledger entries and manually changed agreed amounts, and reports ambiguous matches. A source row marked Delivered retains its source status. Publishing a delivery in the app still follows the normal link and review workflow.
6. For a uniquely linked editor row, changes to project stage and progress are queued for the connector. The connector resolves the tab and source key again, checks the previously read values and refuses ambiguous rows, changed cells and formulas. The editor Sheet's payment checkbox is read as a full-payment indicator; separate manual ledger entries remain intact. Unsupported stages and write conflicts require review. Existing app-only projects do not automatically create Sheet rows. The older reviewed queue remains available, and `runLegacyStaging` can still produce the separate Manager **App Updates** report.
7. Editors can add payment details and a QR image through their profile. Only the editor and admins can retrieve these details. This stores payment information and does not transfer money.

Live verification, 11 November 2026: the updated connector was saved in the existing standalone project while signed in as contact@wedditors.com. One time-driven `syncNow` trigger was present. A subsequent snapshot completed with 83 updates, four matching conflicts and two unmatched editor rows. An assigned editor project was checked against its Sheet for status, progress, amount and unpaid checkbox; no production row was changed for a write-back test. The conflict/unmatched records still need review.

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

People & access → Import editor names accepts one source label per line from Wedding Editors (workbook `1uXEkbJdRNYS1HGoJCa5Zzz46IbuDdBrV5EK2XsM6dC8`). Use **KFP** as the shared assignment identity for the KFP tab. Exclude Payments and settings.

**Set up editor logins** enables selected available profiles in place. It suggests the Sheet username when supplied or a first-name username for review. Enter a temporary pattern containing `{firstname}` and enter Tanmay’s temporary credentials separately. Tanmay’s editing and QC usernames have separate roles. First sign-in requires a password change. Profile settings keep a user's display name and contact details separate from their source label and tab identity.
