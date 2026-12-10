import { test } from "node:test";
import assert from "node:assert/strict";
import { main, INSTALL } from "../scripts/run-skills-ref.mjs";

function capture() {
  const lines = [];
  return { lines, out: { log: (s) => lines.push(s), error: (s) => lines.push(s) } };
}

test("runs skills-ref validate once per skill folder, with UTF-8 forced", () => {
  const calls = [];
  const { lines, out } = capture();
  const code = main(["skills"], out, (bin, args, opts) => {
    calls.push(args);
    assert.equal(opts.env.PYTHONUTF8, "1");
    return { status: 0, stdout: "Valid skill", stderr: "" };
  });
  assert.equal(code, 0);
  assert.equal(calls.length, 8);
  assert.ok(calls.every((a) => a[0] === "validate"));
  assert.match(lines.at(-1), /8 of 8 skills valid/);
});

test("fails when skills-ref reports a problem", () => {
  const { lines, out } = capture();
  const code = main(["skills"], out, (bin, args) => ({ status: args[1].endsWith("speed-check") ? 1 : 0, stdout: "", stderr: "bad name" }));
  assert.equal(code, 1);
  assert.ok(lines.some((l) => l.startsWith("FAIL") && l.includes("bad name")));
});

test("explains how to install skills-ref when it is missing", () => {
  const { lines, out } = capture();
  const code = main(["skills"], out, () => ({ error: Object.assign(new Error("spawn ENOENT"), { code: "ENOENT" }) }));
  assert.equal(code, 2);
  assert.ok(lines.join("\n").includes(INSTALL));
});

test("rejects a missing folder", () => {
  const { out } = capture();
  assert.equal(main(["no-such-folder"], out, () => ({ status: 0 })), 2);
});

test("rejects a file given as the folder, and a folder with no skills", () => {
  const { lines, out } = capture();
  assert.equal(main(["package.json"], out, () => ({ status: 0 })), 2);
  assert.match(lines.join("\n"), /Not a folder: package.json/);
  assert.equal(main(["tests/fixtures"], out, () => ({ status: 0 })), 1);
  assert.match(lines.join("\n"), /No skill folders in tests\/fixtures/);
});
