# Contributing

Thank you for taking the time to help. Small, focused contributions are the easiest to review and merge.

## Report a bug or ask for a feature

Open an issue and pick the right form. For bugs, include the steps to reproduce, what you expected, and what happened.

For security problems, do not open a public issue. Follow [SECURITY.md](SECURITY.md) instead.

## Make a change

1. Fork the repository and create a branch from `main`.
2. Install Node.js 22 or newer.
3. Make your change. Keep it small and on one topic.
4. Each skill lives in `skills/<name>/` with a `SKILL.md`. Keep `SKILL.md` under 500 lines and move long checklists to `references/`. The `name` in the frontmatter must match the folder name. A new skill also needs a line in the README skills table.
5. Run the checks:

   ```bash
   npm test
   npm run validate
   npm run readme:check
   ```

   CI also runs the reference validator `skills-ref`. To run it on your machine, install it with Python 3.11 or newer, then run `npm run validate:skills-ref`:

   ```bash
   pip install "git+https://github.com/agentskills/agentskills@83021e2be457a9b6679148719c1f6074f0ad975e#subdirectory=skills-ref"
   ```

6. Add a line to the `Unreleased` section of [CHANGELOG.md](CHANGELOG.md) if users will notice the change.
7. Open a pull request and fill in the template.

## Style

- Follow the settings in `.editorconfig`.
- Write clear names and short functions. Add a test for every bug fix and new feature.
- Skills must be useful on a real client site: concrete checks, exact commands, and a pass/fail output format. Every fact must be checked against current documentation.
- Never put passwords, keys or real client data in a skill, an example or a test.
- Write documentation in plain English. Short sentences are better than long ones.

By contributing, you agree that your work is licensed under the [MIT License](LICENSE) of this project.
