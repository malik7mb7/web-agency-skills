import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { parseFrontmatter, checkSkill, localLinks, main } from "../scripts/validate-skills.mjs";

function makeSkill(root, folder, skillMd, files = {}) {
  const dir = join(root, folder);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "SKILL.md"), skillMd);
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(join(dir, p, ".."), { recursive: true });
    writeFileSync(join(dir, p), text);
  }
  return dir;
}

const GOOD = `---
name: demo-skill
description: Does a demo thing. Use when the user asks for a demo.
license: MIT
metadata:
  author: someone
  version: "0.1.0"
---

# Demo

See [the list](references/list.md).
`;

function withTmp(fn) {
  const root = mkdtempSync(join(tmpdir(), "was-"));
  try { return fn(root); } finally { rmSync(root, { recursive: true, force: true }); }
}

test("parses the frontmatter subset", () => {
  const { data, body } = parseFrontmatter(GOOD);
  assert.equal(data.name, "demo-skill");
  assert.equal(data.metadata.version, "0.1.0");
  assert.equal(data.metadata.author, "someone");
  assert.match(body, /# Demo/);
});

test("handles quoted values with colons, and CRLF line endings", () => {
  const { data } = parseFrontmatter('---\r\nname: x\r\ndescription: "A: b. Use when c."\r\n---\r\nbody\r\n');
  assert.equal(data.description, "A: b. Use when c.");
});

test("rejects unsupported YAML instead of misreading it", () => {
  assert.throws(() => parseFrontmatter("---\nname: x\ndescription: >\n  folded\n---\n"), /block scalars/);
  assert.throws(() => parseFrontmatter("---\nname: x\ndescription: a: b\n---\n"), /quote/);
  assert.throws(() => parseFrontmatter("name: x\n"), /must start/);
  assert.throws(() => parseFrontmatter("---\nname: x\n"), /not closed/);
  assert.throws(() => parseFrontmatter("---\nname: x\nname: y\n---\n"), /twice/);
  assert.throws(() => parseFrontmatter('---\nname: "x\n---\n'), /unclosed/);
});

test("a valid skill passes", () => withTmp((root) => {
  const dir = makeSkill(root, "demo-skill", GOOD, { "references/list.md": "# List\n" });
  const r = checkSkill(dir);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
}));

test("name must match the folder and follow the naming rules", () => withTmp((root) => {
  const bad = (name) => GOOD.replace("name: demo-skill", `name: ${name}`);
  assert.match(checkSkill(makeSkill(root, "demo-skill", bad("other-skill"))).errors.join(), /folder is "demo-skill"/);
  for (const name of ["Demo-Skill", "demo--skill", "-demo", "demo-", "demo_skill"]) {
    const r = checkSkill(makeSkill(root, name, bad(name)));
    assert.ok(r.errors.some((e) => /lowercase a-z/.test(e)), name);
  }
  const long = "a".repeat(65);
  assert.match(checkSkill(makeSkill(root, long, bad(long))).errors.join(), /limit is 64/);
}));

test("description is required, at most 1024 characters, and should say when to use it", () => withTmp((root) => {
  const none = GOOD.replace(/description: .*\n/, "");
  assert.match(checkSkill(makeSkill(root, "demo-skill", none)).errors.join(), /description" is required/);
  const long = GOOD.replace(/description: .*\n/, `description: ${"x".repeat(1025)}\n`);
  assert.match(checkSkill(makeSkill(root, "demo-skill", long)).errors.join(), /limit is 1024/);
  const vague = GOOD.replace(/description: .*\n/, "description: Does a demo thing.\n");
  assert.match(checkSkill(makeSkill(root, "demo-skill", vague)).warnings.join(), /Use when/);
}));

test("unknown fields, unquoted numeric metadata and long compatibility are errors", () => withTmp((root) => {
  const extra = GOOD.replace("license: MIT", "license: MIT\nversion: 1");
  assert.match(checkSkill(makeSkill(root, "demo-skill", extra)).errors.join(), /unknown frontmatter field "version"/);
  const numeric = GOOD.replace('version: "0.1.0"', "version: 1.0");
  assert.match(checkSkill(makeSkill(root, "demo-skill", numeric)).errors.join(), /quote the value/);
  const compat = GOOD.replace("license: MIT", `license: MIT\ncompatibility: ${"x".repeat(501)}`);
  assert.match(checkSkill(makeSkill(root, "demo-skill", compat)).errors.join(), /1 to 500/);
}));

test("links must exist and stay inside the skill folder", () => withTmp((root) => {
  const missing = makeSkill(root, "demo-skill", GOOD);
  assert.match(checkSkill(missing).errors.join(), /references\/list.md" does not exist/);
  const outside = GOOD.replace("references/list.md", "../other/x.md");
  assert.match(checkSkill(makeSkill(root, "demo-skill", outside)).errors.join(), /outside the skill folder/);
  const nested = makeSkill(root, "demo-skill", GOOD, { "references/list.md": "[x](missing.md)\n" });
  assert.match(checkSkill(nested).errors.join(), /references\/list.md: link "missing.md" does not exist/);
}));

test("body limits: empty body is an error, over 500 lines is an error", () => withTmp((root) => {
  const empty = "---\nname: demo-skill\ndescription: Use when testing.\n---\n\n";
  assert.match(checkSkill(makeSkill(root, "demo-skill", empty)).errors.join(), /no instructions/);
  const long = `${GOOD.replace(/See \[.*\n/, "")}${"line\n".repeat(520)}`;
  assert.match(checkSkill(makeSkill(root, "demo-skill", long)).errors.join(), /keep it under 500/);
}));

test("localLinks ignores code, URLs and anchors", () => {
  const md = "[a](a.md) [b](https://x.y) [c](#top) ![i](img.png \"t\")\n`[d](d.md)`\n```\n[e](e.md)\n```\n[f](f.md#part)";
  assert.deepEqual(localLinks(md), ["a.md", "img.png", "f.md"]);
});

test("every skill in this repository is valid and linked from the README", () => {
  const lines = [];
  const code = main(["skills", "--readme", "README.md"], { log: (s) => lines.push(s), error: (s) => lines.push(s) });
  assert.equal(code, 0, lines.join("\n"));
  assert.match(lines.at(-1), /8 of 8 skills valid/);
  assert.ok(!lines.some((l) => l.includes("warning")), lines.join("\n"));
});

test("a link with a bad % escape is reported, not a crash", () => withTmp((root) => {
  const bad = GOOD.replace("references/list.md", "references/100%.md");
  assert.match(checkSkill(makeSkill(root, "demo-skill", bad)).errors.join(), /malformed link "references\/100%.md"/);
  assert.deepEqual(localLinks("[a](a%20b.md)"), ["a b.md"]);
}));

test("--readme needs an existing file", () => {
  const lines = [];
  const out = { log: (s) => lines.push(s), error: (s) => lines.push(s) };
  assert.equal(main(["skills", "--readme"], out), 2);
  assert.match(lines.join("\n"), /--readme needs a file name/);
  assert.equal(main(["skills", "--readme", "NO-SUCH-README.md"], out), 2);
  assert.match(lines.join("\n"), /Not a file: NO-SUCH-README.md/);
});
