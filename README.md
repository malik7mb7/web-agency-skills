# web-agency-skills

Agent skills for web agencies and freelancers: site launch checks, client handover, monthly reports, speed, accessibility and Arabic/RTL QA, plus AGENTS.md templates.

```bash
npx skills add malik7mb7/web-agency-skills
```

Then ask your agent: "Run a launch check on https://client.example". It returns a pass/fail table with evidence and a GO or NO-GO verdict.

## Why web-agency-skills

Agency work repeats on every project. Each site needs a launch check, a handover pack, a monthly report, a speed review and an accessibility pass. Agencies in the Middle East also need Arabic and RTL QA. These tasks are easy to rush and easy to forget.

Existing skill packs cover WordPress development and SEO. They do not cover the agency workflow around a client site. This repository fills that gap.

- **Pass/fail output.** Every skill ends in a fixed report format with evidence for each result, so the output is the same on every project.
- **Real checks.** Exact commands, real thresholds and concrete fixes, not general advice.
- **Safe by default.** No passwords in documents, no destructive commands without your yes, no invented numbers.
- **Open format.** Each skill is a folder with a `SKILL.md` file in the [Agent Skills](https://agentskills.io/specification) format. Claude Code, OpenAI Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode and other agents can load it.

## Skills

| Skill | What it does | What you get |
|---|---|---|
| [site-launch-check](skills/site-launch-check/) | Checks a site before or right after it goes live: HTTPS, redirects, robots.txt, noindex leftovers, sitemap, 404 page, meta and social tags, analytics, forms, legal pages. Includes a Node.js script. | A PASS/FAIL/WARN/MANUAL table with evidence and a GO or NO-GO verdict. |
| [client-handover](skills/client-handover/) | Builds a handover pack: accounts and owners, how to edit content, backups, renewals and costs, support terms. | A handover document, a list of ownership transfers to do, and a list of open items. |
| [monthly-report](skills/monthly-report/) | Turns uptime, speed, updates, security and analytics numbers into a one-page client report in plain language. | A report with correct month-on-month changes, a status word per area, and next steps. |
| [speed-check](skills/speed-check/) | Reviews Lighthouse or PageSpeed Insights results. Separates real-visitor Core Web Vitals from lab numbers. Includes a Node.js script. | A table of the top fixes in order of impact, each tied to an audit or a number. |
| [accessibility-quick-check](skills/accessibility-quick-check/) | Runs a quick WCAG 2.2 AA pass on key templates with automated tools plus manual keyboard, zoom and screen reader checks. | A table of issues with severity, WCAG criterion, location and a code fix. |
| [arabic-rtl-qa](skills/arabic-rtl-qa/) | Checks Arabic and other right-to-left sites: direction markup, mirroring, icons, mixed Arabic and Latin text, fonts, digits, dates, forms and SEO tags. | A PASS/FAIL/WARN/MANUAL table with CSS and HTML fixes. |
| [wordpress-maintenance](skills/wordpress-maintenance/) | Runs a safe WordPress and WooCommerce update routine with WP-CLI: checked backup, staging first, set update order, conflict search, rollback. | A maintenance log with versions before and after, and the result of each update. |
| [agents-md-templates](skills/agents-md-templates/) | Writes an `AGENTS.md` for a client project from a template for WordPress, WooCommerce, Laravel or a static site. | An `AGENTS.md` (and `CLAUDE.md` if you ask) filled with the project's real commands and safety rules. |

## Requirements

| For | Needs |
|---|---|
| The skills | An agent that supports Agent Skills, such as Claude Code, OpenAI Codex, Cursor, GitHub Copilot, Gemini CLI or OpenCode. |
| The two bundled scripts | Node.js 22 or newer. No dependencies. |
| Install with `npx skills` | Node.js 22.20 or newer, as the `skills` CLI requires. |
| Optional tools | Chrome for Lighthouse (`speed-check`, `accessibility-quick-check`), WP-CLI with shell access (`wordpress-maintenance`), a screen reader such as NVDA or VoiceOver (`accessibility-quick-check`). |

## Quick start

### Install with the skills CLI

The [`skills` CLI](https://github.com/vercel-labs/skills) copies skills into the right folder for your agent. Run it in your project folder:

```bash
npx skills add malik7mb7/web-agency-skills
```

It finds the agents installed on your machine, or asks you which ones to use. Useful options:

```bash
# List the 8 skills without installing
npx skills add malik7mb7/web-agency-skills --list

# Install only some skills
npx skills add malik7mb7/web-agency-skills --skill site-launch-check --skill arabic-rtl-qa

# Install for Claude Code and Codex, with no prompts
npx skills add malik7mb7/web-agency-skills --skill site-launch-check -a claude-code -a codex -y

# Install for your user account instead of this project
npx skills add malik7mb7/web-agency-skills -g
```

Agent names for `-a` include `claude-code`, `codex` and `cursor`. The Claude Code and Codex example above copies the skill to `.claude/skills/site-launch-check/` and `.agents/skills/site-launch-check/`.

### Install by hand

Copy a skill folder into the folder your agent reads:

| Agent | Project folder | Personal folder |
|---|---|---|
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| OpenAI Codex | `.agents/skills/` | `~/.agents/skills/` |
| Cursor, GitHub Copilot, Gemini CLI, OpenCode | `.agents/skills/` | Differs per tool. See the tool's documentation. |

Example for Claude Code, in bash:

```bash
git clone https://github.com/malik7mb7/web-agency-skills.git
mkdir -p .claude/skills
cp -r web-agency-skills/skills/site-launch-check .claude/skills/
```

The same in PowerShell:

```powershell
git clone https://github.com/malik7mb7/web-agency-skills.git
New-Item -ItemType Directory -Force .claude\skills
Copy-Item -Recurse web-agency-skills\skills\site-launch-check .claude\skills\
```

Copy the whole folder, not only `SKILL.md`. The `references/`, `assets/` and `scripts/` folders are part of the skill.

## Usage

You do not need to call a skill by name. The agent loads a skill when your request matches the skill's description. In Claude Code you can also call a skill by name, for example `/site-launch-check`.

### Example requests

| Ask | Skill used |
|---|---|
| "Run a launch check on https://client.example" | site-launch-check |
| "Write the handover pack for the Acme site." | client-handover |
| "Here are the November numbers from GA4 and UptimeRobot. Write the client report." | monthly-report |
| "Why is the home page slow? Here is the Lighthouse JSON." | speed-check |
| "Do an accessibility check of the contact and checkout pages." | accessibility-quick-check |
| "Check the Arabic version of https://client.example/ar/ for RTL problems." | arabic-rtl-qa |
| "Update plugins on the staging site and log what changed." | wordpress-maintenance |
| "Write an AGENTS.md for this WooCommerce project." | agents-md-templates |

### Launch check script

The `site-launch-check` skill runs this script. You can also run it yourself from a clone of this repository:

```bash
node skills/site-launch-check/scripts/launch-check.mjs https://example.com
```

Real output for https://example.com on 2026-12-10 (some rows cut, marked `...`):

```markdown
## Launch check: https://example.com/ (2026-12-10)

| # | Check | Result | Evidence | Fix |
|---|---|---|---|---|
| 1 | Home page loads | PASS | https://example.com/ (200) |  |
| 2 | HTTP redirects to HTTPS | FAIL | http://example.com/ (200) | Redirect every http:// URL to https:// with a 301. |
| 3 | Short redirect chain | PASS | 0 redirect(s) from http://example.com/ |  |
| 4 | HSTS header | WARN | no Strict-Transport-Security header | Add "Strict-Transport-Security: max-age=31536000" once HTTPS works on every subdomain you use. |
| 5 | TLS certificate valid | PASS | 74 days left (expires Feb 22 23:53:08 2027 GMT) |  |
| ... | ... | ... | ... | ... |
| 18 | robots.txt allows crawling | WARN | robots.txt answered 404 | Add a robots.txt that allows crawling and lists the sitemap. |
| 19 | XML sitemap | WARN | no sitemap found in robots.txt, /sitemap.xml, /sitemap_index.xml or /wp-sitemap.xml | Publish an XML sitemap and add a Sitemap: line to robots.txt. |
| 20 | Missing pages return 404 | PASS | https://example.com/launch-check-0ud7wef4-missing (404) |  |

**Automated verdict: NO-GO** (11 pass, 1 fail, 8 warn, 0 manual)

Forms, email delivery, legal pages and staging leftovers still need the manual checklist.
```

The script exited with code 1, because one check failed. Exit codes: 0 when no check fails, 1 when at least one check fails, 2 on bad input or when the site cannot be reached. Add `--json` for machine-readable output. The agent then works through the manual checklist and writes the final report.

### Speed summary script

The `speed-check` skill runs this script on a Lighthouse JSON report or a PageSpeed Insights API response. This example uses the test fixture in this repository, a trimmed real Lighthouse 13.8.0 mobile report of https://web.dev/:

```bash
node skills/speed-check/scripts/summarize.mjs tests/fixtures/lighthouse-13-web-dev.json
```

Real output:

```markdown
## Speed summary: https://web.dev/

Lighthouse 13.8.0, mobile. Performance score: 37/100 (lab test; it varies between runs).

### Real visitors

No field data in this report. Use the PageSpeed Insights API, or say the lab test is all there is.

### Lab test

| Metric | Value | Rating |
|---|---|---|
| LCP | 8.4 s | poor |
| CLS | 0.00 | good |
| TBT | 973 ms | poor |
| FCP | 5.9 s | poor |

### Biggest savings (Lighthouse estimates)

| # | Audit | Estimated saving | Helps | Detail |
|---|---|---|---|---|
| 1 | Render-blocking requests (`render-blocking-insight`) | 3.8 s | LCP, FCP | Est savings of 3,790 ms |
| 2 | Reduce unused CSS (`unused-css-rules`) | 1.6 s | LCP, FCP | Est savings of 367 KiB |
| 3 | Reduce JavaScript execution time (`bootup-time`) | 1.1 s | TBT | 3.5 s |
| 4 | Minimize main-thread work (`mainthread-work-breakdown`) | 950 ms | TBT | 6.3 s |
| 5 | Reduce unused JavaScript (`unused-javascript`) | 600 ms | LCP, FCP | Est savings of 334 KiB |
```

Options: `--top <n>` sets how many audits to list, and `--json` prints machine-readable output. The agent uses this summary to choose the top fixes and write the speed report.

## Safety notes

- **No secrets in handover packs.** `client-handover` never asks for, writes or stores a password, PIN, recovery code, API key or token. It records only where each credential is kept, for example a password manager item. It runs a secret check on the finished file.
- **Read-only scripts.** `launch-check.mjs` makes only GET requests to the site you name, plus a TLS connection to read the certificate. Only the redirects of the address you give may lead to another host, because they decide the final address. The other requests (the `http://` address, robots.txt, the sitemap, `/favicon.ico` and the missing-page test) are not followed to another host; the row is then MANUAL and names the redirect target. Adding or removing `www.` counts as the same site. It does not fetch a sitemap that robots.txt lists on another host. `summarize.mjs` reads one local file and makes no network requests. Neither script sends data anywhere else.
- **No changes to production without your yes.** `wordpress-maintenance` takes and checks a backup first, works on staging first, and shows you the list of changes before it touches production. Destructive commands such as a database import need a separate yes each time. `site-launch-check` asks before it submits a test form, and never makes a payment or switches a payment gateway mode.
- **No invented numbers.** `monthly-report` uses only the numbers you give it. `speed-check` and `accessibility-quick-check` report measured values only.
- **Honest limits.** `accessibility-quick-check` is a quick check, not a full audit. It never claims that a site conforms to WCAG. `site-launch-check` flags missing legal pages but does not write legal text.

## Validation

Every skill is checked against the [Agent Skills specification](https://agentskills.io/specification) and the rules of this repository. Run the checks from a clone, with Node.js 22 or newer:

```bash
npm test                # unit tests for the scripts and validators
npm run validate        # checks every SKILL.md and the links in this README
npm run readme:check    # checks this README
```

`npm run validate` prints:

```text
ok    accessibility-quick-check
ok    agents-md-templates
ok    arabic-rtl-qa
ok    client-handover
ok    monthly-report
ok    site-launch-check
ok    speed-check
ok    wordpress-maintenance

8 of 8 skills valid
```

CI runs these checks on Ubuntu, Windows and macOS with Node.js 22 and 24. CI also runs `skills-ref`, the reference validator from the Agent Skills project, pinned to commit `83021e2be457a9b6679148719c1f6074f0ad975e`. To run it on your machine, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Bug reports, new checks and fixes are welcome. Every fact in a skill must be checked against current documentation, and every skill must end in a pass/fail output format. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you start, and see [CHANGELOG.md](CHANGELOG.md) for what changed.

For security problems, follow [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).

Made by [malik7mb7](https://malik7mb7.com/en/).
