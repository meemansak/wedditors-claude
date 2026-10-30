# Enquiry backend

The owner selected Hostinger MySQL plus a small Node.js backend and Google Sheets sync on 31 October 2026. This supersedes the earlier Tally recommendation.

The contact form posts to the same website's /api/enquiries endpoint. Success is shown only after MySQL confirms storage. A signed browser session, origin check, validation, honeypot and rate limits protect the endpoint. A stable request UUID makes retries idempotent. No database credential or webhook secret is sent to the browser.

app.mjs serves only dist/ and runs the API. backend/enquiries.mjs creates the enquiries table automatically. Each record stores the validated form data, UTC timestamp, request ID and sync state. Client addresses are stored only as keyed hashes. MySQL is the authoritative record; the Google Sheet is a tracking copy. Editing a Sheet row does not update MySQL.

The server retries pending Google Sheets deliveries every minute, with failure backoff up to one hour. The Apps Script receiver verifies an HMAC signature and timestamp, locks writes, avoids duplicate IDs and escapes spreadsheet formulas. After a successful acknowledgement the database row is marked synced. Website success does not depend on Google being available.

Private Google Sheet: https://docs.google.com/spreadsheets/d/1W37V3gkGoERER68NeWf5zVY8IEGRibMUzDdzpyj92L4/edit
Account: tech.meemansak@gmail.com. Tab: Enquiries. Lead status, Follow-up date and Notes are editable tracking columns.

Script project: https://script.google.com/home/projects/1rRIPBaow2g0Sqb1uNsvVL4XDknC_CJxPQiOOeHqUx95cIJ_dp8jQwx-_/edit
Source: tools/google-sheets/Code.gs. Deploy as owner with access Anyone; only signed server requests are accepted. Store SHEET_ID and WEBHOOK_SECRET in Script Properties. Google account authorization must be completed by the owner. Changes to script code need an updated web app deployment.

Hostinger private runtime variables: DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, FORM_SESSION_SECRET, PUBLIC_ORIGIN, NODE_ENV, SHEETS_WEBHOOK_URL, SHEETS_WEBHOOK_SECRET. See .env.example for names only. Preserve all existing real values when replacing the environment. Local .private/backend-settings.json is ignored and must never be committed or copied into dist. A new laptop needs secrets transferred separately and securely.

Database: u711093841_enquiries, table enquiries. Review records in Hostinger hPanel → Databases → phpMyAdmin. Included hosting MySQL and Google Apps Script are used; Google service quotas still apply. No paid automation service is required.

Email alerts to contact@wedditors.com are not implemented. This integration saves enquiries to MySQL and copies them to Google Sheets; it does not send emails.

Verification: npm ci, npm run build, npm run check, npm test. The static preview on 4174 does not implement the API. npm start runs the real Node server (PORT or 3000) and requires configured MySQL. /api/health returns 200 only when database initialization and SELECT succeed. Verify a clearly labelled synthetic submission in both the database-backed API and the Sheet before reporting automatic sync as active.

When changing the production domain, update PUBLIC_ORIGIN to its exact HTTPS origin. Do not point the public site at a local database or expose MySQL remotely just for testing.

## Verified live — 31 October 2026

The Hostinger form was tested through the browser: a successful submission was committed to MySQL and automatically appeared in the private Enquiries sheet. The earlier saved test also arrived through the retry worker after the receiver was fixed. Apps Script deployment Version 3 explicitly uses UTF-8 for HMAC payloads, including Hindi, em dashes and arrows. Five backend/receiver tests pass, covering validation, sessions, storage failures, retry acknowledgement, Unicode signatures, tampering, duplicate delivery and formula escaping. Clearly labelled TEST rows remain as verification records, not customer leads.

The app entry starts unconditionally because Hostinger imports it; the testable Express app is in backend/http.mjs. Public app.js/style.css URLs are content-versioned so cached mailto handlers cannot survive deployment. Source/configuration paths are blocked (404; Hostinger blocks /.env with 403). The Google Sheet remains private to the owner's account. Email notifications remain pending.

Website input accepts a bare domain (for example wedditors.com or www.wedditors.com) or a full HTTP(S) URL. The server prefixes https:// when the protocol is omitted, validates the domain and saves the normalized value to MySQL/Sheets. The portfolio field still expects a full URL. Verified with browser field validation and backend regression tests (31 October 2026).
