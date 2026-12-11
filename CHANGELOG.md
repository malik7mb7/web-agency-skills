# Changelog

All notable changes to web-agency-skills are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-11

### Added

- Eight agent skills: `site-launch-check`, `client-handover`, `monthly-report`, `speed-check`, `accessibility-quick-check`, `arabic-rtl-qa`, `wordpress-maintenance` and `agents-md-templates`.
- `launch-check.mjs`: automated pre-launch checks for one URL, with a pass/fail table and exit codes.
- `summarize.mjs`: speed summary from a Lighthouse report or a PageSpeed Insights response.
- AGENTS.md templates for WordPress, WooCommerce, Laravel and static sites.
- `validate-skills.mjs`: zero-dependency check of every SKILL.md against the Agent Skills specification; CI also runs the reference validator `skills-ref`.
- `launch-check.mjs` does not follow a redirect of the robots.txt, sitemap, icon, missing-page or `http://` request to another host; the row is MANUAL and names the target.
- `launch-check.mjs` reads gzipped sitemaps (`.xml.gz`) and a `<meta name="googlebot">` noindex.
- Invisible direction marks in the RTL references are written as `\u` escapes; a test keeps every file free of them.
- CI also runs on macOS.
