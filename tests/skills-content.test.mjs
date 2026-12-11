// Checks on the skill texts themselves: safety rules that must never regress.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

function walk(dir) {
  const out = [];
  for (const e of readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

// The same two patterns the client-handover skill tells the agent to run.
const SECRET_LABEL = /(pass(word|wd)?|pwd|pin|secret|token|api[ _-]?key|private[ _-]?key|recovery code|otp)\s*[:=]\s*\S/i;
const LONG_TOKEN = /\b[A-Za-z0-9+/=_-]{32,}\b/;

test("the client-handover skill forbids collecting passwords", () => {
  const skill = read("skills/client-handover/SKILL.md");
  assert.match(skill, /Never ask for, write, copy, summarize or store a password/);
  assert.match(skill, /names and roles only, never passwords/);
  assert.ok(skill.includes(SECRET_LABEL.source), "the grep pattern in SKILL.md matches the test pattern");
  assert.ok(skill.includes(LONG_TOKEN.source), "the long-token grep in SKILL.md matches the test pattern");
});

test("handover template and example contain no secrets", () => {
  for (const file of ["skills/client-handover/assets/handover-template.md", "skills/client-handover/references/example-handover.md"]) {
    read(file).split("\n").forEach((line, i) => {
      assert.ok(!SECRET_LABEL.test(line), `${file}:${i + 1} looks like a secret: ${line}`);
      assert.ok(!LONG_TOKEN.test(line), `${file}:${i + 1} has a long token: ${line}`);
    });
  }
});

test("the secret check catches what it should", () => {
  assert.ok(SECRET_LABEL.test("Hosting password: hunter2"));
  assert.ok(SECRET_LABEL.test("API key = sk_live_abc"));
  assert.ok(SECRET_LABEL.test("pwd: x"));
  assert.ok(LONG_TOKEN.test("ghp_0123456789abcdefghijABCDEFGHIJ0123"));
  assert.ok(!SECRET_LABEL.test("| Hosting | my.host | it@client.example | Client | none | on | Bitwarden: \"Hosting\" |"));
});

test("AGENTS.md templates: placeholders are all caught by the documented grep, and say no secrets", () => {
  const skill = read("skills/agents-md-templates/SKILL.md");
  assert.ok(skill.includes("grep -nE '<[A-Z]{2,}[^>]*>' AGENTS.md"));
  const placeholder = /<[A-Z]{2,}[^>]*>/;
  for (const name of ["wordpress", "woocommerce", "laravel", "static-site"]) {
    const text = read(`skills/agents-md-templates/assets/${name}.md`);
    assert.ok(placeholder.test(text), `${name} has placeholders`);
    // Every angle-bracket token is either an HTML tag in code or an upper-case placeholder.
    for (const m of text.matchAll(/<([^>\s]+)[^>]*>/g)) {
      const t = m[1];
      assert.ok(/^[A-Z]{2,}/.test(t) || /^\/?[a-z][a-z0-9]*$/.test(t), `${name}: unexpected token ${m[0]}`);
    }
    assert.match(text, /Never commit/);
    assert.match(text, /(No secrets|Never put API keys|Never put passwords)/i);
    assert.match(text, /production/i);
  }
});

test("Arabic/RTL rules keep the facts that matter", () => {
  const rules = read("skills/arabic-rtl-qa/references/rtl-rules.md");
  assert.match(rules, /No letter spacing on Arabic/);
  assert.match(rules, /No italic/);
  assert.match(rules, /`0100 000 6 962\+`/);
  assert.match(rules, /U\+2068/);
  assert.match(rules, /Play, pause, fast-forward, rewind/);
  const snippets = read("skills/arabic-rtl-qa/references/fix-snippets.md");
  assert.match(snippets, /letter-spacing: normal/);
  assert.match(snippets, /font-style: normal/);
});

test("documented bidi facts: phone numbers isolated, date separators described correctly", () => {
  const snippets = read("skills/arabic-rtl-qa/references/fix-snippets.md");
  assert.match(snippets, /<a href="tel:\+96260000100" dir="ltr">\+962 6 000 0100<\/a>/);
  const rules = read("skills/arabic-rtl-qa/references/rtl-rules.md");
  // UAX #9: W2 turns digits after an Arabic letter into Arabic numbers (AN); W4 keeps a common
  // separator (/ , . :) between two ANs, but a hyphen (ES) is not kept, so the parts reorder.
  assert.match(rules, /`10\/12\/2026` stays as written/);
  assert.match(rules, /`10-12-2026` after Arabic text .* displays as `2026-12-10`/);
  const checklist = read("skills/arabic-rtl-qa/references/rtl-checklist.md");
  assert.match(checklist, /Saturday\/Sunday in Morocco, Tunisia, Lebanon and the UAE/);
});

test("every Intl output quoted in the RTL rules is what Intl returns", () => {
  const rules = read("skills/arabic-rtl-qa/references/rtl-rules.md");
  for (const locale of ["ar", "ar-JO", "ar-SA", "ar-EG", "ar-AE", "ar-MA", "ar-JO-u-nu-latn"]) {
    const out = new Intl.NumberFormat(locale).format(1234567.89);
    assert.ok(rules.includes(out), `${locale} gives ${out}`);
  }
  const jod = new Intl.NumberFormat("ar-JO", { style: "currency", currency: "JOD" }).format(12.5);
  // Written as a JavaScript string with \u escapes, so the invisible marks can be seen.
  const escaped = JSON.stringify(jod).replace(/[\u200F\u00A0]/g, (c) => `\\u${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
  assert.ok(rules.includes(`\`${escaped}\``), `JOD gives ${escaped}`);
  const day = new Date("2026-12-10");
  const long = (locale) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(day);
  assert.ok(rules.includes(`«${long("ar-JO")}»`));
  assert.ok(rules.includes(`«${long("ar-MA")}»`));
  assert.ok(rules.includes(`«${long("ar-SA-u-ca-islamic-umalqura-nu-latn")}»`));
  assert.doesNotMatch(rules, /dateStyle: "long" \}/, "every date example sets timeZone");
  const snippets = read("skills/arabic-rtl-qa/references/fix-snippets.md");
  assert.ok(snippets.includes(`"${long("ar-JO-u-nu-latn")}"`));
});

test("Intl examples in the RTL fix snippets are what Intl returns", () => {
  assert.equal(new Intl.NumberFormat("ar-JO-u-nu-latn").format(1234.5), "1,234.5");
  assert.equal(new Intl.NumberFormat("ar-JO-u-nu-arab").format(1234.5), "١٬٢٣٤٫٥");
  const snippets = read("skills/arabic-rtl-qa/references/fix-snippets.md");
  assert.ok(snippets.includes('"1,234.5"'));
  assert.ok(snippets.includes('"١٬٢٣٤٫٥"'));
});

test("monthly-report uptime table matches the formula", () => {
  const minutes = (u, days) => Math.round(((100 - u) / 100) * days * 1440);
  const fmt = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);
  const glossary = read("skills/monthly-report/references/metrics-glossary.md");
  for (const u of [99.99, 99.9, 99.5, 99.0]) {
    const label = u === 99 ? "99.0%" : `${u}%`;
    assert.ok(glossary.includes(`| ${label} | ${fmt(minutes(u, 30))} | ${fmt(minutes(u, 31))} |`), label);
  }
});

test("monthly-report example numbers are calculated correctly", () => {
  const pct = (a, b) => `${a >= b ? "+" : ""}${(((a - b) / b) * 100).toFixed(1)}%`;
  const example = read("skills/monthly-report/references/example-report.md");
  assert.ok(example.includes(`| Visitors (users) | 2,340 | 2,010 | ${pct(2340, 2010)} |`));
  assert.ok(example.includes(`| Visits (sessions) | 3,120 | 2,760 | ${pct(3120, 2760)} |`));
  assert.ok(example.includes(`| Clicks from Google search | 1,180 | 960 | ${pct(1180, 960)} |`));
  assert.equal(((41 / 3120) * 100).toFixed(1), ((35 / 2760) * 100).toFixed(1)); // "about the same"
  assert.equal(Math.round(((100 - 99.96) / 100) * 30 * 1440), 17);
});

const skillFiles = () => readdirSync(new URL("../skills", import.meta.url), { withFileTypes: true })
  .filter((e) => e.isDirectory()).map((e) => `skills/${e.name}/SKILL.md`);

test("wordpress-maintenance asks before changing production and ships the tested versions", () => {
  const skill = read("skills/wordpress-maintenance/SKILL.md");
  assert.match(skill, /\*\*Production needs a yes\.\*\*/);
  assert.match(skill, /wait for an explicit yes/);
  assert.match(skill, /wp plugin update woocommerce --version=<tested version>/);
  assert.match(skill, /wp core update --version=<tested version>/);
  assert.match(read("skills/wordpress-maintenance/references/conflicts-and-rollback.md"), /On production, every command in this table needs the user's explicit yes/);
});

test("site-launch-check asks before submitting forms and never pays or switches gateway modes", () => {
  const skill = read("skills/site-launch-check/SKILL.md");
  assert.match(skill, /get the user's yes first/);
  assert.match(skill, /Never place a real payment, and never switch a payment gateway/);
  assert.match(read("skills/site-launch-check/references/launch-checklist.md"), /do not switch gateway modes or pay yourself/);
});

test("bundled scripts are run by a path from the skill folder, not from the user's project", () => {
  for (const file of skillFiles()) {
    const text = read(file);
    assert.doesNotMatch(text, /(^|\s)node scripts\//m, `${file} runs a bundled script by a project-relative path`);
  }
  assert.match(read("skills/site-launch-check/SKILL.md"), /node <skill folder>\/scripts\/launch-check\.mjs/);
  assert.match(read("skills/speed-check/SKILL.md"), /node <skill folder>\/scripts\/summarize\.mjs/);
});

test("every wp search-replace that is not a dry run follows the same safe pattern", () => {
  let checked = 0;
  for (const file of walk("skills").filter((f) => f.endsWith(".md"))) {
    for (const line of read(file).split("\n").filter((l) => /wp search-replace '/.test(l))) {
      assert.match(line, /--skip-columns=guid/, `${file}: ${line}`);
      checked++;
    }
  }
  assert.ok(checked >= 2, "the test found the documented search-replace commands");
});

test("the PageSpeed Insights command adds the key only when it is set", () => {
  const skill = read("skills/speed-check/SKILL.md");
  assert.ok(skill.includes("${PSI_KEY:+&key=$PSI_KEY}"));
  assert.doesNotMatch(skill, /&key=\$PSI_KEY"/);
});

test("no file holds invisible direction or format characters; they are written as \\u escapes", () => {
  const invisible = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/;
  const files = ["skills", "scripts", "tests"].flatMap((d) => walk(d)).filter((p) => /\.(md|mjs|json|txt)$/.test(p));
  files.push("README.md", "CHANGELOG.md");
  for (const p of files) assert.doesNotMatch(read(p), invisible, p);
});

test("every SKILL.md has the version of package.json", () => {
  const { version } = JSON.parse(read("package.json"));
  for (const p of walk("skills").filter((f) => f.endsWith("/SKILL.md"))) {
    assert.match(read(p), new RegExp(`^  version: "${version.replaceAll(".", "\\.")}"$`, "m"), p);
  }
});
