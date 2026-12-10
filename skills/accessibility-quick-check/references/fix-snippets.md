# Fix snippets

Short, correct patterns for the issues found most often on agency sites.

## Skip link (2.4.1)

```html
<a class="skip-link" href="#main">Skip to content</a>
...
<main id="main" tabindex="-1">...</main>
```

```css
.skip-link { position: absolute; inset-inline-start: 1rem; top: -100px; }
.skip-link:focus { top: 1rem; }
```

## Visible focus (2.4.7) that is not hidden (2.4.11)

```css
:focus-visible { outline: 3px solid #1a56db; outline-offset: 2px; }
/* Keep focused items clear of a sticky header of 80px */
html { scroll-padding-top: 96px; }
```

Never `outline: none` without a replacement.

## Menu with submenus (2.1.1, 4.1.2)

```html
<nav aria-label="Main">
  <ul>
    <li>
      <button type="button" aria-expanded="false" aria-controls="sub-services">Services</button>
      <ul id="sub-services" hidden>
        <li><a href="/services/design/">Design</a></li>
      </ul>
    </li>
  </ul>
</nav>
```

```js
for (const btn of document.querySelectorAll("nav button[aria-controls]")) {
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    document.getElementById(btn.getAttribute("aria-controls")).hidden = open;
  });
}
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  for (const btn of document.querySelectorAll('nav button[aria-expanded="true"]')) {
    btn.setAttribute("aria-expanded", "false");
    document.getElementById(btn.getAttribute("aria-controls")).hidden = true;
    btn.focus();
  }
});
```

## Icon-only button (1.1.1, 4.1.2)

```html
<button type="button" aria-label="Open cart">
  <svg aria-hidden="true" focusable="false">...</svg>
</button>
```

## Form field with error (1.3.1, 3.3.1, 3.3.3)

```html
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="email" required
       aria-invalid="true" aria-describedby="email-error">
<p id="email-error">Enter an email address like name@example.com.</p>
```

Move focus to the first field with an error after a failed submit, or show an error summary at the top with links to each field.

## Status message (4.1.3)

```html
<div role="status" aria-live="polite" id="form-status"></div>
```

Set its text after an AJAX submit ("Thank you, your message was sent."). Screen readers announce it without moving focus.

## Target size (2.5.8)

```css
.social-links a, .pagination a, .icon-button { min-width: 24px; min-height: 24px; }
/* Better for touch: 44px */
```

## Decorative vs informative images (1.1.1)

```html
<img src="divider.svg" alt="">
<img src="team.jpg" alt="Our five designers at the Amman studio">
<a href="/"><img src="logo.svg" alt="Cedar Dental Clinic, home"></a>
```

## Reduced motion (supports 2.2.2 and comfort)

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}
```

## WordPress notes

- Use the theme's skip link and focus styles; many block themes have them, many page-builder themes remove them.
- Contact Form 7, Gravity Forms and WPForms each have accessibility settings; check that error messages are tied to fields.
- Alt text lives in the Media Library per image, and in each Image block. Fix it in both.
