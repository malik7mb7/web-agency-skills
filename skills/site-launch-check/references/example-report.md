# Example launch report

Rows 1 to 8 are a real run of `scripts/launch-check.mjs` against `https://example.com` (shortened). Rows 9 to 13 show how to add the manual checks for an imagined client site on the same domain.

## Launch check: https://example.com/ (2026-12-10)

| # | Check | Result | Evidence | Fix |
|---|---|---|---|---|
| 1 | Home page loads | PASS | https://example.com/ (200) | |
| 2 | HTTP redirects to HTTPS | FAIL | http://example.com/ (200) | Redirect every http:// URL to https:// with a 301. |
| 3 | HSTS header | WARN | no Strict-Transport-Security header | Add "Strict-Transport-Security: max-age=31536000" once HTTPS works on every subdomain you use. |
| 4 | TLS certificate valid | PASS | 74 days left (expires Feb 22 23:53:08 2027 GMT) | |
| 5 | Meta description | WARN | no meta description | Add a meta description of 50 to 160 characters that sells the page. |
| 6 | One main heading (h1) | WARN | no `<h1>` | Give the page one `<h1>` that names its topic. |
| 7 | XML sitemap | WARN | no sitemap found in robots.txt, /sitemap.xml, /sitemap_index.xml or /wp-sitemap.xml | Publish an XML sitemap and add a Sitemap: line to robots.txt. |
| 8 | Missing pages return 404 | PASS | https://example.com/launch-check-0ud7wef4-missing (404) | |
| 9 | Contact form sends email | FAIL | test sent 10:42, not in inbox or spam after 10 minutes | Configure SMTP with the client's mail provider, then test again. |
| 10 | Privacy policy linked in footer | PASS | /privacy-policy linked on all 6 menu pages | |
| 11 | Cookie consent before analytics | MANUAL | GA4 found; client has EU visitors | Confirm the banner blocks GA4 until the visitor accepts. |
| 12 | Staging leftovers | PASS | no "lorem ipsum", "staging." or "localhost" in 6 pages | |
| 13 | Backups off the server | MANUAL | host says daily backups; no restore tested | Restore last night's backup to staging once and note the date. |

**Verdict: NO-GO** (2 blockers, 4 warnings, 2 to confirm by hand)

Blockers to fix before launch:
1. Redirect `http://` to `https://` with a 301 (row 2).
2. Make the contact form deliver email (row 9).

Warnings: add HSTS, a meta description, one `<h1>`, and an XML sitemap.

To confirm by hand: the cookie banner blocks analytics until consent, and one backup restore works.
