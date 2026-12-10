# Changelog

All notable changes to web-agency-skills are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Eight agent skills: `site-launch-check`, `client-handover`, `monthly-report`, `speed-check`, `accessibility-quick-check`, `arabic-rtl-qa`, `wordpress-maintenance` and `agents-md-templates`.
- `launch-check.mjs`: automated pre-launch checks for one URL, with a pass/fail table and exit codes.
- `summarize.mjs`: speed summary from a Lighthouse report or a PageSpeed Insights response.
- AGENTS.md templates for WordPress, WooCommerce, Laravel and static sites.
- `validate-skills.mjs`: zero-dependency check of every SKILL.md against the Agent Skills specification; CI also runs the reference validator `skills-ref`.
