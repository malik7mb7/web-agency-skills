import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import {
  analyzeHtml, analyzeRobots, sitemapHosts, cleanHtml, findTags, decodeEntities,
  runChecks, summarize, formatMarkdown, parseArgs, cell, main,
} from "../skills/site-launch-check/scripts/launch-check.mjs";

const GOOD_HTML = `<!doctype html>
<html lang="en" dir="ltr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cedar Dental Clinic | Family dentist</title>
<meta name="description" content="Family and emergency dental care with online booking, open six days a week, near the city centre.">
<link rel="canonical" href="https://site.test/">
<meta property="og:title" content="Cedar Dental Clinic"><meta property="og:image" content="https://site.test/og.jpg">
<link rel="icon" href="/favicon.svg">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC123XYZ"></script>
<script>var s = "<h1>not a heading</h1>";</script>
</head><body><!-- <h1>old</h1> --><h1>Gentle dental care</h1><img src="/a.jpg" alt=""></body></html>`;

const byId = (results) => Object.fromEntries(results.map((r) => [r.id, r]));

test("a well-formed page passes every HTML check", () => {
  const r = byId(analyzeHtml(GOOD_HTML, "https://site.test/"));
  for (const id of ["html-lang", "viewport", "title", "meta-description", "meta-robots", "h1", "canonical", "open-graph", "favicon", "mixed-content", "analytics"]) {
    assert.equal(r[id].result, "PASS", `${id}: ${r[id].evidence}`);
  }
  assert.equal(r.analytics.evidence, "Google Analytics 4");
  assert.match(r.h1.evidence, /^1 <h1>/);
});

test("finds the classic staging leftovers", () => {
  const html = `<html><head><title>Home</title><meta name="robots" content="noindex, nofollow">
  <link rel="canonical" href="https://staging.site.test/"><link rel="stylesheet" href="http://site.test/style.css">
  </head><body><img src="http://site.test/a.jpg" srcset="http://site.test/a.jpg 1x, https://site.test/b.jpg 2x">
  <a href="http://other.test/">a normal link is not mixed content</a><h1>A</h1><h1>B</h1></body></html>`;
  const r = byId(analyzeHtml(html, "https://site.test/"));
  assert.equal(r["meta-robots"].result, "FAIL");
  assert.equal(r.canonical.result, "FAIL");
  assert.match(r.canonical.evidence, /staging/);
  assert.equal(r["mixed-content"].result, "FAIL");
  assert.match(r["mixed-content"].evidence, /^2 http:\/\/ resource/);
  assert.equal(r.h1.result, "WARN");
  assert.equal(r.title.result, "WARN");
  assert.equal(r["html-lang"].result, "WARN");
  assert.equal(r.analytics.result, "WARN");
});

test("title length counts characters, not bytes (Arabic)", () => {
  const html = '<html lang="ar" dir="rtl"><head><title>عيادة الأرز لطب الأسنان</title></head><body></body></html>';
  const r = byId(analyzeHtml(html, "https://site.test/"));
  assert.equal(r.title.result, "PASS");
  assert.match(r.title.evidence, /\(23 characters\)/);
  assert.match(r["html-lang"].evidence, /dir="rtl"/);
});

test("HTML helpers handle comments, scripts, entities and attribute quoting", () => {
  assert.equal(decodeEntities("a &amp; b &#x41;&#66; &nbsp;&bogus;"), "a & b AB  &bogus;");
  assert.ok(!cleanHtml("<!-- <h1>x</h1> --><script>'<h1>'</script>").includes("<h1>"));
  const [meta] = findTags(`<meta name=description content='It&apos;s "fine"'>`, "meta");
  assert.equal(meta.content, `It's "fine"`);
  assert.equal(findTags('<link rel="icon" data-x=">" href="/i.png">', "link")[0].href, "/i.png");
});

test("robots.txt: only a site-wide Disallow for all crawlers fails", () => {
  assert.equal(analyzeRobots("User-agent: *\nDisallow: /\n").blocksAll, true);
  assert.equal(analyzeRobots("User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\n").blocksAll, false);
  assert.equal(analyzeRobots("User-agent: BadBot\nDisallow: /\n\nUser-agent: *\nDisallow:\n").blocksAll, false);
  assert.equal(analyzeRobots("User-agent: Googlebot\nUser-agent: *\nDisallow: / # staging\n").blocksAll, true);
  assert.equal(analyzeRobots("User-agent: *\nAllow: /\nUser-agent: x\nDisallow: /\n").blocksAll, false);
  assert.deepEqual(analyzeRobots("Sitemap: https://site.test/sitemap.xml\nsitemap: https://site.test/s2.xml").sitemaps,
    ["https://site.test/sitemap.xml", "https://site.test/s2.xml"]);
});

test("sitemapHosts lists every host in <loc>", () => {
  const xml = "<urlset><url><loc>https://site.test/a</loc></url><url><loc> https://staging.site.test/b?x=1&amp;y=2 </loc></url></urlset>";
  assert.deepEqual(sitemapHosts(xml), ["site.test", "staging.site.test"]);
});

test("table cells escape pipes and show HTML as code", () => {
  assert.equal(cell("a | b"), "a \\| b");
  assert.equal(cell('<html lang="en">'), '`<html lang="en">`');
  assert.equal(cell("line\nbreak"), "line break");
});

test("parseArgs adds https:// and rejects bad input", () => {
  assert.equal(parseArgs(["example.com"]).url, "https://example.com/");
  assert.equal(parseArgs(["http://example.com/x", "--json", "--timeout=5000"]).timeout, 5000);
  assert.throws(() => parseArgs([]), /required/);
  assert.throws(() => parseArgs(["ftp://example.com"]), /http/);
  assert.throws(() => parseArgs(["a.com", "b.com"]), /one URL/);
  assert.throws(() => parseArgs(["a.com", "--timeout", "5"]), /timeout/);
  assert.throws(() => parseArgs(["a.com", "--nope"]), /Unknown/);
});

// A fake network: exact URL -> response.
function fakeFetch(routes) {
  const seen = [];
  const fn = async (url) => {
    seen.push(url);
    const route = routes[url];
    if (!route) return new Response("not found", { status: 404 });
    if (route instanceof Error) throw route;
    return new Response(route.body ?? "", { status: route.status ?? 200, headers: { "content-type": "text/html; charset=utf-8", ...route.headers } });
  };
  fn.seen = seen;
  return fn;
}

const okTls = async () => ({ days: 80, validTo: "Mar 1 00:00:00 2027 GMT", authorized: true, error: null });

test("a healthy HTTPS site gets a GO", async () => {
  const fetch = fakeFetch({
    "http://site.test/": { status: 301, headers: { location: "https://site.test/" } },
    "https://site.test/": { body: GOOD_HTML, headers: { "strict-transport-security": "max-age=31536000" } },
    "https://site.test/robots.txt": { body: "User-agent: *\nDisallow: /wp-admin/\nSitemap: https://site.test/wp-sitemap.xml\n" },
    "https://site.test/wp-sitemap.xml": { body: "<sitemapindex><sitemap><loc>https://site.test/wp-sitemap-posts-page-1.xml</loc></sitemap></sitemapindex>" },
  });
  const report = await runChecks("https://site.test/", { fetch, tls: okTls, missingPath: "/missing-page" });
  const r = byId(report.results);
  for (const res of report.results) assert.equal(res.result, "PASS", `${res.id}: ${res.evidence}`);
  assert.match(r["https-redirect"].evidence, /http:\/\/site.test\/ \(301\) → https:\/\/site.test\/ \(200\)/);
  assert.equal(r.sitemap.evidence, "https://site.test/wp-sitemap.xml");
  assert.equal(summarize(report.results).verdict, "GO");
  const md = formatMarkdown(report, "2026-12-10");
  assert.match(md, /^## Launch check: https:\/\/site.test\/ \(2026-12-10\)/);
  assert.match(md, /\*\*Automated verdict: GO\*\* \(20 pass, 0 fail, 0 warn, 0 manual\)/);
});

test("a site still in staging mode gets a NO-GO with the reasons", async () => {
  const html = GOOD_HTML.replace('<link rel="icon" href="/favicon.svg">', "");
  const fetch = fakeFetch({
    "http://site.test/": { status: 302, headers: { location: "http://www.site.test/" } },
    "http://www.site.test/": { status: 302, headers: { location: "https://www.site.test/" } },
    "https://www.site.test/": { status: 302, headers: { location: "https://site.test/" } },
    "https://site.test/": { body: html, headers: { "x-robots-tag": "noindex" } },
    "https://site.test/robots.txt": { body: "User-agent: *\nDisallow: /\n" },
    "https://site.test/sitemap.xml": { body: "<urlset><url><loc>https://staging.site.test/</loc></url></urlset>" },
    "https://site.test/missing-page": { status: 200, body: "home page" },
  });
  const tls = async () => ({ days: 9, validTo: "Dec 19 00:00:00 2026 GMT", authorized: true, error: null });
  const report = await runChecks("https://site.test/", { fetch, tls, missingPath: "/missing-page" });
  const r = byId(report.results);
  assert.equal(r["https-redirect"].result, "WARN"); // ends on https but with 302s
  assert.equal(r["redirect-hops"].result, "WARN"); // 3 hops
  assert.equal(r.hsts.result, "WARN");
  assert.equal(r["tls-certificate"].result, "FAIL");
  assert.equal(r["x-robots-tag"].result, "FAIL");
  assert.equal(r["robots-txt"].result, "FAIL");
  assert.equal(r.sitemap.result, "FAIL");
  assert.match(r.sitemap.evidence, /staging.site.test/);
  assert.equal(r["not-found"].result, "FAIL");
  assert.match(r["not-found"].fix, /soft 404/);
  assert.equal(r.favicon.result, "WARN");
  assert.equal(summarize(report.results).verdict, "NO-GO");
});

test("untrusted certificates fail; an icon file without a link passes; redirecting 404s fail", async () => {
  const html = GOOD_HTML.replace('<link rel="icon" href="/favicon.svg">', "");
  const fetch = fakeFetch({
    "http://site.test/": new Error("connect ECONNREFUSED"),
    "https://site.test/": { body: html },
    "https://site.test/favicon.ico": { body: "icon" },
    "https://site.test/missing-page": { status: 301, headers: { location: "https://site.test/" } },
  });
  const tls = async () => ({ days: 200, validTo: "x", authorized: false, error: "SELF_SIGNED_CERT_IN_CHAIN" });
  const r = byId((await runChecks("https://site.test/", { fetch, tls, missingPath: "/missing-page" })).results);
  assert.equal(r["https-redirect"].result, "MANUAL");
  assert.equal(r["tls-certificate"].result, "FAIL");
  assert.match(r["tls-certificate"].evidence, /SELF_SIGNED/);
  assert.equal(r.favicon.result, "PASS");
  assert.equal(r["not-found"].result, "FAIL");
  assert.equal(r["robots-txt"].result, "WARN");
  assert.equal(r.sitemap.result, "WARN");
});

test("end to end over real HTTP with a local server: plain HTTP fails, exit code 1", async () => {
  const server = createServer((req, res) => {
    if (req.url === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end(GOOD_HTML); return; }
    if (req.url === "/robots.txt") { res.writeHead(200); res.end("User-agent: *\nDisallow:\n"); return; }
    res.writeHead(404); res.end("missing");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  try {
    const lines = [];
    const code = await main([url], { log: (s) => lines.push(s), error: (s) => lines.push(s) });
    assert.equal(code, 1);
    const out = lines.join("\n");
    assert.match(out, /\| Home page loads \| PASS \|/);
    assert.match(out, /\| HTTP redirects to HTTPS \| FAIL \|/);
    assert.match(out, /\| TLS certificate valid \| FAIL \| final URL is not HTTPS/);
    assert.match(out, /\| Missing pages return 404 \| PASS \|/);
    assert.match(out, /Automated verdict: NO-GO/);

    const jsonLines = [];
    await main([url, "--json"], { log: (s) => jsonLines.push(s), error: (s) => jsonLines.push(s) });
    const parsed = JSON.parse(jsonLines.join("\n"));
    assert.equal(parsed.summary.verdict, "NO-GO");
    assert.ok(Array.isArray(parsed.results));
  } finally {
    server.close();
  }
});

test("an unreachable site exits with code 2", async () => {
  const lines = [];
  const fetch = async () => { throw new TypeError("fetch failed", { cause: new Error("getaddrinfo ENOTFOUND nope.test") }); };
  const code = await main(["https://nope.test/"], { log: (s) => lines.push(s), error: (s) => lines.push(s) }, { fetch });
  assert.equal(code, 2);
  assert.match(lines.join(), /ENOTFOUND/);
});
