# RTL fix snippets

## Root and language blocks

```html
<html lang="ar" dir="rtl">
...
<p>اسم المنتج: <span lang="en" dir="ltr">iPhone 16 Pro</span></p>
<blockquote lang="en" dir="ltr">An English testimonial.</blockquote>
```

## Phone, email, URL, code inside Arabic text

```html
<p>اتصل بنا على <a href="tel:+96260000100" dir="ltr">+962 6 000 0100</a></p>
<p>البريد: <a href="mailto:info@example.com" dir="ltr">info@example.com</a></p>
<p>رقم الطلب: <bdi>WC-10482</bdi></p>
<p>كتب <bdi>Sarah_92</bdi> تعليقاً.</p>
```

## Plain text (title, meta, SMS, JSON)

```js
const FSI = "\u2068", PDI = "\u2069"; // first strong isolate, pop directional isolate
const title = `طلبك ${FSI}#WC-10482${PDI} في الطريق`;
```

## Arabic typography

```css
:lang(ar) {
  font-family: "IBM Plex Sans Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma, "Geeza Pro", sans-serif;
  line-height: 1.7;
  letter-spacing: normal;
  word-break: normal;
}
:lang(ar) :is(h1, h2, h3) { line-height: 1.4; letter-spacing: normal; }
:lang(ar) :is(em, i, cite) { font-style: normal; }
:lang(ar) strong { font-weight: 700; }
.button, .eyebrow, .nav a { letter-spacing: 0.05em; }
:lang(ar) :is(.button, .eyebrow, .nav a) { letter-spacing: normal; }
```

## Logical properties instead of left and right

```css
/* Before */
.card { margin-left: 1rem; padding-right: 2rem; text-align: left; border-left: 4px solid; }
.badge { position: absolute; top: 0; right: 0; }

/* After: works in both directions */
.card { margin-inline-start: 1rem; padding-inline-end: 2rem; text-align: start; border-inline-start: 4px solid; }
.badge { position: absolute; inset-block-start: 0; inset-inline-end: 0; }
```

Things logical properties do not cover need a direction override:

```css
.slide-in { transform: translateX(-100%); }
:dir(rtl) .slide-in { transform: translateX(100%); }
.hero { background-position: left center; }
:dir(rtl) .hero { background-position: right center; }
```

## Flipping direction icons only

```css
:dir(rtl) .icon-arrow, :dir(rtl) .icon-chevron, :dir(rtl) .breadcrumb-sep { transform: scaleX(-1); }
```

Mark icons with a class by meaning (`icon-arrow`), not by file name, so play buttons and logos are never caught.

## Form inputs

```html
<label for="phone">رقم الهاتف</label>
<input id="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align: right">

<label for="email">البريد الإلكتروني</label>
<input id="email" type="email" autocomplete="email" dir="ltr" style="text-align: right">

<label for="review">رأيك</label>
<textarea id="review" dir="auto"></textarea>
```

Convert digits before validating:

```js
const toWesternDigits = (s) => s
  .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
toWesternDigits("٠٧٩٠٠٠٠١٠٠"); // "0790000100"
```

```php
function to_western_digits(string $s): string {
    return strtr($s, [
        '٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9',
        '۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9',
    ]);
}
```

## Digits on purpose

```js
new Intl.NumberFormat("ar-JO-u-nu-latn").format(1234.5);   // "1,234.5"
new Intl.NumberFormat("ar-JO-u-nu-arab").format(1234.5);   // "١٬٢٣٤٫٥"
new Intl.DateTimeFormat("ar-JO-u-nu-latn", { dateStyle: "long", timeZone: "UTC" }).format(new Date("2026-12-10")); // "10 كانون الأول 2026"
```

## hreflang pair

```html
<!-- On https://example.com/ar/services/ AND on https://example.com/en/services/ -->
<link rel="alternate" hreflang="ar" href="https://example.com/ar/services/">
<link rel="alternate" hreflang="en" href="https://example.com/en/services/">
<link rel="alternate" hreflang="x-default" href="https://example.com/en/services/">
```

## WordPress

- Put RTL rules in the theme's `rtl.css`; WordPress loads it automatically for RTL languages.
- For a stylesheet registered by a plugin or theme: `wp_style_add_data( 'my-style', 'rtl', 'replace' );`. WordPress then loads `<file>-rtl.css` instead of `<file>.css`, from the same folder (for `css/main.css`, it loads `css/main-rtl.css`). The name comes from the file, not from the handle.
- In PHP templates: `<?php if ( is_rtl() ) : ?> ... <?php endif; ?>`.

## Email templates

```html
<table role="presentation" dir="rtl" width="100%" style="direction: rtl; text-align: right;">
  <tr><td dir="rtl" style="direction: rtl; text-align: right; font-family: Tahoma, Arial, sans-serif;">شكراً لطلبك.</td></tr>
</table>
```
