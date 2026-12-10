# Example handover (fictional client)

All names, dates and amounts below are made up. There are no passwords in it, and there never should be.

---

# Website handover: Cedar Dental Clinic

Site: https://cedar-dental.example · Handed over: 2026-12-10 · Prepared by: North Studio

This document lists where everything for your website is and who owns it. It contains no passwords. Your passwords are kept in the clinic's Bitwarden organisation, never in email or documents.

## 1. Your accounts

| Service | Login page | Login name | Owner | Others with access (role) | Two-factor | Credential kept in |
|---|---|---|---|---|---|---|
| Domain registrar (Namecheap) | namecheap.com | it@cedar-dental.example | Clinic | none | on | Bitwarden: "Namecheap - domain" |
| DNS (Cloudflare) | dash.cloudflare.com | it@cedar-dental.example | Clinic | North Studio (Administrator) | on | Bitwarden: "Cloudflare" |
| Hosting (SiteGround) | my.siteground.com | it@cedar-dental.example | Clinic | North Studio (collaborator) | on | Bitwarden: "SiteGround" |
| Website admin | cedar-dental.example/wp-admin | reception, drsami | Clinic | northstudio-support (Administrator) | on | each person's own manager |
| Google Analytics 4 | analytics.google.com | it@cedar-dental.example | Clinic (Administrator) | North Studio (Editor) | on | Google account |
| Search Console | search.google.com/search-console | it@cedar-dental.example | Clinic (Owner) | North Studio (Full user) | on | Google account |

## 2. How to update your website

### Change opening hours
1. Log in at cedar-dental.example/wp-admin.
2. Go to Appearance > Editor > Patterns > Footer.
3. Click the hours text, type the new hours, then click Save.

### Add a news post
1. Go to Posts > Add New Post.
2. Type a title, add text and one image (at least 1200 px wide).
3. In the right panel, choose the category "News", then click Publish.

## 3. Please do not change

- Plugins and theme updates: North Studio applies them monthly after a backup.
- DNS records in Cloudflare: a wrong record can stop your email.

## 4. Backups

| What | How often | Stored where | Kept for | Last restore tested |
|---|---|---|---|---|
| Files and database | daily | SiteGround (separate data centre) | 30 days | 2026-12-08 on staging |

How to restore: SiteGround > Site Tools > Security > Backups > choose a date > Restore All.

## 5. Renewals and costs

| Item | Amount | Billing | Next renewal | Paid by | Auto-renew |
|---|---|---|---|---|---|
| Hosting plan | USD 179.88 | yearly | 2027-03-01 | Clinic | on |
| Domain | USD 14.98 | yearly | 2027-05-14 | Clinic | on |
| Forms plugin licence | USD 59.00 | yearly | 2027-11-20 | North Studio, invoiced | on |

## 6. Support

- Included: monthly updates, backups check and one hour of small changes per month.
- Response time: one working day.
- How to ask for help: support@northstudio.example.
- Extra work: USD 45 per hour, quoted before we start.
- Support ends: 2027-12-10, unless renewed.

## 7. Open items

- Google Business Profile owner: not provided.

---

**Ownership transfers to do**

1. None: all accounts are already owned by the clinic.

**Open items**

1. Ask the clinic who owns the Google Business Profile.
