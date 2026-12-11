import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { summarize, formatMarkdown, rate, formatValue, assess, topFixes, readReport, main, decodeJson } from "../skills/speed-check/scripts/summarize.mjs";

// Trimmed from a real Lighthouse 13.8.0 mobile run against https://web.dev/ (audit details removed).
const LH = JSON.parse(readFileSync(new URL("./fixtures/lighthouse-13-web-dev.json", import.meta.url), "utf8"));

test("ratings follow the Core Web Vitals thresholds (inclusive)", () => {
  assert.equal(rate("LCP", 2500), "good");
  assert.equal(rate("LCP", 2501), "needs improvement");
  assert.equal(rate("LCP", 4001), "poor");
  assert.equal(rate("INP", 200), "good");
  assert.equal(rate("INP", 500), "needs improvement");
  assert.equal(rate("CLS", 0.1), "good");
  assert.equal(rate("CLS", 0.26), "poor");
  assert.equal(rate("LCP", undefined), "n/a");
  assert.equal(formatValue("LCP", 8382.97), "8.4 s");
  assert.equal(formatValue("TBT", 973.4), "973 ms");
  assert.equal(formatValue("CLS", 0.0001), "0.00");
});

test("summarizes a real Lighthouse 13 report", () => {
  const s = summarize(LH, 5);
  assert.equal(s.source, "Lighthouse");
  assert.equal(s.lighthouseVersion, "13.8.0");
  assert.equal(s.formFactor, "mobile");
  assert.equal(s.score, 37);
  assert.equal(s.field, null);
  const lab = Object.fromEntries(s.lab.map((m) => [m.metric, m]));
  assert.equal(lab.LCP.rating, "poor");
  assert.equal(lab.CLS.rating, "good");
  assert.equal(lab.TBT.rating, "poor");
  assert.deepEqual(s.fixes.map((f) => f.id), ["render-blocking-insight", "unused-css-rules", "bootup-time", "mainthread-work-breakdown", "unused-javascript"]);
  assert.equal(s.fixes[0].savingsMs, 3800);
  assert.deepEqual(s.fixes[0].helps, ["LCP", "FCP"]);
});

test("metric audits, passing audits and zero savings are not listed as fixes", () => {
  const ids = topFixes(LH, 50).map((f) => f.id);
  for (const id of ["largest-contentful-paint", "total-blocking-time", "cache-insight", "unsized-images", "total-byte-weight"]) {
    assert.ok(!ids.includes(id), id);
  }
});

test("layout-shift savings rank alongside time savings", () => {
  const lhr = {
    categories: { performance: { score: 0.5 } },
    audits: {
      a: { id: "a", title: "Small time saving", score: 0, scoreDisplayMode: "metricSavings", metricSavings: { LCP: 300 } },
      b: { id: "b", title: "Layout shift", score: 0, scoreDisplayMode: "metricSavings", metricSavings: { CLS: 0.2 } },
      c: { id: "c", title: "Informative", score: 0, scoreDisplayMode: "informative", metricSavings: { LCP: 9000 } },
    },
  };
  assert.deepEqual(topFixes(lhr).map((f) => f.id), ["b", "a"]);
});

test("reads PageSpeed Insights field data, converting CLS and assessing Core Web Vitals", () => {
  const psi = {
    loadingExperience: {
      metrics: {
        LARGEST_CONTENTFUL_PAINT_MS: { percentile: 3100 },
        INTERACTION_TO_NEXT_PAINT: { percentile: 180 },
        CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 2 },
      },
      origin_fallback: true,
    },
    lighthouseResult: LH,
  };
  const s = summarize(psi);
  assert.equal(s.source, "PageSpeed Insights");
  assert.equal(s.field.scope, "whole site (origin)");
  assert.equal(s.field.assessment, "failed");
  const cls = s.field.metrics.find((m) => m.metric === "CLS");
  assert.equal(cls.value, 0.02);
  const md = formatMarkdown(s);
  assert.match(md, /\| LCP \| 3.1 s \| needs improvement \|/);
  assert.match(md, /\| CLS \| 0.02 \| good \|/);
  assert.match(md, /Core Web Vitals assessment: failed\./);
});

test("assessment passes only when LCP, INP and CLS are good, and needs LCP and CLS", () => {
  assert.equal(assess([{ metric: "LCP", rating: "good" }, { metric: "CLS", rating: "good" }]), "passed");
  assert.equal(assess([{ metric: "LCP", rating: "good" }, { metric: "CLS", rating: "good" }, { metric: "INP", rating: "poor" }]), "failed");
  assert.equal(assess([{ metric: "INP", rating: "good" }]), "not enough data");
});

test("rejects files that are not Lighthouse or PSI output", () => {
  assert.throws(() => readReport({ hello: 1 }), /Not a Lighthouse report/);
});

test("command line: markdown, json, and errors", () => {
  const dir = mkdtempSync(join(tmpdir(), "was-"));
  try {
    const file = join(dir, "lh.json");
    writeFileSync(file, JSON.stringify(LH));
    const lines = [];
    const out = { log: (s) => lines.push(s), error: (s) => lines.push(s) };
    assert.equal(main([file, "--top", "3"], out), 0);
    assert.match(lines.join("\n"), /## Speed summary: https:\/\/web.dev\//);
    assert.match(lines.join("\n"), /\| 3 \| Reduce JavaScript execution time \(`bootup-time`\) \| 1.1 s \| TBT \|/);
    lines.length = 0;
    assert.equal(main([file, "--json"], out), 0);
    assert.equal(JSON.parse(lines.join("\n")).score, 37);
    writeFileSync(join(dir, "bad.json"), "{");
    assert.equal(main([join(dir, "bad.json")], out), 2);
    assert.equal(main([], out), 2);
    assert.equal(main([file, "--top", "0"], out), 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("desktop runs are rated against the desktop lab limits", () => {
  const desktop = structuredClone(LH);
  desktop.configSettings.formFactor = "desktop";
  desktop.audits["largest-contentful-paint"].numericValue = 2000;
  desktop.audits["first-contentful-paint"].numericValue = 1000;
  desktop.audits["total-blocking-time"].numericValue = 180;
  const lab = Object.fromEntries(summarize(desktop).lab.map((m) => [m.metric, m.rating]));
  assert.equal(lab.LCP, "needs improvement");
  assert.equal(lab.FCP, "needs improvement");
  assert.equal(lab.TBT, "needs improvement");
  const mobile = structuredClone(desktop);
  mobile.configSettings.formFactor = "mobile";
  assert.equal(summarize(mobile).lab.find((m) => m.metric === "LCP").rating, "good");
});

test("a Lighthouse runtime error is shown above the numbers", () => {
  const broken = structuredClone(LH);
  broken.runtimeError = { code: "NO_FCP", message: "The page did not paint any content." };
  const s = summarize(broken);
  assert.equal(s.runtimeError, "NO_FCP: The page did not paint any content.");
  assert.match(formatMarkdown(s), /\*\*Lighthouse could not test the page properly:\*\* NO_FCP/);
  assert.equal(summarize(LH).runtimeError, null);
});

test("reads report files saved as UTF-8 with BOM or as UTF-16LE (PowerShell >)", () => {
  const text = JSON.stringify({ a: "é" });
  assert.equal(decodeJson(Buffer.from("\uFEFF" + text, "utf8")), text);
  assert.equal(decodeJson(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, "utf16le")])), text);
  assert.equal(decodeJson(Buffer.from(text, "utf8")), text);
  const dir = mkdtempSync(join(tmpdir(), "summarize-"));
  try {
    const file = join(dir, "utf16.json");
    writeFileSync(file, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(JSON.stringify(LH), "utf16le")]));
    const lines = [];
    assert.equal(main([file], { log: (s) => lines.push(s), error: (s) => lines.push(s) }), 0);
    assert.match(lines.join("\n"), /Performance score: 37\/100/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
