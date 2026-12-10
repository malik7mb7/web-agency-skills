#!/usr/bin/env node
// run-skills-ref: validate every skill folder with skills-ref, the reference validator
// from the Agent Skills project (https://github.com/agentskills/agentskills).
// skills-ref is a Python tool and is not a dependency of this repository; install it first:
//   pip install "git+https://github.com/agentskills/agentskills@83021e2be457a9b6679148719c1f6074f0ad975e#subdirectory=skills-ref"
//
// Usage: node scripts/run-skills-ref.mjs [skills-dir]
// Set SKILLS_REF to the full path of the skills-ref executable if it is not on PATH.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const INSTALL =
  'pip install "git+https://github.com/agentskills/agentskills@83021e2be457a9b6679148719c1f6074f0ad975e#subdirectory=skills-ref"';

export function main(argv = process.argv.slice(2), out = console, run = spawnSync) {
  const skillsDir = argv[0] ?? "skills";
  const bin = process.env.SKILLS_REF || "skills-ref";
  if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
    out.error(`Not a folder: ${skillsDir}`);
    return 2;
  }
  const dirs = readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => join(skillsDir, e.name))
    .sort();
  if (!dirs.length) {
    out.error(`No skill folders in ${skillsDir}`);
    return 1;
  }
  let failed = 0;
  for (const dir of dirs) {
    // skills-ref reads SKILL.md with Python's default encoding, which is not UTF-8 on Windows.
    const r = run(bin, ["validate", dir], { encoding: "utf8", env: { ...process.env, PYTHONUTF8: "1" } });
    if (r.error) {
      out.error(`Cannot run ${bin}: ${r.error.code ?? r.error.message}\nInstall it with Python 3.11+:\n  ${INSTALL}`);
      return 2;
    }
    const text = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim();
    if (r.status !== 0) failed++;
    out.log(`${r.status === 0 ? "ok  " : "FAIL"}  ${dir}${r.status === 0 ? "" : `\n${text}`}`);
  }
  out.log(`\nskills-ref: ${dirs.length - failed} of ${dirs.length} skills valid`);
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
