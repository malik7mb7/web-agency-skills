---
name: accessibility-quick-check
description: Runs a quick WCAG 2.2 level AA accessibility pass on a website's key templates (home, a content page, a listing, a form, checkout) using automated tools plus the manual keyboard, zoom, contrast and screen reader checks that tools miss, and reports each issue with its WCAG criterion, where it is, severity and a concrete code fix. Use when the user asks for an accessibility check, a WCAG or a11y review, ADA or European Accessibility Act readiness, or a pre-launch accessibility pass.
license: MIT
compatibility: Automated part needs Chrome and Node.js (Lighthouse) or a browser extension such as axe DevTools or WAVE. Manual part needs a keyboard and ideally a screen reader (NVDA on Windows, VoiceOver on macOS or iOS).
metadata:
  author: malik7mb7
  version: "0.1.0"
---

# Accessibility quick check (WCAG 2.2 AA)

A fast, honest pass over the templates that matter. It finds the common, high-impact barriers and gives fixes. It is **not** a full audit and never supports a claim that a site "is WCAG compliant". Say this in the report.

## Step 1: pick the templates

Ask the user for one URL of each that exists: home, a typical content page, a listing (blog, products, services), the main form (contact, booking, sign-up), and the shop flow (product, cart, checkout). Templates repeat, so five to eight pages cover most of a site.

## Step 2: automated scan

Run one of these on each URL:

```sh
npx lighthouse https://example.com/contact/ --only-categories=accessibility --output=json --output-path=./a11y-contact.json --chrome-flags="--headless=new"
```

Or open the page with the axe DevTools or WAVE browser extension. Record each failing rule with the element it points at.

Automated tools find only part of the real problems (missing alt text, low contrast, missing labels, ARIA errors). A clean automated result does not mean the page is accessible. Always do Step 3.

## Step 3: manual checks

Work through [references/wcag22-checklist.md](references/wcag22-checklist.md) on each template. The ones tools never catch, and that block people most often:

1. **Keyboard only.** Unplug the mouse. Tab through the page: every link, button, menu, form field, modal and slider must be reachable, usable with Enter, Space, arrows and Escape, in a logical order, with a visible focus outline. No keyboard traps.
2. **Focus not hidden.** A sticky header or cookie banner must not cover the focused element (2.4.11, new in 2.2).
3. **Zoom and reflow.** Zoom the browser to 200%, then set the window to 320 CSS px wide (or zoom to 400%). Text must stay readable, with no sideways scrolling and nothing cut off.
4. **Forms.** Every field has a visible label tied to it, required fields are announced, errors are shown in text next to the field and say how to fix them.
5. **Screen reader spot check.** With NVDA or VoiceOver, check the page title, the headings list, landmark regions, image descriptions, button names, and that form errors are read out.
6. **Target size.** Tap targets are at least 24 × 24 CSS px, or have enough space around them (2.5.8, new in 2.2).
7. **Motion and media.** Carousels and auto-playing video can be paused; videos have captions.

## Step 4: report

Output exactly this format:

```markdown
## Accessibility quick check: example.com (WCAG 2.2 AA, 2026-12-10)

Pages checked: /, /services/, /contact/. Tools: Lighthouse 13 (axe-core), keyboard, NVDA 2025 with Firefox.
This is a quick check, not a full audit. It does not confirm WCAG conformance.

| # | Severity | WCAG | Where | Issue | Fix |
|---|---|---|---|---|---|
| 1 | Blocker | 2.1.1 Keyboard (A) | Header menu, all pages | Submenus open on hover only; keyboard users cannot reach them | Make the parent a `<button aria-expanded="false">` that toggles the submenu on Enter/Space |
| 2 | Serious | 1.4.3 Contrast (AA) | Footer links | #9a9a9a on #ffffff is 2.8:1, needs 4.5:1 | Use #6b6b6b or darker (5.3:1) |

**Summary:** 1 blocker, 1 serious, 0 moderate. Fix blockers before launch.
```

- **Severity:** Blocker (someone cannot complete a task), Serious (a task is hard, or many pages are affected), Moderate (annoying or confusing).
- Each row names one WCAG success criterion with its number, name and level.
- Group repeated issues: one row per template element ("Product card image, all listing pages"), not one row per page.
- Fixes are concrete code or settings, not "improve accessibility". See [references/fix-snippets.md](references/fix-snippets.md).
- Contrast numbers must be measured (DevTools color picker, axe, or the WebAIM contrast checker), not guessed.

## Context for the client

- WCAG 2.2 became a W3C Recommendation in October 2023 and adds nine success criteria to 2.1 (six at level A or AA).
- The European Accessibility Act has applied since 28 June 2025 to many products and services sold to consumers in the EU, including online shops; micro-enterprises that provide services are exempt. Its technical standard (EN 301 549) points to WCAG 2.1 AA in the current version (check the version in force for the client's case).
- Do not give legal advice. Tell the user which rules may apply and suggest they confirm with a specialist.

For Arabic or other right-to-left sites, also run the `arabic-rtl-qa` skill.
