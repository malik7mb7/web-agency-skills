# AGENTS.md

Laravel application for <CLIENT NAME>. Production: <PRODUCTION URL>. Staging: <STAGING URL>.

## Setup and commands

- PHP <PHP VERSION>, Laravel <LARAVEL VERSION>, Node <NODE VERSION>, database <DATABASE AND VERSION>.
- First run: `composer install`, `npm ci`, `cp .env.example .env`, `php artisan key:generate`, `php artisan migrate --seed`.
- Dev server: `<DEV COMMAND, e.g. composer run dev>`.
- Tests: `php artisan test` (all must pass before a change is done).
- Format: `vendor/bin/pint` (run it on changed files).
- Static analysis: `<ANALYSIS COMMAND, e.g. vendor/bin/phpstan analyse>`.
- Front-end build: `npm run build`.

## Code layout

- <MAIN FOLDERS AND WHAT GOES WHERE, e.g. app/Actions for business logic, app/Http/Controllers thin, resources/views Blade>.
- Follow the patterns already in the codebase before adding new ones.

## Coding rules

- Validate every request with Form Requests or `$request->validate()`.
- Authorize with policies or gates; never trust IDs from the client.
- Use Eloquent or the query builder with bindings; no raw SQL built from strings.
- Mass assignment: define `$fillable` (or `$guarded`) on every model.
- Escape output in Blade with `{{ }}`; use `{!! !!}` only for trusted, sanitized HTML.
- Put user-facing strings in `lang/` files for every locale the app supports (<LOCALES>).
- Every bug fix comes with a test that fails without the fix.

## Database

- New schema changes go in a new migration. Never edit a migration that has run on staging or production.
- Check what a migration will run first: `php artisan migrate --pretend`.
- Never run `migrate:fresh`, `migrate:reset`, `db:wipe` or seeders against staging or production.

## Safety rules

- Never connect to or run commands on production.
- Never commit `.env`, database dumps, `storage/` contents, or customer data.
- No secrets in code, tests, or this file. Read them with `config()` from values set in `.env`.
- `APP_DEBUG=false` everywhere except local.
- Do not add Composer or npm packages without asking.

## Deploy

<HOW DEPLOYS HAPPEN, e.g. merge to main, then Forge or Envoyer or GitHub Actions; queues and caches: php artisan migrate --force, php artisan optimize, queue restart. Who approves production.>
