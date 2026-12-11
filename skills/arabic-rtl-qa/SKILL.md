---
name: arabic-rtl-qa
description: Checks an Arabic or other right-to-left website for direction and language markup, layout mirroring, which icons should and should not flip, mixed Arabic and Latin text such as phone numbers, emails and prices, Arabic fonts, line height and letter spacing, digits, dates and the Hijri calendar, forms, and SEO tags. Outputs a pass/fail table with concrete CSS and HTML fixes. Use when the user builds or reviews an Arabic, bilingual Arabic/English, Persian, Urdu or Hebrew site, asks for RTL QA, or reports broken Arabic text, reversed numbers or wrong alignment.
license: MIT
metadata:
  author: malik7mb7
  version: "0.1.0"
---

# Arabic and RTL QA

Check that an Arabic (or other right-to-left) site reads naturally to a native reader. Most of the checks also apply to Persian, Urdu and Hebrew; the typography and digit checks are Arabic-script specific.

Read [references/rtl-rules.md](references/rtl-rules.md) before judging anything. Many "fixes" found online are wrong (for example adding `letter-spacing` or flipping every icon).

## Inputs

- URLs of: home, a content page, a listing, a form, and checkout if any. For bilingual sites, the same pages in both languages.
- The target market (for example Jordan, Saudi Arabia, the UAE, Egypt, Morocco). It decides the expected digits, month names and currency format.
- Whether the client wants Western digits (0-9) or Arabic-Indic digits (٠-٩). If unknown, ask; do not assume.

## Step 1: markup checks (fast, scriptable)

```sh
curl -s https://example.com/ar/ | grep -io '<html[^>]*>'                  # expect lang="ar" dir="rtl"
curl -s https://example.com/ar/ | grep -Eio 'hreflang="[^"]+"[^>]*>' | sort -u
curl -s https://example.com/ar/ | grep -Eo '(margin|padding)-(left|right)|text-align: ?(left|right)|float: ?(left|right)' | sort | uniq -c
curl -s https://example.com/ar/ | grep -Eo 'letter-spacing:[^;"]+' | sort | uniq -c
```

In the browser console, list text elements with letter spacing on Arabic text:

```js
[...document.querySelectorAll("body *")].filter(e => /[؀-ۿ]/.test(e.textContent) && e.children.length === 0 && getComputedStyle(e).letterSpacing !== "normal" && parseFloat(getComputedStyle(e).letterSpacing) !== 0).map(e => [e.tagName, e.className, getComputedStyle(e).letterSpacing])
```

## Step 2: visual checks

Open each page on a phone width and a desktop width. Work through [references/rtl-checklist.md](references/rtl-checklist.md): layout and mirroring, icons, mixed-direction text, typography, numbers and dates, forms, and SEO.

Pay most attention to the places that break most often:

1. Phone numbers, emails, prices with currency, and product codes inside Arabic sentences.
2. Arrows and chevrons in sliders, breadcrumbs, "next" buttons and pagination.
3. Third-party widgets: maps, chat, cookie banners, payment forms, date pickers.
4. Text in images and banners (often left in English or mirrored by mistake).
5. Emails sent by the site (order and form emails) and PDFs (invoices).

## Step 3: report

Output exactly this format:

```markdown
## Arabic/RTL QA: https://example.com/ar/ (2026-12-10)

Market: Jordan. Digits: Western (0-9), as the client asked.

| # | Result | Area | Where | Issue | Fix |
|---|---|---|---|---|---|
| 1 | FAIL | Mixed text | Footer phone | "+962 6 000 0100" shows as "0100 000 6 962+" | Wrap in `<bdi dir="ltr">` or `<span dir="ltr">`, and use `<a href="tel:+96260000100">` |
| 2 | FAIL | Typography | Headings | `letter-spacing: 2px` breaks the joins between Arabic letters | Set `letter-spacing: normal` for `:lang(ar)` |
| 3 | PASS | Markup | All pages | `<html lang="ar" dir="rtl">` | |

**Summary:** 2 fail, 0 warn. Fix the FAIL rows before launch.
```

- Result is PASS, FAIL, WARN or MANUAL.
- Quote the visible text exactly as the reader sees it, and the expected text.
- Every fix is a concrete HTML, CSS or settings change. See [references/fix-snippets.md](references/fix-snippets.md).
- For copy problems (machine-translated or dialect text where formal Arabic is expected), mark WARN and quote the line; suggest the client's translator reviews it. Do not rewrite marketing copy unless asked.
