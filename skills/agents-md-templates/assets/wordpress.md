# AGENTS.md

WordPress site for <CLIENT NAME>. Production: <PRODUCTION URL>. Staging: <STAGING URL>.

## What lives in this repository

- `wp-content/themes/<THEME FOLDER>/`: the custom (child) theme. Most work happens here.
- `wp-content/plugins/<CUSTOM PLUGIN FOLDER>/`: our own plugin(s).
- Everything else (WordPress core, third-party plugins, uploads) is not ours. Do not edit it; it is replaced on update.

## Setup and commands

- PHP <PHP VERSION>, WordPress <WP VERSION>, Node <NODE VERSION>.
- Local site: `<LOCAL START COMMAND, e.g. npx @wordpress/env start>` at <LOCAL URL>.
- Install: `composer install` and `npm ci`.
- Build assets: `<BUILD COMMAND, e.g. npm run build>`.
- Lint PHP: `vendor/bin/phpcs --standard=WordPress <PATHS>`.
- Lint JS and CSS: `<LINT COMMAND>`.
- Run these before you say a change is done.

## Coding rules

- Follow the WordPress Coding Standards.
- Prefix every function, class, hook, option and global with `<PREFIX>_` (or use a namespace).
- Escape all output late: `esc_html()`, `esc_attr()`, `esc_url()`, `wp_kses_post()`.
- Sanitize all input: `sanitize_text_field()`, `absint()`, `sanitize_email()`. Use `$wpdb->prepare()` for every query with variables.
- Check a nonce and a capability (`current_user_can()`) before any action that changes data.
- Load scripts and styles with `wp_enqueue_script()` / `wp_enqueue_style()`, only on the pages that need them.
- Make every user-facing string translatable with the text domain `<TEXT DOMAIN>`.
- Use hooks and child-theme template overrides. Never edit a parent theme or third-party plugin.
- For RTL languages, use CSS logical properties or an `rtl.css` file.

## Safety rules

- Never connect to, change, or run commands on production. Work locally or on staging only.
- Never commit `wp-config.php`, `.env`, database dumps, or `wp-content/uploads/`.
- Never put passwords, API keys or tokens in code or in this file. Read them from environment variables or `wp-config.php` constants that are not committed.
- Database changes go in code (activation hooks or an upgrade routine), not by hand.
- `wp search-replace` always runs with `--dry-run` first, after a database backup, and with `--skip-columns=guid`.
- Do not install new plugins without asking. Every plugin is a cost and a security risk for the client.

## Deploy

<HOW CODE REACHES STAGING AND PRODUCTION, e.g. merge to main, then GitHub Actions deploys the theme folder to staging; production after client approval by <NAME/ROLE>.>

## Testing changes

Check the home page, one page built with the editor, the main form (submit it), and the browser console for errors, in both languages if the site is multilingual.
