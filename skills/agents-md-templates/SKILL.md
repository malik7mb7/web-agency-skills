---
name: agents-md-templates
description: Writes an AGENTS.md file for a client web project (WordPress, WooCommerce, Laravel or a static site) from a tested template, filled with the project's real commands, environments, and safety rules such as never touching production data or secrets. Use when the user starts or inherits a client project and wants coding agents to work safely in it, asks for an AGENTS.md or CLAUDE.md, or wants project rules for Codex, Cursor, Claude Code, Copilot or other agents.
license: MIT
metadata:
  author: malik7mb7
  version: "0.1.0"
---

# AGENTS.md templates for client projects

AGENTS.md is a plain Markdown file at the root of a repository that tells coding agents how to work in it: how to build and test, the conventions, and what they must never do. Codex, Cursor, GitHub Copilot, Jules and many other agents read it. Gemini CLI reads `GEMINI.md` by default; set `context.fileName` in its settings to include `AGENTS.md`. Claude Code reads `CLAUDE.md`, which can import AGENTS.md (Step 4).

## Step 1: pick the template

| Project | Template |
|---|---|
| WordPress site with a custom or child theme, or custom plugins | [assets/wordpress.md](assets/wordpress.md) |
| WooCommerce shop | [assets/woocommerce.md](assets/woocommerce.md) (use it instead of the WordPress one; it includes the WordPress rules) |
| Laravel application | [assets/laravel.md](assets/laravel.md) |
| Static or Jamstack site (Astro, Eleventy, Hugo, Next.js static export, plain HTML) | [assets/static-site.md](assets/static-site.md) |

## Step 2: collect the real facts

Read the project before writing. Fill every `<ANGLE BRACKET>` value from what you find; do not guess.

```sh
ls -a
cat package.json composer.json 2>/dev/null
cat .nvmrc .node-version .php-version 2>/dev/null
ls .github/workflows 2>/dev/null
git log --oneline -n 10
```

Find: the language and framework versions, the install, build, test and lint commands that actually work, the folders the team edits, the environments (local, staging, production) and how deploys happen.

Ask the user for what the code cannot tell you: the client name, staging and production URLs, who approves deploys, and anything an agent must never touch.

## Step 3: write AGENTS.md

- Copy the template to `AGENTS.md` at the project root and fill it.
- Delete sections that do not apply. Do not leave empty headings or angle-bracket placeholders.
- Keep it short: agents read it on every task. Link to longer docs instead of pasting them.
- **Never put secrets in it**: no passwords, API keys, tokens, database credentials, or SSH details. Name the environment variable instead (for example `STRIPE_SECRET` lives in `.env`, which is not committed).
- Run every command you listed once, and fix any that fail.

Check for leftovers:

```sh
grep -nE '<[A-Z]{2,}[^>]*>' AGENTS.md
```

It must print nothing.

## Step 4: Claude Code and other agents

- Claude Code: create `CLAUDE.md` with one line, `@AGENTS.md`, so both files stay in sync. Add Claude-specific notes below that line if needed.
- Monorepos: a nested `AGENTS.md` in a subfolder applies to that folder; agents use the nearest one.
- Commit `AGENTS.md` so the whole team, and every agent, gets the same rules.

## Output

The filled `AGENTS.md` (and `CLAUDE.md` if requested), plus a short list of any facts you could not confirm, for the user to fill.
