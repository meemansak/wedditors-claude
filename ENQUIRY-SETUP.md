# Enquiry collection: recommended setup

The current contact form prepares a mailto email; it does not save submissions to a server, database or Google Sheet. GitHub Pages serves static files. Moving these files to Hostinger alone will not activate a form backend.

Recommended service: Tally Free, embedded in the website's contact page. This works as an externally hosted form on both GitHub Pages and Hostinger, without a custom backend.

Data flow after setup: visitor submits the embedded Tally form → saved in Tally's Submissions dashboard → native Google Sheets integration writes a row → self email notification goes to the form creator.

Create the Tally account with contact@wedditors.com so free self email notifications arrive at the requested inbox. Changing notification recipients and other email fields is a Pro feature. Free forms retain Tally branding. Forms and submissions are unlimited subject to fair use.

To activate (not yet connected):

1. Create/publish a Wedditors enquiry form using contact@wedditors.com. Match the current contact fields; include a Partnership field (The First Cut, Season Partner, Studio Partnership, Not sure yet).
2. Enable self email notifications in form settings.
3. Connect Google Sheets in Integrations, authorize the intended Google account, and select a private enquiry spreadsheet.
4. Provide the published Tally form URL or embed code. Replace the current mailto form with the embed, preserve the selected partnership context, and style the supported embed options to match the website.
5. Submit an approved test enquiry and verify all three destinations: Tally dashboard, Google Sheet and email inbox. Do not claim the integration is active until this passes.

Use Tally as the enquiry record store; a separate custom database is unnecessary for this scope. Track lead status, follow-up date and owner in Google Sheets. No API token belongs in public website code.

Official references, checked 29 October 2026:

- https://tally.so/pricing
- https://tally.so/help/self-email-notifications
- https://tally.so/help/google-sheets-integration
- https://tally.so/help/embed-your-form
- https://tally.so/help/faq
