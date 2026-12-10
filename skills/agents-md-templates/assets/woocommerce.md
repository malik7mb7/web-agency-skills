# AGENTS.md

WooCommerce shop for <CLIENT NAME>. Production: <PRODUCTION URL>. Staging: <STAGING URL>.

This is a live shop that takes real money. When in doubt, stop and ask.

## What lives in this repository

- `wp-content/themes/<THEME FOLDER>/`: the custom (child) theme, including WooCommerce template overrides in `woocommerce/`.
- `wp-content/plugins/<CUSTOM PLUGIN FOLDER>/`: our own plugin(s).
- WordPress core, WooCommerce and third-party plugins are not ours. Do not edit them.

## Setup and commands

- PHP <PHP VERSION>, WordPress <WP VERSION>, WooCommerce <WC VERSION>, Node <NODE VERSION>.
- Local site: `<LOCAL START COMMAND>` at <LOCAL URL>.
- Install: `composer install` and `npm ci`. Build: `<BUILD COMMAND>`.
- Lint PHP: `vendor/bin/phpcs --standard=WordPress <PATHS>`.
- Tests: `<TEST COMMAND>`.

## Coding rules

- All WordPress rules apply: escape output, sanitize input, nonces and capability checks, prefix `<PREFIX>_`, text domain `<TEXT DOMAIN>`.
- Change WooCommerce with hooks and filters first. Override a template in `woocommerce/` only when no hook exists, and record the override in this file, because overrides go out of date when WooCommerce updates them.
- Orders: use the CRUD API (`wc_get_order()`, `wc_get_orders()`, `$order->get_meta()`), never `WP_Query`, `get_post_meta()` or direct SQL on posts. The shop uses High-Performance Order Storage (HPOS), where orders are not posts.
- Our plugins declare HPOS compatibility in the main plugin file (`__FILE__` must be that file):
  ```php
  add_action( 'before_woocommerce_init', function () {
      if ( class_exists( \Automattic\WooCommerce\Utilities\FeaturesUtil::class ) ) {
          \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
      }
  } );
  ```
- Money: never use floats for totals you calculate; use WooCommerce's functions (`wc_format_decimal()`, `wc_get_price_decimals()`). Some currencies use 3 decimals (JOD, KWD, BHD, OMR).
- Checkout changes must work with both the Checkout block and the classic shortcode if the shop uses either. Currently the shop uses: <CHECKOUT TYPE>.

## Safety rules

- Never touch production: no orders, customers, products, settings or database on the live shop.
- Never use real card numbers. Test payments only with the gateway in test or sandbox mode and its published test cards.
- Never log, print or store card data, full addresses or customer personal data in debug output or files.
- Never commit `wp-config.php`, `.env`, database dumps, order exports, or `wp-content/uploads/`.
- No secrets in code or in this file. Payment gateway keys live in the gateway settings or environment variables.
- Do not install or update plugins without asking.

## Deploy

<HOW CODE REACHES STAGING AND PRODUCTION, and who approves.>

## Testing changes

On staging: product page, add to cart, cart, checkout to the payment step in test mode, order confirmation email, and the My Account page. Check tax and shipping for one local address.
