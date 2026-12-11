import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyzeHtml, analyzeRobots, hasNoindex, stripComments, isCertError, readText, runChecks, main,
} from "../skills/site-launch-check/scripts/launch-check.mjs";

const byId = (results) => Object.fromEntries(results.map((r) => [r.id, r]));

const PAGE = (head, body = "<h1>Welcome</h1>") => `<!doctype html><html lang="en"><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cedar Dental Clinic | Family dentist</title>
<meta name="description" content="Family and emergency dental care with online booking, open six days a week, near the city centre.">
<link rel="canonical" href="https://site.test/">
<meta property="og:title" content="Cedar"><meta property="og:image" content="https://site.test/og.jpg">
<link rel="icon" href="/favicon.svg">
${head}</head><body>${body}</body></html>`;

function fakeFetch(routes) {
  return async (url) => {
    const route = routes[url];
    if (!route) return new Response("not found", { status: 404 });
    if (route instanceof Error) throw route;
    if (typeof route === "function") return route();
    return new Response(route.body ?? "", {
      status: route.status ?? 200,
      headers: { "content-type": "text/html; charset=utf-8", ...route.headers },
    });
  };
}

const okTls = async () => ({ days: 80, validTo: "Mar 1 00:00:00 2027 GMT", authorized: true, error: null });

test("hasNoindex reads directives, not words inside values", () => {
  assert.equal(hasNoindex("noindex, nofollow"), true);
  assert.equal(hasNoindex("NONE"), true);
  assert.equal(hasNoindex("googlebot: noindex"), true);
  assert.equal(hasNoindex("max-image-preview:none"), false);
  assert.equal(hasNoindex("index, follow, max-snippet:-1, max-video-preview:-1"), false);
  assert.equal(hasNoindex("googlebot: max-image-preview:none"), false);
  assert.equal(hasNoindex(null), false);
});

test("stripComments keeps <!-- inside a script and drops real comments", () => {
  const html = '<script>var a = "<!-- x -->";</script><!-- <script src="https://www.googletagmanager.com/gtag/js"></script> --><p>ok</p>';
  const out = stripComments(html);
  assert.match(out, /var a = "<!-- x -->"/);
  assert.doesNotMatch(out, /googletagmanager/);
  assert.match(out, /<p>ok<\/p>/);
});

test("analytics inside an HTML comment does not count", () => {
  const html = PAGE('<!-- <script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC123XYZ"></script> -->');
  assert.equal(byId(analyzeHtml(html, "https://site.test/")).analytics.result, "WARN");
});

test("a G- string in page text is not Google Analytics; a gtag config call is", () => {
  assert.equal(byId(analyzeHtml(PAGE("", "<h1>Model G-ABC1234 in stock</h1>"), "https://site.test/")).analytics.result, "WARN");
  const tag = PAGE("<script>gtag('config', 'G-ABC1234');</script>");
  assert.equal(byId(analyzeHtml(tag, "https://site.test/")).analytics.evidence, "Google Analytics 4");
});

test("the title comes from <head>, not from an inline SVG title", () => {
  const html = PAGE("", '<svg><title>x</title></svg><h1>Hi</h1>');
  assert.match(byId(analyzeHtml(html, "https://site.test/")).title.evidence, /Cedar Dental Clinic/);
});

test("max-image-preview:none in the robots meta is still indexable", () => {
  const html = PAGE('<meta name="robots" content="max-image-preview:none">');
  assert.equal(byId(analyzeHtml(html, "https://site.test/"))["meta-robots"].result, "PASS");
});

test("a canonical on http:// for an https:// page is a WARN", () => {
  const html = PAGE("").replace('href="https://site.test/"', 'href="http://site.test/"');
  const r = byId(analyzeHtml(html, "https://site.test/"));
  assert.equal(r.canonical.result, "WARN");
  assert.match(r.canonical.fix, /https:\/\//);
});

test("mixed content covers poster, object, modulepreload, manifest, form action and CSS url()", () => {
  const html = PAGE(
    '<link rel="modulepreload" href="http://cdn.test/m.js"><link rel="manifest" href="http://cdn.test/site.webmanifest">' +
      "<style>.hero{background:url('http://cdn.test/bg.jpg')}</style>",
    '<h1>Hi</h1><video poster="http://cdn.test/p.jpg"></video><object data="http://cdn.test/o.pdf"></object>' +
      '<form action="http://site.test/send"></form><div style="background-image: url(http://cdn.test/d.png)"></div>' +
      "<!-- <img src=\"http://old.test/x.jpg\"> -->",
  );
  const r = byId(analyzeHtml(html, "https://site.test/"))["mixed-content"];
  assert.equal(r.result, "FAIL");
  assert.match(r.evidence, /^7 http:\/\/ resource/);
  assert.doesNotMatch(r.evidence, /old\.test/);
});

test("robots.txt: Disallow /* blocks; an Allow: / in the same group or another agent does not", () => {
  assert.deepEqual(analyzeRobots("User-agent: *\nDisallow: /*\n"), { blocksAll: true, blockRule: "Disallow: /*", sitemaps: [] });
  assert.equal(analyzeRobots("User-agent: *\nDisallow: /\nAllow: /\n").blocksAll, false);
  assert.equal(analyzeRobots("User-agent: BadBot\nDisallow: /\n\nUser-agent: *\nDisallow: /wp-admin/\n").blocksAll, false);
  assert.equal(analyzeRobots("User-agent: Googlebot\nUser-agent: *\nDisallow: /\n").blocksAll, true);
  assert.equal(analyzeRobots("User-agent: *\nAllow: /\n\nUser-agent: *\nDisallow: /\n").blocksAll, true);
});

test("isCertError recognises certificate errors in the cause", () => {
  const err = new TypeError("fetch failed", { cause: Object.assign(new Error("self-signed certificate in certificate chain"), { code: "SELF_SIGNED_CERT_IN_CHAIN" }) });
  assert.equal(isCertError(err), true);
  assert.equal(isCertError(new TypeError("fetch failed", { cause: { code: "ECONNREFUSED" } })), false);
});

test("a certificate error on the page gives a FAIL report, not a crash", async () => {
  const certErr = new TypeError("fetch failed", { cause: Object.assign(new Error("certificate has expired"), { code: "CERT_HAS_EXPIRED" }) });
  const tls = async () => ({ days: -3, validTo: "Dec 7 00:00:00 2026 GMT", authorized: false, error: "CERT_HAS_EXPIRED" });
  const report = await runChecks("https://site.test/", { fetch: fakeFetch({ "https://site.test/": certErr }), tls });
  const r = byId(report.results);
  assert.equal(r["final-status"].result, "FAIL");
  assert.match(r["final-status"].evidence, /CERT_HAS_EXPIRED/);
  assert.equal(r["tls-certificate"].result, "FAIL");
  const lines = [];
  const code = await main(["https://site.test/"], { log: (s) => lines.push(s), error: (s) => lines.push(s) }, { fetch: fakeFetch({ "https://site.test/": certErr }), tls });
  assert.equal(code, 1);
});

test("relative Location headers and a cross-host redirect are followed", async () => {
  const fetch = fakeFetch({
    "https://site.test/": { status: 301, headers: { location: "/en/" } },
    "https://site.test/en/": { status: 302, headers: { location: "https://www.site.test/en/" } },
    "https://www.site.test/en/": { body: PAGE("").replace('href="https://site.test/"', 'href="https://www.site.test/en/"') },
  });
  const r = byId((await runChecks("https://site.test/", { fetch, tls: okTls, missingPath: "/nope" })).results);
  assert.equal(r["final-status"].result, "PASS");
  assert.match(r["final-status"].evidence, /https:\/\/site.test\/ \(301\) → https:\/\/site.test\/en\/ \(302\) → https:\/\/www.site.test\/en\/ \(200\)/);
  assert.equal(r.canonical.result, "PASS");
});

test("a maintenance page (503) or non-HTML answer skips the HTML rows", async () => {
  const fetch = fakeFetch({ "https://site.test/": { status: 503, body: "<h1>Back soon</h1>" } });
  const r = byId((await runChecks("https://site.test/", { fetch, tls: okTls, missingPath: "/nope" })).results);
  assert.equal(r["final-status"].result, "FAIL");
  assert.equal(r["html-checks"].result, "MANUAL");
  assert.equal(r.title, undefined);

  const json = fakeFetch({ "https://site.test/": { body: "{}", headers: { "content-type": "application/json" } } });
  const r2 = byId((await runChecks("https://site.test/", { fetch: json, tls: okTls, missingPath: "/nope" })).results);
  assert.match(r2["html-checks"].evidence, /application\/json/);
});

test("a body that breaks while streaming gives a MANUAL page-read row", async () => {
  const broken = () => new Response(new ReadableStream({
    start(c) { c.enqueue(new TextEncoder().encode("<html>")); c.error(new Error("socket hang up")); },
  }), { status: 200, headers: { "content-type": "text/html" } });
  const r = byId((await runChecks("https://site.test/", { fetch: fakeFetch({ "https://site.test/": broken }), tls: okTls, missingPath: "/nope" })).results);
  assert.equal(r["page-read"].result, "MANUAL");
  assert.match(r["page-read"].evidence, /socket hang up/);
});

test("readText stops at the byte limit", async () => {
  const text = await readText(new Response("x".repeat(5000)), 1000);
  assert.equal(text.length, 1000);
});

test("a missing page that adds a trailing slash and then answers 404 passes", async () => {
  const fetch = fakeFetch({
    "https://site.test/": { body: PAGE("") },
    "https://site.test/nope": { status: 301, headers: { location: "/nope/" } },
  });
  const r = byId((await runChecks("https://site.test/", { fetch, tls: okTls, missingPath: "/nope" })).results);
  assert.equal(r["not-found"].result, "PASS");
  assert.match(r["not-found"].evidence, /\/nope\/ \(404\)/);
});

test("a missing page that redirects to the home page fails with the right advice", async () => {
  const fetch = fakeFetch({
    "https://site.test/": { body: PAGE("") },
    "https://site.test/nope": { status: 302, headers: { location: "/" } },
  });
  const r = byId((await runChecks("https://site.test/", { fetch, tls: okTls, missingPath: "/nope" })).results);
  assert.equal(r["not-found"].result, "FAIL");
  assert.match(r["not-found"].fix, /redirect to the home page/);
});

test("robots.txt evidence names the blocking rule once", async () => {
  const fetch = fakeFetch({
    "https://site.test/": { body: PAGE("") },
    "https://site.test/robots.txt": { body: "User-agent: *\nDisallow: /*\n", headers: { "content-type": "text/plain" } },
  });
  const r = byId((await runChecks("https://site.test/", { fetch, tls: okTls, missingPath: "/nope" })).results);
  assert.equal(r["robots-txt"].result, "FAIL");
  assert.equal(r["robots-txt"].evidence, '"Disallow: /*" for User-agent: *');
});

test("a sitemap that robots.txt lists on another host is not fetched", async () => {
  const seen = [];
  const routes = fakeFetch({
    "https://site.test/": { body: PAGE("") },
    "https://site.test/robots.txt": { body: "User-agent: *\nDisallow:\nSitemap: http://10.0.0.5/internal.xml\n", headers: { "content-type": "text/plain" } },
    "http://10.0.0.5/internal.xml": { body: "<urlset></urlset>" },
  });
  const fetch = (url) => { seen.push(url); return routes(url); };
  const r = byId((await runChecks("https://site.test/", { fetch, tls: okTls, missingPath: "/nope" })).results);
  assert.deepEqual([...new Set(seen.map((u) => new URL(u).host))], ["site.test"]);
  assert.equal(r.sitemap.result, "MANUAL");
  assert.match(r.sitemap.evidence, /10\.0\.0\.5/);

  const same = fakeFetch({
    "https://site.test/": { body: PAGE("") },
    "https://site.test/robots.txt": { body: "User-agent: *\nDisallow:\nSitemap: /maps/index.xml\n", headers: { "content-type": "text/plain" } },
    "https://site.test/maps/index.xml": { body: "<sitemapindex></sitemapindex>" },
  });
  const r2 = byId((await runChecks("https://site.test/", { fetch: same, tls: okTls, missingPath: "/nope" })).results);
  assert.equal(r2.sitemap.result, "PASS");
  assert.equal(r2.sitemap.evidence, "https://site.test/maps/index.xml");
});

test("the mixed-content fix asks for a backup, a dry run, guid skipped and the owner's yes", () => {
  const fix = byId(analyzeHtml(PAGE('<script src="http://cdn.test/x.js"></script>'), "https://site.test/"))["mixed-content"].fix;
  assert.match(fix, /backup/);
  assert.match(fix, /--skip-columns=guid/);
  assert.match(fix, /--dry-run/);
  assert.match(fix, /owner says yes/);
});

test("more than ten redirects is reported as unreachable (exit 2)", async () => {
  const loop = fakeFetch({ "https://site.test/": { status: 302, headers: { location: "/" } } });
  const lines = [];
  const code = await main(["https://site.test/"], { log: (s) => lines.push(s), error: (s) => lines.push(s) }, { fetch: loop, tls: okTls });
  assert.equal(code, 2);
  assert.match(lines.join("\n"), /more than 10 redirects/);
});

test("redirects of the robots, sitemap, icon and 404 requests are not followed to another host", async () => {
  const seen = [];
  const away = (path) => ({ status: 302, headers: { location: `http://169.254.169.254${path}` } });
  const routes = fakeFetch({
    "https://site.test/": { body: PAGE("").replace('<link rel="icon" href="/favicon.svg">', "") },
    "http://site.test/": away("/http"),
    "https://site.test/robots.txt": away("/robots"),
    "https://site.test/sitemap.xml": away("/sitemap"),
    "https://site.test/favicon.ico": away("/icon"),
    "https://site.test/nope": away("/nope"),
  });
  const fetch = (url) => { seen.push(url); return routes(url); };
  const r = byId((await runChecks("https://site.test/", { fetch, tls: okTls, missingPath: "/nope" })).results);
  assert.deepEqual([...new Set(seen.map((u) => new URL(u).host))], ["site.test"]);
  for (const id of ["robots-txt", "not-found", "https-redirect"]) {
    assert.equal(r[id].result, "MANUAL", id);
    assert.match(r[id].evidence, /redirects to another host: http:\/\/169\.254\.169\.254\//, id);
  }
  assert.equal(r.favicon.result, "WARN");
});

test("a gzipped sitemap is read", async () => {
  const { gzipSync } = await import("node:zlib");
  const xml = '<?xml version="1.0"?><urlset><url><loc>https://site.test/</loc></url></urlset>';
  const fetch = fakeFetch({
    "https://site.test/": { body: PAGE("") },
    "https://site.test/robots.txt": { body: "User-agent: *\nDisallow:\nSitemap: https://site.test/sitemap.xml.gz\n", headers: { "content-type": "text/plain" } },
    "https://site.test/sitemap.xml.gz": () => new Response(gzipSync(xml), { headers: { "content-type": "application/x-gzip" } }),
  });
  const r = byId((await runChecks("https://site.test/", { fetch, tls: okTls, missingPath: "/nope" })).results);
  assert.equal(r.sitemap.result, "PASS", r.sitemap.evidence);
  assert.equal(r.sitemap.evidence, "https://site.test/sitemap.xml.gz");
});

test("a googlebot noindex meta tag fails the indexable check", () => {
  const r = byId(analyzeHtml(PAGE('<meta name="googlebot" content="noindex">'), "https://site.test/"));
  assert.equal(r["meta-robots"].result, "FAIL");
  assert.match(r["meta-robots"].evidence, /googlebot/);
});
