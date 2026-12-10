---
name: monthly-report
description: Turns the numbers a user gives (uptime, incidents, page speed, updates applied, backups, security events, and analytics such as users, sessions, conversions, top pages and traffic sources) into a short monthly website report for a client, in plain language, with month-on-month changes worked out correctly and next steps. Use when the user asks for a monthly report, a care plan or maintenance report, a client update, a website performance summary, or pastes monitoring or analytics numbers to explain to a client.
license: MIT
metadata:
  author: malik7mb7
  version: "0.1.0"
---

# Monthly client report

Write a one-page report a busy client can read in two minutes. It explains what happened to their website this month, what the numbers mean, and what happens next.

## Rules for numbers

- **Use only numbers the user gave you.** Never invent, estimate or "round up" a figure. If a section has no data, write "Not measured this month" and leave it out of the summary.
- Show the source and period of each number, for example "GA4, 1 to 30 November 2026".
- Work out each change yourself and show it once: `change % = (this month − last month) ÷ last month × 100`, rounded to one decimal place. If last month is 0 or missing, write "new" or "no comparison", never a percentage.
- Percentage points are not percent: a conversion rate going from 2.0% to 2.5% is "+0.5 points", not "+25%".
- Convert uptime to minutes so it means something: `downtime minutes = (100 − uptime %) ÷ 100 × days in month × 1440`. For 30 days: 99.9% = 43 minutes, 99.5% = 216 minutes (3 hours 36 minutes), 99.99% = 4 minutes.
- Do not claim cause and effect you cannot see. "Visits from Google rose 18%" is fine. "Our SEO work raised visits 18%" needs evidence from the user.
- Small numbers move a lot. If a figure is under about 50 (for example 6 enquiries against 4), say the change in counts ("2 more enquiries"), not as a percentage.

Check every calculation before you write the report. See [references/metrics-glossary.md](references/metrics-glossary.md) for what each metric means and the plain words to use.

## Step 1: collect the inputs

Ask for what is missing. A good report needs, for this month and last month:

| Area | Inputs |
|---|---|
| Availability | uptime %, number and length of outages, cause if known (uptime monitor) |
| Speed | LCP, INP, CLS from PageSpeed Insights field data, or Lighthouse performance score (say which) |
| Care work | core, plugin and theme updates applied; anything rolled back; backups taken and restore tested |
| Security | blocked attacks, malware scan result, expired or expiring certificates |
| Visitors | users, sessions, engaged sessions or engagement rate, key events (conversions) and conversion rate |
| Content | top 5 pages, top 5 traffic sources, top search queries (Search Console clicks and impressions) |
| Work done | tasks completed this month and hours used, if the plan includes hours |

## Step 2: write the report

Use [assets/report-template.md](assets/report-template.md). Structure:

1. **Summary**: three bullets at most, each one sentence, starting with the most important. Good news and problems both belong here.
2. **Health**: availability, speed, updates, backups, security, each with a status word: Good, Watch or Action needed.
3. **Visitors and results**: a small table with this month, last month and change, then two or three sentences on what it means.
4. **Work done this month**: plain list.
5. **Next month**: up to three actions, each with who does it.

Style:

- Plain words, short sentences, no jargon. Explain any metric name the first time you use it, in a few words.
- Write in the client's language. Arabic reports use formal Arabic (فصحى), with the digits the client's market expects (see the `arabic-rtl-qa` skill).
- Be honest about bad months. State the problem, what was done, and what happens next.
- One page. If it does not fit, cut detail, not the summary.

## Step 3: self-check before sending

- [ ] Every number appears in the user's input or is calculated from it.
- [ ] Every change % uses (new − old) ÷ old, and points are used for rates.
- [ ] No section says "Good" while its numbers got worse without explanation.
- [ ] Missing data is labelled "Not measured this month".
- [ ] No passwords, personal data of visitors, or internal notes.

See [references/example-report.md](references/example-report.md) for inputs and the finished report.
