# RTL QA checklist

Mark each line PASS, FAIL, WARN or MANUAL. FAIL means a native reader sees broken or wrong text, or a feature does not work.

## Markup

- [ ] `<html lang="ar" dir="rtl">` on every Arabic page (FAIL if missing).
- [ ] English pages of a bilingual site have `lang="en" dir="ltr"`; the language switcher links to the same page in the other language, not the home page.
- [ ] Blocks in the other language carry their own `lang` and `dir`.
- [ ] User-generated text (reviews, comments, names) uses `dir="auto"` or `<bdi>`.

## Layout and mirroring

- [ ] Logo, menu, and content start on the right; the reading flow runs right to left.
- [ ] Sidebars, drawers and off-canvas menus open from the correct side.
- [ ] Margins, padding and alignment are mirrored (no physical `left`/`right` leftovers: text stuck to the left, icons on the wrong side of labels, uneven gutters).
- [ ] Carousels slide in the reading direction and the first slide is on the right.
- [ ] Tables: first column on the right; numeric columns still readable.
- [ ] Nothing overflows sideways on a phone width (a common RTL bug from `left:` positioning).
- [ ] Third-party widgets (chat, cookie banner, maps, date picker, payment form, reviews) are in RTL or at least do not break the layout.

## Icons

- [ ] Direction icons are flipped: back/next arrows, breadcrumb and menu chevrons, pagination, send and reply.
- [ ] Non-direction icons are not flipped: logos, media play buttons, clocks and refresh arrows, checkmarks, icons with letters or digits.
- [ ] Progress bars and sliders fill from the right.

## Mixed-direction text

- [ ] Phone numbers display in the right order (`+962 6 000 0100`, not `0100 000 6 962+`) and use `tel:` links.
- [ ] Emails, URLs, usernames, product codes and SKUs display correctly inside Arabic sentences.
- [ ] Prices with currency symbols read correctly (`25 د.أ` or `JOD 25`, consistently).
- [ ] English brand names inside Arabic text keep trailing punctuation on the correct side.
- [ ] Numeric dates read in the right order. `10/12/2026` stays intact, but a date with hyphens after Arabic text (`التاريخ 10-12-2026`) shows as `2026-12-10`: wrap it in `<bdi>` or `<span dir="ltr">`, or use slashes.
- [ ] `<title>`, meta descriptions, and social previews read correctly in shares (WhatsApp, X, LinkedIn).

## Typography

- [ ] No `letter-spacing` on Arabic text.
- [ ] No italic on Arabic text.
- [ ] Body line height about 1.6 to 1.8; diacritics do not touch the line above.
- [ ] Body text size readable on a phone (usually 16 px or more for Arabic).
- [ ] The web font has Arabic glyphs; no fallback font appears mid-sentence (DevTools > Rendered Fonts).
- [ ] Arabic and Latin fonts look balanced in size and weight side by side.
- [ ] No `word-break: break-all` on Arabic text; no broken joins at line ends.
- [ ] Arabic punctuation used in Arabic text: `،` `؛` `؟`.
- [ ] Text inside images and banners is in Arabic, readable, and not mirrored.

## Numbers, dates, currency

- [ ] One digit set per page, as the client chose (Western or Arabic-Indic).
- [ ] Month names match the market (Levant: كانون الأول; Egypt and Gulf: ديسمبر; Morocco: دجنبر).
- [ ] Hijri dates, if shown, name the calendar and are labelled approximate for religious dates.
- [ ] Currency format and decimals match the currency (JOD, KWD, BHD, OMR have 3 decimals).
- [ ] Opening hours and the weekend match the country (Friday/Saturday in most; Saturday/Sunday in Morocco, Tunisia, Lebanon and the UAE).

## Forms

- [ ] Labels, help text and errors are in Arabic and aligned right.
- [ ] Email, phone, URL, password and card inputs are `dir="ltr"`.
- [ ] Phone, amount and code fields accept Arabic-Indic digits typed on Arabic keyboards.
- [ ] Name fields accept Arabic letters.
- [ ] Validation messages are in formal Arabic, not English or machine-translated text.
- [ ] Search finds words written with or without hamza on alef, with ى or ي, ة or ه, and with or without diacritics.

## SEO and sharing

- [ ] Reciprocal `hreflang` links (ar, en, and x-default where it applies).
- [ ] `og:locale` set (for example `ar_AR`) with `og:locale:alternate` for the other language.
- [ ] Slug style is consistent (all Arabic or all English/transliterated).
- [ ] Sitemap URLs are valid (percent-encoded if Arabic).

## Outside the page

- [ ] Order, booking and form emails are RTL in Gmail, Outlook and Apple Mail.
- [ ] PDFs (invoices, tickets) show joined Arabic letters running right to left.
- [ ] Browser tab title and bookmarks read correctly.
