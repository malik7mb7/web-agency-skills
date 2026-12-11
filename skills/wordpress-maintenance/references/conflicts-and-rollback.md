# Conflicts and rollback

## White screen or "There has been a critical error"

1. Read the error. WordPress emails the admin address a recovery-mode link for fatal errors. Or read the log:
   ```sh
   tail -n 50 wp-content/debug.log
   ```
   The file path in the error names the plugin or theme.
2. If wp-admin is down, deactivate the plugin from the shell without loading it:
   ```sh
   wp plugin deactivate plugin-slug --skip-plugins --skip-themes
   ```
   Without shell access, rename its folder over SFTP: `wp-content/plugins/plugin-slug` to `plugin-slug.off`.
3. If the theme is the cause, switch to a default theme only on staging (`wp theme activate twentytwentyfive`); on production it changes the whole design.

## Finding a plugin conflict (on staging)

Halve the list until one plugin is left:

```sh
wp plugin list --status=active --field=name > active-plugins.txt
wp plugin deactivate --all --exclude=woocommerce        # keep what the failing feature needs
# Test. If the problem is gone, reactivate half:
wp plugin activate $(head -n 10 active-plugins.txt | tr '\n' ' ')
# Test again, and keep halving the half that brings the problem back.
# When done, restore the full list:
wp plugin activate $(cat active-plugins.txt | tr '\n' ' ')
```

Without staging, use the Health Check & Troubleshooting plugin: its troubleshooting mode disables plugins and switches theme only for your own logged-in session, so visitors are not affected.

## Rolling back

On production, every command in this table needs the user's explicit yes before it runs.

| What | Command | Note |
|---|---|---|
| One plugin from WordPress.org | `wp plugin install plugin-slug --version=1.2.3 --force` | Take the version from your log (Step 1). |
| One theme from WordPress.org | `wp theme install theme-slug --version=1.2.3 --force` | |
| Premium plugin or theme | Re-upload the previous zip: `wp plugin install ./plugin-1.2.3.zip --force` | Keep previous zips of premium plugins with the backups. |
| WordPress core | `wp core update --version=6.8.3 --force` | Database changes from `wp core update-db` are not undone; usually harmless for minor versions. |
| Everything | `wp db import ../backups/db-YYYYMMDD-HHMM.sql` (only after the user says yes) and restore `wp-content` from the archive | Orders, form entries and comments made after the backup are lost. On shops, export recent orders first. |

After a rollback:

- Turn off auto-updates for that plugin until the fix is out: `wp plugin auto-updates disable plugin-slug`.
- Write the held version and the reason in the maintenance log.
- Report the bug to the plugin author with the error message and versions.

## Search-replace safely (domain or HTTPS changes)

```sh
wp search-replace 'http://example.com' 'https://example.com' --all-tables --precise --skip-columns=guid --dry-run
wp search-replace 'http://example.com' 'https://example.com' --all-tables --precise --skip-columns=guid
```

WP-CLI handles serialized data correctly; a raw SQL `REPLACE()` breaks it. Always run the dry run first and take a database backup.

- `--skip-columns=guid` leaves post GUIDs alone; feed readers use them as permanent IDs.
- The old value also matches longer hosts: `http://example.com` is inside `http://example.com.au`. Read the dry-run counts per table. If the site links to such a domain, replace with a trailing slash on both sides (`'http://example.com/' 'https://example.com/'`), then check what is left with `wp db search 'http://example.com'`.
