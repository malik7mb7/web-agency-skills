# AGENTS.md

Static website for <CLIENT NAME>, built with <GENERATOR AND VERSION, e.g. Astro 5>. Production: <PRODUCTION URL>.

## Setup and commands

- Node <NODE VERSION>, package manager <PACKAGE MANAGER>.
- Install: `<INSTALL COMMAND, e.g. npm ci>`.
- Dev server: `<DEV COMMAND>` at <LOCAL URL>.
- Build: `<BUILD COMMAND>`; output goes to `<OUTPUT FOLDER, e.g. dist/>`.
- Checks before a change is done: `<LINT COMMAND>`, `<TEST OR CHECK COMMAND>`, and a clean build.

## Where things are

- Pages: `<PAGES FOLDER>`. Shared layout and components: `<COMPONENTS FOLDER>`.
- Content the client edits: `<CONTENT FOLDER OR CMS NAME>`. Do not restructure it without asking; the client's editors depend on it.
- Images: `<IMAGES FOLDER>`. Use the framework's image component or responsive `srcset`, with `width` and `height`.

## Rules

- Every page has a unique `<title>`, a meta description, one `<h1>`, and `lang` on `<html>`.
- Internal links are relative or root-relative; no links to localhost or preview URLs.
- Keep JavaScript to what the page needs. No new client-side libraries without asking.
- Accessibility: semantic HTML, alt text, visible focus, labels on form fields.
- Forms go to <FORM HANDLER, e.g. Netlify Forms, Formspree, our API>; never send email from client-side code.
- Redirects for changed URLs go in `<REDIRECTS FILE, e.g. _redirects or vercel.json>`.

## Safety rules

- Anything in the built site is public. Never put API keys, tokens or private data in source files, environment variables exposed to the browser (for example names starting `PUBLIC_` or `NEXT_PUBLIC_`), or the output folder.
- Never commit `.env` files.
- Do not change DNS, domains or hosting settings.
- Do not deploy to production yourself; production deploys happen <HOW, e.g. on merge to main after review by NAME/ROLE>.

## Deploy

Preview deploys: <HOW PREVIEWS ARE CREATED>. Production: <HOW AND WHO APPROVES>.
