# WCAG 2.2 AA quick checklist

Grouped by what you look at. Each line names the success criterion (SC) and level. "Tool" means automated tools usually catch it; "Manual" means a person must check.

## Page basics

| Check | SC | How |
|---|---|---|
| Page has a unique, descriptive `<title>` | 2.4.2 Page Titled (A) | Tool + manual |
| `<html lang>` matches the page language; parts in another language have their own `lang` | 3.1.1 (A), 3.1.2 (AA) | Tool + manual |
| One `<h1>`; headings in order, used for structure, not for size | 1.3.1 Info and Relationships (A), 2.4.6 Headings and Labels (AA) | Manual (screen reader headings list) |
| Landmarks: `<header>`, `<nav>`, `<main>`, `<footer>` | 1.3.1 (A) | Manual |
| "Skip to content" link, first in tab order, visible on focus | 2.4.1 Bypass Blocks (A) | Manual |
| Help (contact link, chat, phone) is in the same place on every page | 3.2.6 Consistent Help (A, new in 2.2) | Manual |

## Images and media

| Check | SC | How |
|---|---|---|
| Informative images have `alt` that says what matters; decorative ones have `alt=""` | 1.1.1 Non-text Content (A) | Tool finds missing alt; manual judges quality |
| Icon-only buttons and links have an accessible name | 1.1.1 (A), 4.1.2 Name, Role, Value (A) | Tool |
| Text in images is avoided (except logos) | 1.4.5 Images of Text (AA) | Manual |
| Audio-only content has a transcript | 1.2.1 Audio-only and Video-only (A) | Manual |
| Videos have captions; visual information that matters is also described in audio | 1.2.2 Captions (A), 1.2.5 Audio Description (AA) | Manual |
| Moving content (carousels, auto video) longer than 5 seconds can be paused | 2.2.2 Pause, Stop, Hide (A) | Manual |
| Nothing flashes more than 3 times a second | 2.3.1 (A) | Manual |

## Colour and text

| Check | SC | How |
|---|---|---|
| Text contrast at least 4.5:1; large text (24 px, or 18.66 px bold) at least 3:1 | 1.4.3 Contrast (Minimum) (AA) | Tool (not over images) + manual |
| Borders of inputs, focus outlines, icons that carry meaning: at least 3:1 | 1.4.11 Non-text Contrast (AA) | Manual |
| Colour is not the only way to show meaning (errors, required, links in text) | 1.4.1 Use of Color (A) | Manual |
| Page works at 200% zoom with no loss | 1.4.4 Resize Text (AA) | Manual |
| At 320 CSS px wide, no sideways scrolling (except tables, maps) | 1.4.10 Reflow (AA) | Manual |
| Text spacing can be increased without content being cut off | 1.4.12 Text Spacing (AA) | Manual (text-spacing bookmarklet) |
| Content shown on hover or focus can be dismissed (Escape) and hovered | 1.4.13 (AA) | Manual |

## Keyboard and focus

| Check | SC | How |
|---|---|---|
| Everything works with the keyboard | 2.1.1 Keyboard (A) | Manual |
| No keyboard trap (including modals and embedded maps) | 2.1.2 No Keyboard Trap (A) | Manual |
| Focus order follows the visual order | 2.4.3 Focus Order (A) | Manual |
| Focus is always visible | 2.4.7 Focus Visible (AA) | Manual |
| Focused element is not fully hidden by sticky headers, footers or banners | 2.4.11 Focus Not Obscured (Minimum) (AA, new in 2.2) | Manual |
| Modals move focus inside, keep it there, and return it on close | 2.4.3 (A) | Manual |
| Link text makes sense in context (no lone "click here" or "read more" without context) | 2.4.4 Link Purpose (A) | Manual |

## Pointer and touch

| Check | SC | How |
|---|---|---|
| Targets at least 24 × 24 CSS px, or spaced so a 24 px circle around each does not overlap another | 2.5.8 Target Size (Minimum) (AA, new in 2.2) | Manual |
| Anything done by dragging (sliders, sortable lists, maps) also works with single taps or clicks | 2.5.7 Dragging Movements (AA, new in 2.2) | Manual |
| Visible label text is part of the accessible name | 2.5.3 Label in Name (A) | Tool + manual |

## Forms

| Check | SC | How |
|---|---|---|
| Every field has a visible label tied with `for`/`id` (placeholder is not a label) | 1.3.1 (A), 3.3.2 Labels or Instructions (A) | Tool + manual |
| Personal-data fields use `autocomplete` (name, email, tel, street-address) | 1.3.5 Identify Input Purpose (AA) | Manual |
| Errors are described in text next to the field and announced | 3.3.1 Error Identification (A), 4.1.3 Status Messages (AA) | Manual |
| Error messages say how to fix the problem | 3.3.3 Error Suggestion (AA) | Manual |
| Checkout and legal or money submissions can be reviewed or corrected before final submit | 3.3.4 Error Prevention (AA) | Manual |
| Information already given in the same process is filled in or selectable, not asked again | 3.3.7 Redundant Entry (A, new in 2.2) | Manual |
| Login does not need a cognitive test (remembering, transcribing, puzzles) unless there is an alternative; paste into password fields is allowed | 3.3.8 Accessible Authentication (Minimum) (AA, new in 2.2) | Manual |
| Changing a field does not submit the form or move the page unexpectedly | 3.2.2 On Input (A) | Manual |

## Custom components

| Check | SC | How |
|---|---|---|
| Menus, tabs, accordions, sliders expose role, name and state (`aria-expanded`, `aria-selected`) | 4.1.2 Name, Role, Value (A) | Tool for errors + manual |
| Prefer native elements (`<button>`, `<a href>`, `<details>`) over `<div onclick>` | 4.1.2 (A) | Manual |
| Time limits can be turned off or extended (session timeouts, booking holds) | 2.2.1 Timing Adjustable (A) | Manual |
