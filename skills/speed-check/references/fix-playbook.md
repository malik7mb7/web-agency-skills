# Speed fix playbook

Each fix names the Lighthouse 13 audit that points to it. Older Lighthouse versions use different audit names for some of these (for example `render-blocking-resources` instead of `render-blocking-insight`).

## LCP (main content appears late)

Split LCP into its parts first (`lcp-breakdown-insight`): time to first byte, load delay, load duration, render delay. Fix the largest part.

| Cause | Evidence | Fix |
|---|---|---|
| Slow server response | TTFB over 800 ms; `document-latency-insight` | Turn on full-page caching (host cache, LiteSpeed Cache, WP Rocket, or a CDN that caches HTML); upgrade PHP to a supported version; find slow database queries (Query Monitor plugin on WordPress). |
| LCP image found late | `lcp-discovery-insight`; image set as CSS background or inserted by JavaScript or a slider | Use a real `<img>` in the HTML; never `loading="lazy"` on it; add `fetchpriority="high"`. For CSS backgrounds, add `<link rel="preload" as="image" href="..." fetchpriority="high">`. |
| LCP image too heavy | `image-delivery-insight`; hero over 200 KB | Serve AVIF or WebP; size it to the largest display width with `srcset` and `sizes`; compress (quality 70 to 80 is usually fine). |
| Render-blocking CSS and JS | `render-blocking-insight` | Inline critical CSS; load the rest without blocking; add `defer` to scripts that do not need to run before paint; remove unused plugin CSS and JS from pages that do not use them. |
| Web font delays text | `font-display-insight` | `font-display: swap`; self-host fonts; preload only the one or two files used above the fold; subset to the scripts you need. |
| Too many requests before LCP | `network-dependency-tree-insight` | Remove chains (CSS that imports CSS, fonts loaded from CSS loaded from JS); `preconnect` to the one or two third-party origins the page needs first. |

## INP and TBT (page reacts slowly)

| Cause | Evidence | Fix |
|---|---|---|
| Too much JavaScript | `bootup-time`, `mainthread-work-breakdown`, `unused-javascript` | Remove plugins and scripts the page does not use; load scripts only on pages that need them; replace JavaScript sliders and animations with CSS. |
| Third-party tags | `third-parties-insight` | List every tag with its owner. Remove dead ones (old pixels, unused heatmaps). Load chat widgets on interaction or after a delay. Move tags into Tag Manager with clear triggers. |
| Long tasks in your own code | Performance panel shows tasks over 50 ms on click | Break work into smaller pieces; give the browser a chance to paint first (`await scheduler.yield()` where supported, otherwise `setTimeout`); debounce input handlers. |
| Huge DOM | `dom-size-insight`; over about 1,500 elements | Simplify page-builder layouts; paginate long lists; avoid hidden mega menus with hundreds of links on mobile. |
| Layout thrashing | `forced-reflow-insight` | Read layout values (offsetHeight) before writing styles, not interleaved. |

## CLS (layout jumps)

| Cause | Evidence | Fix |
|---|---|---|
| Images without size | `unsized-images`, `cls-culprits-insight` | Add `width` and `height` attributes (or `aspect-ratio` in CSS) to every image and video. |
| Late banners and embeds | `cls-culprits-insight` names the element | Reserve space with `min-height`; show cookie banners as an overlay, not pushing content down. |
| Font swap shifts text | `cls-culprits-insight` mentions a web font | Use a fallback font with matching metrics (`size-adjust`, `ascent-override` in `@font-face`), or preload the font. |
| Content injected above existing content | ads, "free shipping" bars added by JS | Render it in the HTML from the start, or place it below the fold. |

## WordPress specifics

- Check plugins first: `wp plugin list --status=active --fields=name,version` and ask which ones each page needs. Page builders, sliders, and social feeds are common causes.
- One caching plugin only. Two caching or optimisation plugins fight each other.
- Images: a plugin or the host that converts to WebP or AVIF and serves `srcset`. WordPress adds `loading="lazy"` to images automatically, tries to leave out the first large image, and since version 6.3 adds `fetchpriority="high"` to the image it guesses is the LCP. Themes, sliders and page builders often defeat these guesses, so check the LCP image's actual HTML.
- WooCommerce: cart fragments (`wc-cart-fragments`) run an AJAX request on every page in older setups. Keep it only where a live mini-cart needs it.
- Use a staging copy for risky changes and check the site visually after each one.

## Not worth doing now (usually)

- Chasing a lab score of 100. Aim for passing field data.
- Minifying already small files (savings under 50 ms).
- Swapping hosts before fixing caching and images, unless TTFB stays over 800 ms with caching on.
