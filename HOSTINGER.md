# Hostinger GitHub import

This repository is a static HTML/CSS/JavaScript website with a Node.js build script. Node is used during the build; serving the generated site does not require a running Node backend.

Use these settings when importing `meemansak/wedditors-hostinger-live`:

| Setting | Value |
| --- | --- |
| Branch | `main` |
| Root directory | `./` (repository root, where `package.json` is) |
| Framework | Other / static frontend, when asked |
| Node.js version | 22 |
| Package manager | npm |
| Install command, if requested | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Runtime entry file | None for static output |
| Environment variables | None needed for the current public site |

`package.json` declares the build and `package-lock.json` allows a reproducible npm install. There are no third-party build dependencies. The build uses existing tracked source files, fonts and media. Keep `dist/assets/` in the imported repository: it contains required public media and is not regenerated from an external download.

Do **not** select `.pages` as Hostinger output or use `npm run build:pages` there. That command adds the GitHub Pages `/Wedditor-Website` URL prefix; Hostinger's root-domain static output should use the normal `dist` build.

For a manual HTML upload, upload the **contents** of `dist/` into the intended website document root. For a GitHub import with build settings, choose the repository root and `dist` output as above. `server.mjs` is the local preview server; do not configure it as a production entry file for a static deployment.

After import, verify `/`, `/packages/`, `/portfolio/` and `/contact/`, plus videos and font assets. The contact form currently prepares a mailto email; Instagram's automatic feed and a form backend are not activated merely by hosting these files. See `ENQUIRY-SETUP.md` and `PROJECT-HANDOVER.md`.

Adding these files prepares the repository for import; it does not create a Hostinger site, change DNS or migrate the existing Wix domain. Review settings offered by the selected hosting product before deploying.

Hostinger documentation:

- https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/
- https://www.hostinger.com/support/1583302-how-to-deploy-a-git-repository-in-hostinger/


## Current connected deployment

As of 30 October 2026, the primary development repository is meemansak/wedditors-hostinger-live, main branch. It auto-deploys to https://darkorchid-mosquito-657657.hostingersite.com/. The existing deployment uses Node 24 (supported by package.json), npm run build, dist output, and no runtime entry file. Local origin tracks this repo; legacy-origin retains the former Wedditor-Website repo. Use git push origin main for future authorized updates. The Wix custom domain is still a separate migration task.
