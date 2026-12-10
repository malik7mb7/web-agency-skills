# Metrics glossary: what to say to a client

| Metric | Where it comes from | Plain words for the client | Good |
|---|---|---|---|
| Uptime % | uptime monitor | "The site was online X% of the month, offline for about N minutes in total." | 99.9% or more |
| LCP (Largest Contentful Paint) | PageSpeed Insights, field data | "How long the main content takes to appear." | 2.5 s or less |
| INP (Interaction to Next Paint) | PageSpeed Insights, field data | "How quickly the page reacts when someone taps or clicks." | 200 ms or less |
| CLS (Cumulative Layout Shift) | PageSpeed Insights, field data | "How much the page jumps around while it loads." | 0.1 or less |
| Lighthouse performance score | Lighthouse or PageSpeed lab test | "A lab test score out of 100. It changes from test to test, so we watch the trend." | 90 or more |
| Users | GA4 (Active users) | "Different people who visited (counted per device and browser)." | trend |
| Sessions | GA4 | "Visits. One person can make several." | trend |
| Engagement rate | GA4 | "Share of visits where people stayed longer than 10 seconds, viewed 2 or more pages, or completed a key action." | trend |
| Key events (conversions) | GA4 | "Actions that matter to the business: enquiries, calls, bookings, sales." | trend |
| Conversion rate | key events ÷ sessions | "Out of every 100 visits, how many led to an enquiry or sale." | trend; compare in points |
| Clicks, impressions | Search Console | "How often the site appeared in Google results, and how often people clicked." | trend |
| Average position | Search Console | "Average rank in Google results; lower is better." | trend |

## Notes

- Core Web Vitals pass when the 75th percentile of real visits is "good" for LCP, INP and CLS. Lab tests (Lighthouse) are useful to find causes, but field data is what visitors feel.
- PageSpeed Insights field data covers the last 28 days up to the day you check, not the calendar month. Check it on the same day each month (for example the 1st) and say so in the report.
- Small sites often have no field data in PageSpeed Insights. Say "Not enough visits for Google's field data; lab score used instead."
- GA4 numbers change a little for a few days after the month ends. Pull the numbers at least 48 hours after month end.
- Users in GA4 are estimated and depend on consent. If a cookie banner was added this month, a fall in users may be the banner, not fewer people. Say so when it applies.
- Uptime monitors check every 1 to 5 minutes, so very short outages may be missed.

## Uptime to downtime

| Uptime | 30-day month | 31-day month |
|---|---|---|
| 99.99% | 4 min | 4 min |
| 99.9% | 43 min | 45 min |
| 99.5% | 3 h 36 min | 3 h 43 min |
| 99.0% | 7 h 12 min | 7 h 26 min |
