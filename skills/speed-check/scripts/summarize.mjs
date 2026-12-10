#!/usr/bin/env node
// summarize: turn a Lighthouse JSON report or a PageSpeed Insights API response into a short speed summary.
// Zero dependencies. Node.js 22+. Reads a local file only.
//
// Usage: node summarize.mjs <report.json> [--top 8] [--json]

import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Good / poor limits. Field limits are the Core Web Vitals thresholds (75th percentile).
// Lab limits for FCP and TBT are the ones Lighthouse scores against on mobile.
export const THRESHOLDS = {
  LCP: { good: 2500, poor: 4000, unit: "ms" },
  INP: { good: 200, poor: 500, unit: "ms" },
  CLS: { good: 0.1, poor: 0.25, unit: "" },
  FCP: { good: 1800, poor: 3000, unit: "ms" },
  TBT: { good: 200, poor: 600, unit: "ms" },
  TTFB: { good: 800, poor: 1800, unit: "ms" },
};

// Lighthouse scores desktop runs against tighter lab limits (its desktop scoring curves).
export const DESKTOP_LAB_THRESHOLDS = {
  LCP: { good: 1200, poor: 2400, unit: "ms" },
  FCP: { good: 934, poor: 1600, unit: "ms" },
  TBT: { good: 150, poor: 350, unit: "ms" },
};

export function rate(metric, value, limits = THRESHOLDS) {
  const t = limits[metric] ?? THRESHOLDS[metric];
  if (!t || value === null || value === undefined || !Number.isFinite(value)) return "n/a";
  if (value <= t.good) return "good";
  if (value <= t.poor) return "needs improvement";
  return "poor";
}

export function formatValue(metric, value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "n/a";
  if (metric === "CLS") return value.toFixed(2);
  if (value >= 1000) return `${(value / 1000).toFixed(1)} s`;
  return `${Math.round(value)} ms`;
}

const LAB = [
  ["LCP", "largest-contentful-paint"],
  ["CLS", "cumulative-layout-shift"],
  ["TBT", "total-blocking-time"],
  ["FCP", "first-contentful-paint"],
];

const FIELD = [
  ["LCP", "LARGEST_CONTENTFUL_PAINT_MS", 1],
  ["INP", "INTERACTION_TO_NEXT_PAINT", 1],
  ["CLS", "CUMULATIVE_LAYOUT_SHIFT_SCORE", 100], // the API reports CLS × 100
  ["FCP", "FIRST_CONTENTFUL_PAINT_MS", 1],
  ["TTFB", "EXPERIMENTAL_TIME_TO_FIRST_BYTE", 1],
];

const METRIC_AUDITS = new Set([
  "first-contentful-paint", "largest-contentful-paint", "speed-index", "total-blocking-time",
  "cumulative-layout-shift", "max-potential-fid", "interactive", "first-meaningful-paint",
]);

/** Pick the Lighthouse result out of either input format. */
export function readReport(json) {
  if (json && json.lighthouseResult) return { lhr: json.lighthouseResult, field: json.loadingExperience ?? null, source: "PageSpeed Insights" };
  if (json && json.audits && json.categories) return { lhr: json, field: null, source: "Lighthouse" };
  throw new Error("Not a Lighthouse report or a PageSpeed Insights API response.");
}

/** Failing audits that Lighthouse expects to save time or layout shift, largest saving first. */
export function topFixes(lhr, top = 8) {
  const fixes = [];
  for (const audit of Object.values(lhr.audits ?? {})) {
    if (!audit || METRIC_AUDITS.has(audit.id)) continue;
    if (audit.score === null || audit.score === undefined || audit.score >= 0.9) continue;
    if (["informative", "notApplicable", "manual", "error"].includes(audit.scoreDisplayMode)) continue;
    const s = audit.metricSavings ?? {};
    const ms = Math.max(s.LCP ?? 0, s.FCP ?? 0, s.TBT ?? 0, s.INP ?? 0, audit.details?.overallSavingsMs ?? 0);
    const cls = s.CLS ?? 0;
    if (ms <= 0 && cls <= 0) continue;
    const helps = ["LCP", "FCP", "TBT", "INP", "CLS"].filter((k) => (s[k] ?? 0) > 0);
    fixes.push({ id: audit.id, title: audit.title ?? audit.id, savingsMs: Math.round(ms), cls, helps, displayValue: audit.displayValue ?? "" });
  }
  // Layout shift savings are a different unit: rank 0.1 CLS like 1 second.
  const weight = (f) => f.savingsMs + f.cls * 10000;
  return fixes.sort((a, b) => weight(b) - weight(a) || a.id.localeCompare(b.id)).slice(0, top);
}

/**
 * Core Web Vitals pass when LCP, INP and CLS are all good at the 75th percentile.
 * Without INP data, the assessment uses LCP and CLS, as PageSpeed Insights does.
 */
export function assess(fieldMetrics) {
  const by = Object.fromEntries(fieldMetrics.map((m) => [m.metric, m.rating]));
  const core = ["LCP", "INP", "CLS"].filter((m) => by[m]);
  if (!by.LCP || !by.CLS) return "not enough data";
  return core.every((m) => by[m] === "good") ? "passed" : "failed";
}

export function summarize(json, top = 8) {
  const { lhr, field, source } = readReport(json);
  const formFactor = lhr.configSettings?.formFactor ?? "";
  const labLimits = formFactor === "desktop" ? { ...THRESHOLDS, ...DESKTOP_LAB_THRESHOLDS } : THRESHOLDS;
  const lab = LAB.map(([metric, id]) => {
    const value = lhr.audits?.[id]?.numericValue;
    return { metric, value: value ?? null, rating: rate(metric, value, labLimits) };
  });
  let fieldData = null;
  if (field && field.metrics && Object.keys(field.metrics).length) {
    const metrics = FIELD.filter(([, key]) => Number.isFinite(field.metrics[key]?.percentile)).map(([metric, key, scale]) => {
      const value = field.metrics[key].percentile / scale;
      return { metric, value, rating: rate(metric, value) };
    });
    fieldData = { scope: field.origin_fallback ? "whole site (origin)" : "this URL", assessment: assess(metrics), metrics };
  }
  const score = lhr.categories?.performance?.score;
  return {
    source,
    url: lhr.finalDisplayedUrl ?? lhr.finalUrl ?? lhr.requestedUrl ?? "",
    lighthouseVersion: lhr.lighthouseVersion ?? "",
    formFactor,
    runtimeError: lhr.runtimeError?.code ? `${lhr.runtimeError.code}: ${lhr.runtimeError.message ?? ""}`.trim() : null,
    score: typeof score === "number" ? Math.round(score * 100) : null,
    lab,
    field: fieldData,
    fixes: topFixes(lhr, top),
  };
}

export function formatMarkdown(s) {
  const out = [];
  out.push(`## Speed summary: ${s.url}`);
  out.push("");
  out.push(`${s.source} ${s.lighthouseVersion}, ${s.formFactor || "unknown device"}. Performance score: ${s.score ?? "n/a"}/100 (lab test; it varies between runs).`);
  out.push("");
  if (s.runtimeError) {
    out.push(`**Lighthouse could not test the page properly:** ${s.runtimeError}. The numbers below are not reliable; fix this and run the test again.`);
    out.push("");
  }
  if (s.field) {
    out.push(`### Real visitors (Chrome UX Report, 75th percentile, ${s.field.scope})`);
    out.push("");
    out.push("| Metric | Value | Rating |");
    out.push("|---|---|---|");
    for (const m of s.field.metrics) out.push(`| ${m.metric} | ${formatValue(m.metric, m.value)} | ${m.rating} |`);
    out.push("");
    out.push(`Core Web Vitals assessment: ${s.field.assessment}.`);
  } else {
    out.push("### Real visitors");
    out.push("");
    out.push("No field data in this report. Use the PageSpeed Insights API, or say the lab test is all there is.");
  }
  out.push("");
  out.push("### Lab test");
  out.push("");
  out.push("| Metric | Value | Rating |");
  out.push("|---|---|---|");
  for (const m of s.lab) out.push(`| ${m.metric} | ${formatValue(m.metric, m.value)} | ${m.rating} |`);
  out.push("");
  out.push("### Biggest savings (Lighthouse estimates)");
  out.push("");
  if (!s.fixes.length) out.push("No failing audit with an estimated saving.");
  else {
    out.push("| # | Audit | Estimated saving | Helps | Detail |");
    out.push("|---|---|---|---|---|");
    s.fixes.forEach((f, i) => {
      const saving = [f.savingsMs ? `${formatValue("LCP", f.savingsMs)}` : "", f.cls ? `CLS ${f.cls.toFixed(2)}` : ""].filter(Boolean).join(", ");
      out.push(`| ${i + 1} | ${f.title.replace(/\|/g, "\\|")} (\`${f.id}\`) | ${saving} | ${f.helps.join(", ")} | ${String(f.displayValue).replace(/\|/g, "\\|")} |`);
    });
  }
  return out.join("\n");
}

/** Decode a JSON file saved as UTF-8 (with or without BOM) or UTF-16 (PowerShell's > writes UTF-16LE). */
export function decodeJson(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder("utf-16le").decode(buf.subarray(2));
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder("utf-16be").decode(buf.subarray(2));
  const text = new TextDecoder("utf-8").decode(buf);
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

const HELP = `Usage: node summarize.mjs <report.json> [--top 8] [--json]

Summarizes a Lighthouse JSON report or a PageSpeed Insights API response.
  --top N   how many fixes to list (default 8)
  --json    print JSON instead of Markdown`;

export function main(argv = process.argv.slice(2), out = console) {
  let file = null;
  let top = 8;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") { out.log(HELP); return 0; }
    if (a === "--json") json = true;
    else if (a === "--top" || a.startsWith("--top=")) {
      const n = Number(a.includes("=") ? a.slice(6) : argv[++i]);
      if (!Number.isInteger(n) || n < 1 || n > 50) { out.error(`--top must be a whole number from 1 to 50\n\n${HELP}`); return 2; }
      top = n;
    } else if (a.startsWith("-")) { out.error(`Unknown option: ${a}\n\n${HELP}`); return 2; }
    else if (file) { out.error("Give one file at a time."); return 2; }
    else file = a;
  }
  if (!file) { out.error(`A report file is required.\n\n${HELP}`); return 2; }
  let data;
  try {
    data = JSON.parse(decodeJson(readFileSync(file)));
  } catch (err) {
    out.error(`Cannot read ${file}: ${err.code ?? err.message}`);
    return 2;
  }
  let s;
  try {
    s = summarize(data, top);
  } catch (err) {
    out.error(err.message);
    return 2;
  }
  out.log(json ? JSON.stringify(s, null, 2) : formatMarkdown(s));
  return 0;
}

function isMain() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) process.exitCode = main();
