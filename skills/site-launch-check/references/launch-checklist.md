# Launch checklist (manual part)

Mark each line PASS, FAIL, WARN or MANUAL, with evidence. FAIL items block launch.

## Forms and email

| Check | FAIL when |
|---|---|
| Every form submits and shows a clear success message | an error, a blank page, or no message |
| The email arrives at the right inbox within a few minutes | it never arrives or lands in spam |
| Reply-to is the visitor's address; From is an address on a domain the site's mail service is set up to send for (SPF or DKIM aligned for DMARC) | From is the visitor's address, or a domain the mail service is not authorised for (DMARC fails, so the mail is rejected or lands in spam) |
| The site sends mail through SMTP or an email API, not PHP `mail()` | WARN only: PHP mail often lands in spam |
| CAPTCHA or spam protection is on | WARN only |
| Form entries are not stored forever without a reason | WARN: tell the client how long entries are kept |
| WooCommerce: a test order went through with the gateway in test mode (on staging, or by the client before launch), and the live gateway is now in live mode. Ask the user; do not switch gateway modes or pay yourself | test mode still on at launch |

## Content and staging leftovers

| Check | FAIL when |
|---|---|
| No placeholder text (`lorem ipsum`, "Sample Page", "Hello world!") | any found on a public page |
| No links or images pointing at the staging or local domain | any found |
| No test products, test users or test orders | any found |
| Contact details (phone, email, address, map) are the client's real ones | wrong or placeholder details |
| Copyright year and company name in the footer are correct | WARN only |
| Every page in the main menu opens | any 404 or 500 |

## Search and sharing

| Check | FAIL when |
|---|---|
| Search engines are allowed (no noindex, no `Disallow: /`) | blocked |
| Each important page has its own title and description | WARN when duplicated |
| Old URLs redirect to new ones (for a redesign or a move) | old top pages now return 404 |
| Sitemap submitted in Google Search Console and Bing Webmaster Tools | MANUAL after launch |
| Social preview looks right (test a link in WhatsApp or LinkedIn Post Inspector) | WARN only |

For a redesign, ask for the old site's top pages (from analytics or Search Console) and check each old URL answers 301 to its new page.

## Legal and privacy

Do not write legal text and do not give legal advice. Report what exists and what is missing.

| Check | FAIL when |
|---|---|
| Privacy policy page exists and is linked from every page | missing |
| Cookie consent banner, if the site uses non-essential cookies and has EU or UK visitors | analytics or ads load before consent |
| Terms of service (shops, bookings, accounts) | WARN when missing |
| Imprint / Impressum (Germany, Austria) | WARN when the business is there and it is missing |
| Shop: refund, shipping and payment terms pages | WARN when missing |

## Operations

| Check | FAIL when |
|---|---|
| Automatic backups run, are stored off the server, and one restore was tested | no backups |
| Uptime monitoring is on (for example UptimeRobot, Better Stack, Jetpack Monitor) | WARN when off |
| Domain auto-renew is on and the renewal date is recorded | WARN |
| Admin accounts: no `admin` username, strong passwords, two-factor login where offered | default `admin` user exists |
| Debug output is off (`WP_DEBUG` false, `APP_DEBUG=false` in Laravel) | errors or stack traces visible |
| Caching and a CDN are set up and purge after content changes | WARN only |

## Browsers and devices

MANUAL: open the home page, one inner page, and every form on a phone (iOS Safari and Android Chrome) and on a desktop browser. Check the menu opens, nothing overflows sideways, and buttons can be tapped.
