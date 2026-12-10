---
name: client-handover
description: Builds a client handover pack for a finished website, listing every account and who owns it (names and roles only, never passwords), how to edit content, backups and how to restore them, renewals with dates and costs, and support terms. Use when the user finishes a client project, hands a site over, offboards a client, transfers ownership of a domain or hosting, or asks for a handover document, site documentation or a client manual.
license: MIT
metadata:
  author: malik7mb7
  version: "0.1.0"
---

# Client handover

Produce one handover document the client can keep, plus a short list of ownership transfers to do. The pack records where things are and who owns them. It never contains a secret.

## The password rule (do not break it)

- **Never ask for, write, copy, summarize or store a password, PIN, recovery code, API key, token, private key, or two-factor secret.** Not in the pack, not in a chat reply, not in a file, not in an example.
- If the user pastes one, do not repeat it. Write `stored in password manager: <item name>` in its place and tell the user to change that password, since it has now been shared in plain text.
- For each login, record only: the service, the login URL, the username or email, the owner, who else has access and their role, whether two-factor login is on, and where the credential is kept (for example "client's Bitwarden, item 'Hosting - Acme'").
- Credentials move by the client's own password manager share, or better, by inviting the client's own account and removing the agency's. Never by email or chat.
- Before you finish, run the secret check in Step 4 on the file.

## Step 1: collect facts

Ask the user for what you cannot find yourself. Use [references/handover-questions.md](references/handover-questions.md) as the question list. Do not guess: write `not provided` for anything the user does not know, and list it under "Open items".

Facts you can find yourself, if you have shell access:

```sh
whois example.com | grep -Ei 'registrar:|expir'    # registrar and domain expiry
dig +short NS example.com                          # who runs DNS
dig +short MX example.com                          # who handles email
echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null | openssl x509 -noout -issuer -enddate
wp core version && wp plugin list --fields=name,status,version,update_version --format=table   # WordPress
wp user list --fields=user_login,roles --format=table                                           # roles only
```

## Step 2: check ownership

The client should own every account that the business cannot lose. For each row, mark OK or ACTION:

| Asset | Owner should be |
|---|---|
| Domain registrar account | client |
| DNS (registrar, Cloudflare or other) | client |
| Hosting account and billing | client (or the agency under a written hosting contract) |
| Email provider (Google Workspace, Microsoft 365) | client |
| Google Analytics 4 property, Search Console, Tag Manager | client as Administrator / Owner; agency as user |
| Google Business Profile, social accounts | client |
| Paid plugin, theme and font licences | client, or listed with who pays and when |
| Payment gateway (Stripe, PayPal, local gateway) | client only; the agency never holds these logins |
| Source code repository | as the contract says; record it |

Anything owned by the agency or a former staff member's personal email is an ACTION: tell the user to invite the client's account as owner, confirm it works, then remove the old owner.

## Step 3: write the pack

Fill [assets/handover-template.md](assets/handover-template.md). Keep it plain: the reader is the client, not a developer.

- **Accounts table:** service, URL, login name, owner, others with access, two-factor, where the credential is kept.
- **How to edit content:** short numbered steps for the 3 to 5 tasks the client will do most (for example edit a page, add a blog post, change opening hours, add a product). Name the exact menu items in their admin.
- **What not to touch:** for example theme files, page builder global settings, plugin updates (if the agency does them), DNS records.
- **Backups:** what is backed up, how often, where, how long it is kept, how to restore, and the date of the last tested restore.
- **Renewals and costs:** every recurring cost with renewal date, amount, currency, who pays, and auto-renew on or off. Sort by date.
- **Support terms:** what is included, response times, how to ask for help, hourly rate for extra work, and when support ends. Use the contract's words; do not invent terms.
- **Open items:** everything `not provided` or ACTION.

See [references/example-handover.md](references/example-handover.md) for a filled example.

## Step 4: secret check (required)

Run this on the finished file. It must print nothing:

```sh
grep -nEi '(pass(word|wd)?|pwd|pin|secret|token|api[ _-]?key|private[ _-]?key|recovery code|otp)\s*[:=]\s*\S' handover.md
grep -nE '\b[A-Za-z0-9+/=_-]{32,}\b' handover.md
```

If either prints a line, remove the secret, replace it with the password-manager item name, and run the check again. The second line can match long non-secret values such as URLs or IDs; read each match and keep only the safe ones.

These greps are a safety net, not proof. Also read the whole file once and confirm:

- every "Credential kept in" cell names a password manager item (for example "Bitwarden: Hosting") or says `not provided`, and nothing else;
- no recovery codes, PINs, security answers, card numbers or private keys appear anywhere, in any language.

## Output

1. The handover document (Markdown, or the client's language: formal English or formal Arabic).
2. A list titled "Ownership transfers to do" with one line per ACTION.
3. A list titled "Open items" with everything that was `not provided`.
