# Checks after each update

Mark each PASS or FAIL in the log.

## Server and errors

- [ ] Home page answers 200: `curl -s -o /dev/null -w '%{http_code}\n' https://example.com/`
- [ ] No new PHP fatal errors or warnings: `tail -n 100 wp-content/debug.log`, or the host's error log. To log without showing errors to visitors, `wp-config.php` should have `WP_DEBUG` true, `WP_DEBUG_DISPLAY` false and `WP_DEBUG_LOG` set to a path outside the web root (for example `define( 'WP_DEBUG_LOG', '/home/user/logs/wp-debug.log' );`, WordPress 5.1 or later) while testing, and `WP_DEBUG` false afterwards. With `WP_DEBUG_LOG` set to `true`, the log is `wp-content/debug.log`, which anyone can download unless the server blocks it.
- [ ] wp-admin opens and the dashboard shows no new error notices.
- [ ] Site Health (Tools > Site Health) shows no new critical issues.
- [ ] Scheduled tasks still run: `wp cron event list --fields=hook,next_run_relative,recurrence` shows no event that should have run hours ago; `wp cron test` passes.

## Front end

- [ ] Home page, one normal page, one post, one page built with the page builder: layout looks as before.
- [ ] Menus, search, and the language switcher (multilingual sites) work.
- [ ] Forms: submit each main form; the email arrives.
- [ ] Login and password reset work (if the site has member accounts).
- [ ] No new JavaScript errors in the browser console on the home page and forms.

## WooCommerce

- [ ] WooCommerce > Status: no "database update required", no outdated template overrides.
- [ ] Product page, add to cart, cart, checkout up to the payment step (gateway in test mode or with a test product).
- [ ] Order emails send (WooCommerce > Settings > Emails, or place a test order with a zero-price test product, then delete it).
- [ ] Shipping and tax calculate as before for one domestic address.

## Caches

- [ ] Page cache and CDN purged after updates (`wp cache flush` clears only the object cache; purge the page cache plugin and CDN separately).
- [ ] Logged-out view checked in a private window.
