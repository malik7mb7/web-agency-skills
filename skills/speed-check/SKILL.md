---
name: speed-check
description: Reviews a website's speed from Lighthouse or PageSpeed Insights results, separating real-visitor Core Web Vitals (LCP, INP, CLS) from lab numbers, and lists the top fixes in order of impact with exact steps for common stacks such as WordPress. Use when the user asks why a site is slow, wants a Core Web Vitals or PageSpeed review, shares a Lighthouse report, or needs speed fixes before launch or for a monthly report.
license: MIT
compatibility: The summarizer needs Node.js 22 or later. Running Lighthouse locally needs Chrome; the PageSpeed Insights API needs network access and works best with a free API key.
metadata:
  author: malik7mb7
  version: "0.1.0"
---

# Speed check

Find out how fast the site is for real visitors, why, and which few fixes matter most. Fix order is by expected impact, not by how many audits fail.

## Step 1: get the data

Use one of these, in this order of preference:

1. **PageSpeed Insights API** (real-visitor field data plus a Lighthouse lab run):

   ```sh
   curl -s "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=https%3A%2F%2Fexample.com%2F&strategy=mobile&category=performance${PSI_KEY:+&key=$PSI_KEY}" -o psi.json
   ```

   The `${PSI_KEY:+...}` part adds the key only when `PSI_KEY` is set. Without a key the shared quota often answers `429 Quota exceeded`. A free key comes from the Google Cloud console (enable "PageSpeed Insights API"). Keep the key in an environment variable, never in a file you commit.

2. **Lighthouse locally** (lab only, needs Chrome):

   ```sh
   npx lighthouse https://example.com/ --only-categories=performance --output=json --output-path=./lh.json --chrome-flags="--headless=new"
   ```

   Lighthouse tests as a throttled mid-range phone by default. Add `--preset=desktop` for desktop. Run it 3 times and use the median: a single run varies.

3. **What the user pastes** (screenshot numbers or a report). Do not invent missing values.

Then summarize the file with the bundled script. Its path is relative to the folder that holds this SKILL.md, not to the user's project (for example `.claude/skills/speed-check/scripts/summarize.mjs`):

```sh
node <skill folder>/scripts/summarize.mjs psi.json        # or lh.json
```

It prints field metrics with ratings (when present), lab metrics, and the failing audits with the largest estimated savings.

## Step 2: read the numbers correctly

| Metric | Good | Poor | What it measures |
|---|---|---|---|
| LCP | ≤ 2.5 s | > 4.0 s | when the main content appears |
| INP | ≤ 200 ms | > 500 ms | how fast the page reacts to taps and clicks (field only) |
| CLS | ≤ 0.1 | > 0.25 | how much the layout jumps |

- **Field data wins.** Core Web Vitals pass or fail on the 75th percentile of real Chrome visits over 28 days. A lab score of 45 with passing field data is not an emergency; a lab score of 95 with failing field data is.
- **Lab has no INP.** Lighthouse reports Total Blocking Time (TBT) instead. High TBT (over 600 ms on mobile) usually means poor INP.
- If there is no field data (small sites), say so and rely on the lab run, tested on mobile.
- A desktop lab run is rated against tighter lab limits (LCP good up to 1.2 s, FCP up to 0.93 s, TBT up to 150 ms). The script picks the limits from the report's form factor. Field thresholds are the same for every device.
- Test the pages that matter for money: home, the top landing page, a product or service page, and checkout or the contact form. Not only the home page.

## Step 3: find the cause, then the fix

Use [references/fix-playbook.md](references/fix-playbook.md). Work metric by metric, worst first:

- **LCP poor:** find the LCP element (Lighthouse `lcp-breakdown-insight`, or Chrome DevTools > Performance). Then decide which part is slow: server response (TTFB), resource load delay (image discovered late), resource load time (image too heavy), or render delay (render-blocking CSS or JS).
- **INP or TBT poor:** long JavaScript tasks. Usually third-party tags, chat widgets, sliders, page builders and unused JavaScript.
- **CLS poor:** images, ads, embeds or banners without reserved space, and web fonts swapping in.

Do not recommend a fix that the data does not support. Each fix must name the audit or number it addresses.

## Step 4: report

Output exactly this format:

```markdown
## Speed check: https://example.com/ (mobile, 2026-12-10)

**Real visitors:** LCP 3.1 s (needs improvement), INP 180 ms (good), CLS 0.02 (good). Core Web Vitals: failed.
**Lab (Lighthouse 13, median of 3):** score 48, LCP 6.2 s, TBT 720 ms, CLS 0.01.

### Top fixes, in order of impact

| # | Fix | Why (evidence) | Expected effect | Effort |
|---|---|---|---|---|
| 1 | Stop lazy-loading the hero image and add fetchpriority="high" | LCP element is the hero `<img loading="lazy">`; load delay 2.1 s | LCP −1 to −2 s | Low |
| 2 | ... | ... | ... | ... |

### Not worth doing now
- ...

### How to verify
Re-run PageSpeed Insights after the fixes. Field data takes up to 28 days to reflect changes.
```

- List 3 to 7 fixes. Effort is Low, Medium or High.
- Under "Not worth doing now", name tempting fixes with tiny savings, so the client does not pay for them.
- For a client-facing version, rewrite in plain words (see the `monthly-report` skill).
