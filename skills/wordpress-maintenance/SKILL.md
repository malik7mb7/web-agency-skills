---
name: wordpress-maintenance
description: Runs a safe WordPress and WooCommerce update routine with WP-CLI, taking and checking a backup first, testing on staging, updating core, plugins, themes and translations in a set order, finding plugin conflicts, and rolling back a bad update. Produces a maintenance log. Use when the user asks to update a WordPress site, do monthly maintenance or a care plan visit, fix a site broken by an update, find a plugin conflict, or roll back a plugin or WordPress version.
license: MIT
compatibility: Needs shell access with WP-CLI on the server or a staging copy. Without shell access, follow the same steps in wp-admin.
metadata:
  author: malik7mb7
  version: "0.1.0"
---

# WordPress maintenance

Update a client's WordPress site without breaking it, and leave a log the client can read. The order matters: backup, staging, update, check, then production.

## Safety rules

- **No backup, no update.** A backup that was not checked does not count.
- **Staging first** for anything except security releases that are urgent. If there is no staging copy, say so in the log and update during the client's quietest hour.
- **One change at a time** when something breaks, so you know which update caused it.
- **Production needs a yes.** Before the first command that changes production (updates, rollbacks, maintenance mode, activating or deactivating plugins), show the user the list of changes and versions and wait for an explicit yes. Read-only commands (`list`, `check-update`, `verify-checksums`, `status`) need no approval.
- Commands that destroy or overwrite data need their own explicit yes each time on production, even after the general yes: `wp db reset`, `wp db import`, `wp site empty`, `wp plugin delete`, `wp theme delete`, any `--force` reinstall or downgrade, and `wp search-replace` without `--dry-run`.
- Run every `wp search-replace` with `--dry-run` first and read the counts.
- Before restoring a database on a live shop or a site with forms, warn the user that orders, entries and comments made after the backup will be lost, and export them first.
- Never edit third-party plugin or parent theme files to "fix" something. They are overwritten on the next update.
- On WooCommerce, avoid updating during peak sales hours, and never test checkout with real card payments.

## Step 1: look before touching

```sh
wp core version
wp core check-update
wp plugin list --fields=name,status,version,update_version,auto_update --format=table
wp theme list --fields=name,status,version,update_version --format=table
wp language core list --status=active --fields=language,update
wp --info | grep -E 'PHP version|WP-CLI version'
wp core verify-checksums
wp plugin verify-checksums --all
```

Record versions before and after for the log. `verify-checksums` failures can mean a hacked file: stop and report it before updating anything. (Premium plugins not on WordPress.org cannot be verified; that warning is expected.)

Read the changelog of every **major** update (for example 8.x to 9.0) before applying it, and check that it supports the site's PHP and WordPress versions.

## Step 2: backup and check it

```sh
mkdir -p ../backups && chmod 700 ../backups
wp db export ../backups/db-$(date +%Y%m%d-%H%M).sql --add-drop-table
tar -czf ../backups/files-$(date +%Y%m%d-%H%M).tar.gz --exclude='wp-content/cache' wp-content
ls -lh ../backups/
```

Run these from the WordPress folder. `../backups` must be outside the web root (check where the web root is on this host); if it is not, download the copies and delete them from the server, so no one can download the database. Also confirm the host's or the backup plugin's latest backup finished. A backup check means: the file exists, its size is plausible compared with the last one, and (at least once a quarter) a restore to staging worked.

## Step 3: update on staging

Order: translations last, core and big plugins one at a time.

```sh
wp maintenance-mode activate          # only on production; see the note below
wp plugin update --all --dry-run      # see what would change
wp plugin update woocommerce          # big or risky plugins one at a time
wp plugin update --all --exclude=woocommerce
wp theme update --all
wp core update
wp core update-db
wp wc update                          # WooCommerce database update, if WooCommerce is active
wp language core update && wp language plugin update --all && wp language theme update --all
wp cache flush
wp maintenance-mode deactivate
```

Maintenance mode note: each `wp core update` and `wp plugin update` run turns maintenance mode off when it finishes, and WordPress ignores a `.maintenance` file older than 10 minutes. So the command above only covers the first update. On production, run `wp maintenance-mode activate` again before each risky update, or use a maintenance plugin for longer windows, and check `wp maintenance-mode status` at the end.

To stay on the version that passed on staging, use `wp core update --version=<tested version>`, or `wp core update --minor` for security and maintenance releases only.

After each group, run the checks in Step 4. On WooCommerce, also open WooCommerce > Status and look for outdated template overrides in the theme.

## Step 4: check the site

Use [references/post-update-checks.md](references/post-update-checks.md). At minimum:

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://example.com/
wp eval 'echo "PHP OK\n";'
tail -n 50 wp-content/debug.log 2>/dev/null
```

Then by eye: home page, a page built with the page builder, the main form (submit it), search, login, and on shops: product page, add to cart, checkout up to the payment step in test mode.

## Step 5: production

Ask for the user's yes first (see Safety rules). Then repeat Steps 2 to 4 on production with the same versions that passed on staging, not whatever is newest now. `--all` installs the latest release, which may have come out after the staging test, so on production update each item to its tested version:

```sh
wp plugin update woocommerce --version=<tested version>
wp theme update <theme-slug> --version=<tested version>
wp core update --version=<tested version>
```

Then write the log.

## When something breaks

See [references/conflicts-and-rollback.md](references/conflicts-and-rollback.md). Short version:

On production, each of these needs the user's yes first.

```sh
wp plugin install some-plugin --version=1.2.3 --force   # roll one plugin back to the last good version
wp core update --version=6.8.3 --force                  # roll core back (use the version from your log)
wp db import ../backups/db-YYYYMMDD-HHMM.sql            # last resort, only after the user says yes
```

Then find the cause on staging, not on production.

## Output: maintenance log

```markdown
## Maintenance log: example.com (2026-12-10)

Backup: db + wp-content, 2026-12-10 09:05, 412 MB, stored off-server. Staging: yes.

| Item | Before | After | Result |
|---|---|---|---|
| WordPress | 6.8.2 | 6.8.3 | OK |
| WooCommerce | 10.2.1 | 10.3.0 | OK, database updated |
| Contact Form 7 | 6.1 | 6.1.1 | Rolled back to 6.1: form stopped sending (see note) |

Checks after update: home, contact form, checkout (test mode), login: OK.
Notes: Contact Form 7 6.1.1 conflicts with the SMTP plugin; reported to the author; held at 6.1.
Next: retry Contact Form 7 when 6.1.2 is out.
```

The version numbers above are examples only. Use the real ones from Step 1.
