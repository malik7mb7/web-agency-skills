# RTL and Arabic rules

The facts behind the checklist. When a fix you find elsewhere contradicts these, these win.

## Direction and language

- Set both on the root: `<html lang="ar" dir="rtl">`. `lang` picks fonts, hyphenation, screen reader voice and quote marks; `dir` sets the base direction. One without the other is a bug.
- A block in another language gets its own `lang` (and `dir` if the direction differs): `<p lang="en" dir="ltr">`.
- In HTML, an element with a `dir` attribute is isolated from the text around it (`unicode-bidi: isolate`). That is why `<span dir="ltr">` fixes phone numbers. `<bdi>` isolates too, and guesses the direction from its content.
- Use `dir="auto"` for text whose language you do not know in advance: user names, comments, reviews, search boxes, chat.
- Where you cannot use markup (`<title>`, meta descriptions, SMS, push notifications, email subjects, plain-text emails, JSON for apps), use Unicode isolates: FSI `U+2068` (first strong), LRI `U+2066` (left-to-right), RLI `U+2067` (right-to-left), closed by PDI `U+2069`. The older marks LRM `U+200E` and RLM `U+200F` also work for one boundary. All are invisible, so they also break naive string comparison and tests.

## How mixed text behaves

- Digits are always displayed left to right, even in Arabic text. The browser does this. Never reverse digits by hand.
- Brackets and similar paired characters are mirrored automatically in RTL text. Do not swap `(` and `)` by hand.
- Spaces and punctuation such as `+` and `!` between runs take the direction of the paragraph. Numbers count as right-to-left for the characters around them. Separators inside a number behave differently: `/`, `,`, `.` and `:` between two digits keep the number in one piece, while `-` only does so when no Arabic letter comes before the number. This is why, in an RTL paragraph:
  - `+962 6 000 0100` displays as `0100 000 6 962+` (each number group becomes its own run, ordered right to left),
  - an English sentence like `Hello!` displays as `!Hello`,
  - `10/12/2026` stays as written, but `10-12-2026` after Arabic text (for example `التاريخ 10-12-2026`) displays as `2026-12-10`.
  Isolating the snippet with `dir="ltr"` or `<bdi>` fixes all three.
- Arabic punctuation has its own characters: comma `،` (U+060C), semicolon `؛` (U+061B), question mark `؟` (U+061F), percent `٪` (U+066A, with Arabic-Indic digits). Guillemets «» are common quote marks.

## Layout

- Flexbox, grid, inline content, and tables follow `dir` automatically. Do not add `flex-direction: row-reverse` for RTL: it flips twice.
- Physical properties do not flip: `margin-left`, `padding-right`, `left:`, `right:`, `float: left`, `text-align: left`, `border-left`, `background-position: left`, `transform: translateX()`, `box-shadow` offsets, gradients `to right`. Replace them with logical properties (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `float: inline-start`, `text-align: start`, `border-inline-start`) or add an RTL override.
- `[dir="rtl"] .x` matches inside an element that has the attribute. `:dir(rtl)` matches the computed direction and works in all current major browsers.
- In RTL, the horizontal scroll position starts at 0 and goes negative. Carousels and scroll scripts need their RTL option (for example `dir="rtl"` on Swiper's container, `rtl: true` in Slick).
- Bootstrap 5 ships `bootstrap.rtl.min.css`. Tailwind has `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*` and the `rtl:` variant. WordPress loads a theme's `rtl.css` automatically when the site language is RTL, and `is_rtl()` tells PHP the direction.

## Icons

Flip icons that show **direction along the reading line**. Keep icons that show **real-world objects, time, or media**.

| Flip in RTL | Do not flip |
|---|---|
| Back and forward arrows, "next" and "previous" | Logos and brand marks |
| Chevrons in breadcrumbs, menus, accordions that point sideways | Play, pause, fast-forward, rewind (they follow tape direction) |
| Carousel and pagination arrows | Clocks and circular "refresh" arrows that show clockwise time |
| Send, reply and forward (email) | Checkmarks |
| Text alignment, indent and list icons | Icons that contain Latin letters or digits |
| Progress bars, sliders, steppers (fill from the right) | Photos and illustrations of real objects |

Flip with CSS so one icon file serves both directions: `:dir(rtl) .icon-flip { transform: scaleX(-1); }`. Check every flipped icon by eye; a flipped icon with a letter or number inside reads wrong.

## Arabic typography

- **No letter spacing on Arabic.** Arabic letters join. Browsers handle `letter-spacing` on Arabic differently: some leave gaps that break the joins, some ignore it. Either way, set `letter-spacing: normal` for Arabic text. Headings and buttons styled with letter spacing for English are the usual cause.
- **No italic.** Arabic has no true italic; browsers draw a fake slant that looks wrong. Use weight or colour for emphasis: `:lang(ar) em, :lang(ar) i { font-style: normal; }`.
- **More line height.** Arabic has tall letters, deep descenders and optional diacritics (harakat). Body text usually needs a line height of about 1.6 to 1.8; headings about 1.3 to 1.5. Check text with diacritics: marks must not touch the line above.
- **Size.** In many fonts Arabic looks smaller than Latin at the same `font-size`. Body text below 16 px is often hard to read; test on a phone.
- **No forced word breaks.** `word-break: break-all` splits Arabic words and their joins. Use `overflow-wrap: anywhere` only on long URLs or codes.
- **Justified text.** Browsers justify Arabic by stretching spaces, not with kashida (letter extension), which leaves gaps on narrow screens. Prefer `text-align: start` for body text on the web.
- **Tatweel** (`ـ`, U+0640) is not a spacing tool. Strip it in search and slugs.
- **Fonts that contain Arabic.** If the brand font has no Arabic glyphs, the browser falls back to a system font, sometimes mid-sentence. Check DevTools > Computed > Rendered Fonts. Common well-made web fonts: Noto Naskh Arabic and Noto Sans Arabic, IBM Plex Sans Arabic, Cairo, Tajawal, Almarai, Readex Pro, Noto Kufi Arabic (headings), Amiri (classical texts). Quranic text needs a font made for it.
- **Fallback stack.** End the stack with fonts that have Arabic on each platform, for example `"Noto Sans Arabic", "Segoe UI", Tahoma, "Geeza Pro", sans-serif`.

## Digits, numbers and dates

- Two digit sets are in use: Western `0123456789` and Arabic-Indic `٠١٢٣٤٥٦٧٨٩` (U+0660 to U+0669). Persian and Urdu use Extended Arabic-Indic `۰۱۲۳۴۵۶۷۸۹` (U+06F0 to U+06F9); do not mix them with Arabic. Use one set per page, as the client chooses.
- `Intl` output depends on the locale and on the ICU/CLDR data in the browser or Node.js. Real output from Node.js 24 (ICU 78.3, CLDR 48) for `new Intl.NumberFormat(locale).format(1234567.89)`:

  | Locale | Output |
  |---|---|
  | `ar` | 1,234,567.89 |
  | `ar-JO`, `ar-SA`, `ar-EG` | ١٬٢٣٤٬٥٦٧٫٨٩ |
  | `ar-AE` | 1,234,567.89 |
  | `ar-MA` | 1.234.567,89 |
  | `ar-JO-u-nu-latn` | 1,234,567.89 |

  So always pick the digits on purpose with the `-u-nu-latn` or `-u-nu-arab` extension, and test on the real target browsers. In PHP: `new NumberFormatter('ar_JO@numbers=latn', NumberFormatter::DECIMAL)`.
- Arabic-Indic numbers use `٫` (U+066B) as the decimal separator and `٬` (U+066C) for thousands.
- `new Intl.NumberFormat("ar-JO", { style: "currency", currency: "JOD" }).format(12.5)` gives `"\u200F١٢٫٥٠٠\u00A0د.أ.\u200F"` (written here as a JavaScript string with escapes): invisible RLM marks (`\u200F`) around it, a no-break space (`\u00A0`) before the symbol, and three decimals (the dinar has 1000 fils). Tests that compare strings must expect the marks.
- Month names differ by region. Levant (Jordan, Palestine, Syria, Lebanon, Iraq): كانون الثاني، شباط، آذار … كانون الأول. Egypt and the Gulf: يناير، فبراير، مارس … ديسمبر. Morocco: يناير، فبراير … دجنبر. `new Intl.DateTimeFormat("ar-JO", { dateStyle: "long", timeZone: "UTC" }).format(new Date("2026-12-10"))` gives «١٠ كانون الأول ٢٠٢٦»; `ar-MA` gives «10 دجنبر 2026». Without `timeZone`, the same date shows as the 9th for anyone west of UTC.
- Hijri dates: `new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn", { dateStyle: "long", timeZone: "UTC" }).format(new Date("2026-12-10"))` gives «1 رجب 1448 هـ». Umm al-Qura is Saudi Arabia's official calendar; other countries may differ by a day for religious dates, so label them as approximate.
- The weekend is Friday and Saturday in most Arab countries. Saturday and Sunday is the weekend in Morocco, Tunisia and Lebanon, and in the UAE since 2022. Booking calendars and "next working day" logic must follow the client's country.

## Forms

- Inputs for email, URL, password, phone, card numbers and codes: `dir="ltr"`. Align them to match the form (often `text-align: right` in RTL forms) so the layout stays tidy.
- Phone fields: `type="tel" inputmode="tel" autocomplete="tel"`.
- Accept what Arabic keyboards type: convert Arabic-Indic and Extended Arabic-Indic digits to Western digits before validating phone numbers, amounts and codes.
- Name fields must accept Arabic letters. A pattern like `[A-Za-z ]+` rejects real Arabic names.
- Search must match the ways Arabic is written: normalise أ إ آ to ا, ى to ي, ة to ه (for matching only), and remove diacritics and tatweel before comparing.

## SEO and sharing

- `hreflang` links must be reciprocal: the Arabic page lists the English one and the English page lists the Arabic one, each with a self-reference, plus `x-default` where it applies.
- `og:locale` uses Facebook's codes, for example `ar_AR`; add `og:locale:alternate` for the other language.
- Arabic slugs work for search but become long percent-encoded strings when copied (`/%D8%AE%D8%AF%D9%85%D8%A7%D8%AA`). Many sites use short English or transliterated slugs. It is the client's choice; make it consistent.

## Emails and PDFs

- Many email clients ignore `dir` on `<html>` or `<body>`. Put `dir="rtl"` and `text-align: right` on each table or cell of the email template.
- In PDFs (invoices, tickets), check that Arabic letters join and run right to left. Some PDF libraries do not shape Arabic without extra setup; mPDF and TCPDF support it.
