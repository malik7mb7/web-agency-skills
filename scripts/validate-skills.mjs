#!/usr/bin/env node
// validate-skills: check every skills/<name>/SKILL.md against the Agent Skills specification
// (https://agentskills.io/specification) plus a few rules for this repository.
// Zero dependencies. Node.js 22+.
//
// Usage: node scripts/validate-skills.mjs [skills-dir] [--readme README.md]

import { existsSync, readdirSync, readFileSync, statSync, realpathSync } from "node:fs";
import { join, resolve, relative, dirname, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

export const ALLOWED_FIELDS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
export const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_BODY_LINES = 500;
export const MAX_BODY_TOKENS = 5000;

function unquote(raw, where) {
  const v = raw.trim();
  if (v.startsWith('"')) {
    if (!/^"(?:[^"\\]|\\.)*"$/.test(v)) throw new Error(`${where}: unclosed double quote`);
    return JSON.parse(v);
  }
  if (v.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(v)) throw new Error(`${where}: unclosed single quote`);
    return v.slice(1, -1).replace(/''/g, "'");
  }
  if (/^[>|]/.test(v)) throw new Error(`${where}: block scalars (> or |) are not supported here; write the value on one line`);
  if (/^[[{&*!%@`]/.test(v)) throw new Error(`${where}: write the value as a plain or quoted string`);
  if (/: |\s#/.test(v)) throw new Error(`${where}: quote values that contain ": " or " #"`);
  return v;
}

/**
 * Parse the small YAML subset that SKILL.md frontmatter uses:
 * top-level "key: value" lines and one level of "  key: value" under a key with no value.
 */
export function parseFrontmatter(text) {
  const src = text.replace(/^\uFEFF/, "");
  const lines = src.split(/\r?\n/);
  if (lines[0] !== "---") throw new Error('SKILL.md must start with a "---" line');
  const end = lines.indexOf("---", 1);
  if (end === -1) throw new Error('frontmatter is not closed with a "---" line');
  const data = {};
  const raw = {};
  let parent = null;
  for (let i = 1; i < end; i++) {
    const line = lines[i];
    const where = `frontmatter line ${i + 1}`;
    if (!line.trim() || /^\s*#/.test(line)) continue;
    if (line.includes("\t")) throw new Error(`${where}: use spaces, not tabs`);
    const nested = line.match(/^ {2}([A-Za-z0-9_.-]+):(?: (.*))?$/);
    const top = line.match(/^([A-Za-z0-9_-]+):(?: (.*))?$/);
    if (nested && parent) {
      const value = nested[2] ?? "";
      if (!value.trim()) throw new Error(`${where}: "${nested[1]}" needs a value`);
      data[parent][nested[1]] = unquote(value, where);
      raw[`${parent}.${nested[1]}`] = value.trim();
    } else if (top) {
      const key = top[1];
      if (key in data) throw new Error(`${where}: "${key}" appears twice`);
      const value = top[2] ?? "";
      if (value.trim()) {
        data[key] = unquote(value, where);
        raw[key] = value.trim();
        parent = null;
      } else {
        data[key] = {};
        parent = key;
      }
    } else {
      throw new Error(`${where}: cannot read "${line.trim()}"`);
    }
  }
  return { data, raw, body: lines.slice(end + 1).join("\n") };
}

/** Relative link targets in Markdown text (links and images), without anchors or queries. */
export function localLinks(markdown) {
  const text = markdown.replace(/^\s*(`{3,}|~{3,})[\s\S]*?^\s*\1\s*$/gm, "").replace(/`[^`\n]*`/g, "");
  const found = [];
  for (const m of text.matchAll(/!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
    const target = m[1];
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) continue;
    const path = target.split(/[?#]/)[0];
    try {
      found.push(decodeURIComponent(path));
    } catch {
      found.push({ malformed: path });
    }
  }
  return found;
}

/**
 * Check one skill folder.
 * @returns {{ name: string, errors: string[], warnings: string[] }}
 */
export function checkSkill(dir) {
  const folder = dir.split(/[\\/]/).filter(Boolean).pop();
  const errors = [];
  const warnings = [];
  const file = join(dir, "SKILL.md");
  if (!existsSync(file)) return { name: folder, errors: ["missing SKILL.md"], warnings };
  let parsed;
  try {
    parsed = parseFrontmatter(readFileSync(file, "utf8"));
  } catch (err) {
    return { name: folder, errors: [err.message], warnings };
  }
  const { data, raw, body } = parsed;

  for (const key of Object.keys(data)) {
    if (!ALLOWED_FIELDS.has(key)) errors.push(`unknown frontmatter field "${key}" (allowed: ${[...ALLOWED_FIELDS].join(", ")})`);
  }

  const name = data.name;
  if (typeof name !== "string" || !name) errors.push('"name" is required');
  else {
    if (name.length > 64) errors.push(`"name" is ${name.length} characters; the limit is 64`);
    if (!NAME_RE.test(name)) errors.push('"name" must use lowercase a-z, 0-9 and single hyphens, and not start or end with a hyphen');
    if (name !== folder) errors.push(`"name" is "${name}" but the folder is "${folder}"; they must match`);
  }

  const desc = data.description;
  if (typeof desc !== "string" || !desc.trim()) errors.push('"description" is required');
  else {
    if (desc.length > 1024) errors.push(`"description" is ${desc.length} characters; the limit is 1024`);
    if (!/\buse (it )?when\b/i.test(desc)) warnings.push('"description" should say when to use the skill ("Use when ...")');
  }

  if ("license" in data && (typeof data.license !== "string" || !data.license.trim())) errors.push('"license" must be a non-empty string');
  if ("compatibility" in data) {
    const c = data.compatibility;
    if (typeof c !== "string" || !c.trim() || c.length > 500) errors.push('"compatibility" must be 1 to 500 characters');
  }
  if ("allowed-tools" in data && typeof data["allowed-tools"] !== "string") errors.push('"allowed-tools" must be a space-separated string');
  if ("metadata" in data) {
    if (typeof data.metadata !== "object") errors.push('"metadata" must be a map of string keys to string values');
    else {
      for (const [k, v] of Object.entries(data.metadata)) {
        const r = raw[`metadata.${k}`] ?? "";
        if (!/^["']/.test(r) && /^(?:-?\d+(?:\.\d+)?|true|false|null|yes|no|on|off|~)$/i.test(String(v))) {
          errors.push(`metadata "${k}": quote the value ("${v}") so YAML reads it as a string`);
        }
      }
    }
  }

  const bodyLines = body.split("\n").length;
  if (!body.trim()) errors.push("SKILL.md has no instructions after the frontmatter");
  if (bodyLines > MAX_BODY_LINES) errors.push(`SKILL.md body is ${bodyLines} lines; keep it under ${MAX_BODY_LINES} and move detail to references/`);
  const tokens = Math.ceil(body.length / 4);
  if (tokens > MAX_BODY_TOKENS) warnings.push(`SKILL.md body is about ${tokens} tokens; the recommendation is under ${MAX_BODY_TOKENS}`);

  // Every relative link in SKILL.md and its Markdown files must exist inside the skill folder,
  // because the folder is installed on its own.
  const root = resolve(dir);
  const markdownFiles = [file, ...listFiles(dir).filter((f) => f.endsWith(".md") && f !== file)];
  for (const md of markdownFiles) {
    for (const target of localLinks(readFileSync(md, "utf8"))) {
      if (typeof target !== "string") {
        errors.push(`${relative(root, md).split(sep).join("/")}: malformed link "${target.malformed}" (bad % escape)`);
        continue;
      }
      const abs = resolve(dirname(md), target);
      const rel = relative(root, abs);
      const label = `${relative(root, md).split(sep).join("/")}: link "${target}"`;
      if (rel.startsWith("..") || isAbsolute(rel)) errors.push(`${label} points outside the skill folder`);
      else if (!existsSync(abs)) errors.push(`${label} does not exist`);
    }
  }
  return { name: typeof name === "string" && name ? name : folder, errors, warnings };
}

function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(p));
    else out.push(p);
  }
  return out;
}

export function skillDirs(skillsDir) {
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => join(skillsDir, e.name))
    .sort();
}

export function main(argv = process.argv.slice(2), out = console) {
  let skillsDir = "skills";
  let readme = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      out.log("Usage: node scripts/validate-skills.mjs [skills-dir] [--readme README.md]");
      return 0;
    }
    if (a === "--readme") {
      readme = argv[++i];
      if (!readme || readme.startsWith("-")) { out.error("--readme needs a file name"); return 2; }
    }
    else if (a.startsWith("-")) { out.error(`Unknown option: ${a}`); return 2; }
    else skillsDir = a;
  }
  if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
    out.error(`Not a folder: ${skillsDir}`);
    return 2;
  }
  const dirs = skillDirs(skillsDir);
  if (!dirs.length) {
    out.error(`No skill folders in ${skillsDir}`);
    return 1;
  }
  let failed = 0;
  if (readme && !(existsSync(readme) && statSync(readme).isFile())) {
    out.error(`Not a file: ${readme}`);
    return 2;
  }
  const readmeText = readme ? readFileSync(readme, "utf8") : null;
  for (const dir of dirs) {
    const r = checkSkill(dir);
    if (readmeText !== null) {
      const folder = relative(dirname(resolve(readme)), resolve(dir)).split(sep).join("/");
      if (!readmeText.includes(`](${folder}/`) && !readmeText.includes(`](${folder})`)) r.errors.push(`${readme} does not link to ${folder}`);
    }
    if (r.errors.length) failed++;
    out.log(`${r.errors.length ? "FAIL" : "ok  "}  ${r.name}`);
    for (const e of r.errors) out.log(`      error: ${e}`);
    for (const w of r.warnings) out.log(`      warning: ${w}`);
  }
  out.log(`\n${dirs.length - failed} of ${dirs.length} skills valid`);
  return failed ? 1 : 0;
}

function isMain() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) process.exitCode = main();
