---
name: site-launch-check
description: Runs a pre-launch check on a client website before or right after it goes live, covering HTTPS and redirects, robots.txt and noindex leftovers, sitemap, 404 page, titles and meta tags, social preview tags, favicon, analytics, forms and email, and legal pages. Outputs a pass/fail table with evidence and a GO or NO-GO verdict. Use when the user says a site is about to launch, asks for a launch checklist, go-live check, pre-launch QA, or wants to know if a new site is ready.
license: MIT
compatibility: Needs network access to the site. The bundled script needs Node.js 22 or later. curl, openssl and dig are optional extras.
metadata:
  author: malik7mb7
  version: "0.1.0"
---

# Site launch check

Check a client site against the launch list and give the user a pass/fail table they can act on. Every result needs evidence (a header, a status code, a line of HTML). Never mark a check PASS without evidence.

## Inputs

Ask for anything missing before you start:

1. The live URL (for example `https://example.com`). If the site is not live yet, the staging URL, and the planned live domain.
2. The platform (WordPress, WooCommerce, Laravel, static, other).
3. Whether visitors come from the EU, the UK or another region with cookie-consent rules.
4. Which forms exist (contact, quote, newsletter, checkout) and who should receive their emails.

## Step 1: run the automated checks

Run the bundled script. Its path is relative to the folder that holds this SKILL.md, not to the user's project, so give the full path (for example `.claude/skills/site-launch-check/scripts/launch-check.mjs` or `.agents/skills/site-launch-check/scripts/launch-check.mjs`). It needs only Node.js 22+ and makes a few GET requests to the site. Only the redirects of the given address may lead to another host; the other requests stop at a redirect to another host and report it as MANUAL:

```sh
node <skill folder>/scripts/launch-check.mjs https://example.com
```

Add `--json` for machine-readable output. The script exits with code 1 when any check fails (an untrusted certificate counts as a FAIL), 2 on bad input or when the site cannot be reached, and 0 otherwise. It checks:

- HTTP to HTTPS redirect, number of redirect hops, final status 200
- HSTS header, TLS certificate days left
- `X-Robots-Tag` header, `<meta name="robots">` and `<meta name="googlebot">` (tags for other named crawlers are not read), robots.txt `Disallow: /`
- sitemap reachable (from robots.txt, `/sitemap.xml`, `/sitemap_index.xml` or `/wp-sitemap.xml`; a gzipped `.xml.gz` sitemap is unpacked)
- a random missing URL returns 404 (not 200 or a redirect to the home page)
- `<html lang>`, `<title>` length, meta description length, one `<h1>`, canonical URL, Open Graph title and image, favicon, viewport
- mixed content (`http://` scripts, styles, images or frames on an HTTPS page)
- an analytics or tag manager snippet

If the script cannot run, do the same checks by hand. See [references/manual-commands.md](references/manual-commands.md) for the exact `curl`, `openssl` and `dig` commands.

## Step 2: do the checks a script cannot do

Work through [references/launch-checklist.md](references/launch-checklist.md). It covers forms and email delivery, DNS and mail records, legal pages, cookie consent, staging leftovers, backups and monitoring. Mark each item PASS, FAIL, WARN or MANUAL (the user must confirm it).

Rules:

- **Forms:** a test submission sends real email and can create real records (leads, newsletter sign-ups, bookings, orders). List the forms you plan to submit and get the user's yes first. Then submit each one once with a test message that says it is a test. Confirm the email arrived, was not in spam, and that the reply-to is the visitor's address. Never place a real payment, and never switch a payment gateway between live and test mode yourself; on shops, the user or the client does the test order. If you cannot submit, mark MANUAL and say exactly what the user must do.
- **Read only otherwise.** This check does not change the site. Report fixes; do not apply them unless the user asks.
- **Legal pages:** check that a privacy policy exists and is linked from every page footer. Flag missing terms, cookie policy or imprint (required in Germany and Austria) as WARN. Do not write legal text or give legal advice; tell the user to have the client or their lawyer approve it.
- **Staging leftovers:** search the HTML of the main pages for `lorem ipsum`, `staging.`, `dev.`, `localhost`, `test@`, and the staging domain.
- **WordPress:** run `wp option get blog_public` (must be `1`), `wp user list --field=user_login` (no `admin` or `test` users), and check that `WP_DEBUG` is `false` with `wp config get WP_DEBUG`.

## Step 3: report

Output exactly this format:

```markdown
## Launch check: https://example.com (2026-12-10)

| # | Check | Result | Evidence | Fix |
|---|---|---|---|---|
| 1 | HTTP redirects to HTTPS | PASS | `http://example.com` → 301 → `https://example.com/` | |
| 2 | robots.txt allows crawling | FAIL | "Disallow: /" for User-agent: * | Remove `Disallow: /` (left from staging) |

**Verdict: NO-GO** (1 blocker, 2 warnings, 3 to confirm by hand)

Blockers to fix before launch:
1. ...
```

- Result is one of: PASS, FAIL, WARN, MANUAL.
- FAIL means it blocks launch: noindex or `Disallow: /` on the live site, no HTTPS, broken forms, missing privacy policy, staging URLs in links, 200 on missing pages, certificate expiring within 14 days.
- Verdict is **GO** only when there are no FAIL rows. List WARN and MANUAL rows after the blockers.
- See [references/example-report.md](references/example-report.md) for a full example.

## Follow-ups

- For speed, use the `speed-check` skill. For accessibility, use the `accessibility-quick-check` skill. For Arabic or RTL sites, use `arabic-rtl-qa`.
- After launch, re-run the script on the live domain, and submit the sitemap in Google Search Console and Bing Webmaster Tools.
