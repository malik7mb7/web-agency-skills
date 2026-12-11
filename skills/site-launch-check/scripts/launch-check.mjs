#!/usr/bin/env node
// launch-check: automated pre-launch checks for one website URL.
// Zero dependencies. Node.js 22+. Makes a few GET requests to the site plus one TLS connection,
// and nothing else. Only the redirects of the start URL may lead to another host (they decide the
// final address); the other requests stop when a redirect leaves the start or final host.
//
// Usage: node launch-check.mjs <url> [--json] [--timeout 15000]
// Exit codes: 0 no failures, 1 at least one FAIL, 2 bad input or the site could not be reached.

import { connect } from "node:tls";
import { gunzipSync } from "node:zlib";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const USER_AGENT = "web-agency-skills-launch-check/0.1 (+https://github.com/malik7mb7/web-agency-skills)";
const MAX_HOPS = 10;
const MAX_BODY_BYTES = 5 * 1024 * 1024;

// ---------- HTML helpers ----------

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/**
 * Remove comments and the contents of script, style, template and noscript blocks (the tags stay).
 * One pass, so whichever comes first wins: "<!--" inside a script does not hide the rest of the page.
 */
export function cleanHtml(html) {
  return html.replace(/<!--[\s\S]*?(?:-->|$)|(<(script|style|template|noscript)\b[^>]*>)[\s\S]*?(<\/\2\s*>|$)/gi,
    (m, open, name, close) => (open ? open + close : ""));
}

/** Remove only comments (same one-pass rule), keeping script contents. */
export function stripComments(html) {
  return html.replace(/<!--[\s\S]*?(?:-->|$)|(<(script|style)\b[^>]*>[\s\S]*?(?:<\/\2\s*>|$))/gi, (m, block) => block ?? "");
}

const VALUE_DIRECTIVES = new Set(["max-snippet", "max-image-preview", "max-video-preview", "unavailable_after", "indexifembedded"]);

/** Does a robots meta or X-Robots-Tag value say noindex (or none)? "max-image-preview:none" does not. */
export function hasNoindex(value) {
  if (!value) return false;
  for (const part of value.toLowerCase().split(",")) {
    let d = part.trim();
    const m = d.match(/^([a-z0-9_-]+)\s*:\s*(.+)$/);
    if (m) {
      if (VALUE_DIRECTIVES.has(m[1])) continue;
      d = m[2].trim(); // "googlebot: noindex"
    }
    if (d === "noindex" || d === "none") return true;
  }
  return false;
}

function parseAttrs(source) {
  const attrs = {};
  const re = /([^\s"'=<>\/`]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const m of source.matchAll(re)) {
    const key = m[1].toLowerCase();
    if (!(key in attrs)) attrs[key] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return attrs;
}

/** All opening tags with this name, as attribute objects. */
export function findTags(html, name) {
  const re = new RegExp(`<${name}(?=[\\s/>])((?:"[^"]*"|'[^']*'|[^'">])*)>`, "gi");
  return [...html.matchAll(re)].map((m) => parseAttrs(m[1]));
}

function innerTexts(html, name) {
  const re = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}\\s*>`, "gi");
  return [...html.matchAll(re)].map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim());
}

const length = (s) => [...s].length;

function metaContent(metas, key, value) {
  const tag = metas.find((m) => (m[key] ?? "").toLowerCase() === value);
  return tag ? (tag.content ?? "").trim() : null;
}

function hasRel(attrs, word) {
  return (attrs.rel ?? "").toLowerCase().split(/\s+/).includes(word);
}

const ANALYTICS = [
  [/googletagmanager\.com\/(gtm\.js|ns\.html)/i, "Google Tag Manager"],
  [/googletagmanager\.com\/gtag\/js|gtag\(\s*['"]config['"]\s*,\s*['"]G-/i, "Google Analytics 4"],
  [/plausible\.io\/js|data-domain=.*plausible/i, "Plausible"],
  [/matomo\.(js|php)|_paq\.push/i, "Matomo"],
  [/clarity\.ms\/tag/i, "Microsoft Clarity"],
  [/usefathom\.com|cdn\.usefathom/i, "Fathom"],
  [/umami\.is|data-website-id/i, "Umami"],
  [/static\.cloudflareinsights\.com\/beacon/i, "Cloudflare Web Analytics"],
  [/connect\.facebook\.net\/.*fbevents\.js/i, "Meta Pixel"],
];

/**
 * Check one HTML page. Pure function: no network.
 * @param {string} html
 * @param {string} pageUrl the final URL the HTML came from
 */
export function analyzeHtml(html, pageUrl) {
  const page = new URL(pageUrl);
  const clean = cleanHtml(html);
  const results = [];
  const add = (id, check, result, evidence, fix = "") => results.push({ id, check, result, evidence, fix: result === "PASS" ? "" : fix });

  const htmlTag = findTags(clean, "html")[0] ?? {};
  add("html-lang", "Page language set", htmlTag.lang ? "PASS" : "WARN",
    htmlTag.lang ? `<html lang="${htmlTag.lang}"${htmlTag.dir ? ` dir="${htmlTag.dir}"` : ""}>` : "no lang attribute on <html>",
    'Add lang to <html>, for example <html lang="en"> or <html lang="ar" dir="rtl">.');

  const metas = findTags(clean, "meta");
  const viewport = metaContent(metas, "name", "viewport");
  add("viewport", "Mobile viewport", viewport ? "PASS" : "WARN", viewport ? `viewport: ${viewport}` : "no viewport meta tag",
    'Add <meta name="viewport" content="width=device-width, initial-scale=1">.');

  const head = clean.match(/<head\b[^>]*>([\s\S]*?)(?:<\/head\s*>|<body\b)/i)?.[1] ?? clean;
  const title = innerTexts(head, "title")[0];
  if (title === undefined || title === "") {
    add("title", "Page title", "FAIL", "no <title> or empty title", "Add a unique <title> of 10 to 60 characters.");
  } else {
    const n = length(title);
    add("title", "Page title", n >= 10 && n <= 60 ? "PASS" : "WARN", `"${title}" (${n} characters)`,
      n > 60 ? "Shorten the title to 60 characters or fewer so search results do not cut it." : "Write a more descriptive title (10 to 60 characters).");
  }

  const desc = metaContent(metas, "name", "description");
  if (!desc) {
    add("meta-description", "Meta description", "WARN", "no meta description", "Add a meta description of 50 to 160 characters that sells the page.");
  } else {
    const n = length(desc);
    add("meta-description", "Meta description", n >= 50 && n <= 160 ? "PASS" : "WARN", `${n} characters`,
      n > 160 ? "Shorten the meta description to 160 characters or fewer." : "Lengthen the meta description to at least 50 characters.");
  }

  // Google also obeys a tag for its own crawler; tags for other named crawlers are not read.
  const robotsTags = ["robots", "googlebot"].map((name) => [name, metaContent(metas, "name", name)]).filter(([, v]) => v !== null);
  const blocking = robotsTags.find(([, v]) => hasNoindex(v));
  const noindex = Boolean(blocking);
  const shown = blocking ?? robotsTags[0];
  add("meta-robots", "Page can be indexed", noindex ? "FAIL" : "PASS", shown ? `<meta name="${shown[0]}" content="${shown[1]}">` : "no robots meta tag (indexable)",
    "Remove noindex from the robots meta tag. On WordPress, untick Settings > Reading > Discourage search engines.");

  const h1s = innerTexts(clean, "h1");
  add("h1", "One main heading (h1)", h1s.length === 1 ? "PASS" : "WARN",
    h1s.length === 0 ? "no <h1>" : `${h1s.length} <h1>: ${h1s.slice(0, 3).map((h) => `"${h.slice(0, 40)}"`).join(", ")}`,
    h1s.length === 0 ? "Give the page one <h1> that names its topic." : "Keep one <h1> per page; make the others <h2>.");

  const links = findTags(clean, "link");
  const canonical = links.find((l) => hasRel(l, "canonical"));
  if (!canonical || !canonical.href) {
    add("canonical", "Canonical URL", "WARN", "no canonical link", 'Add <link rel="canonical" href="..."> with the full live URL.');
  } else {
    let target;
    try { target = new URL(canonical.href, page); } catch { target = null; }
    if (!target) add("canonical", "Canonical URL", "FAIL", `invalid canonical: ${canonical.href}`, "Fix the canonical href.");
    else if (target.host !== page.host) add("canonical", "Canonical URL", "FAIL", `points to another host: ${target.href}`, "Point the canonical to the live domain (it often still points to staging).");
    else if (target.protocol !== page.protocol) add("canonical", "Canonical URL", "WARN", `uses ${target.protocol.slice(0, -1)}: ${target.href}`, `Make the canonical use ${page.protocol.slice(0, -1)}:// like the page.`);
    else add("canonical", "Canonical URL", "PASS", target.href);
  }

  const ogTitle = metaContent(metas, "property", "og:title");
  const ogImage = metaContent(metas, "property", "og:image");
  const ogMissing = [!ogTitle && "og:title", !ogImage && "og:image"].filter(Boolean);
  add("open-graph", "Social preview tags", ogMissing.length ? "WARN" : "PASS",
    ogMissing.length ? `missing ${ogMissing.join(" and ")}` : `og:image ${ogImage}`,
    "Add og:title, og:description and og:image (1200x630 px) so shared links show a preview.");

  const icon = links.find((l) => hasRel(l, "icon") || hasRel(l, "apple-touch-icon"));
  add("favicon", "Favicon", icon ? "PASS" : "WARN", icon ? `<link rel="${icon.rel}" href="${icon.href ?? ""}">` : "no icon link in the page",
    'Add a favicon: <link rel="icon" href="/favicon.svg"> and an apple-touch-icon of 180x180 px.');

  if (page.protocol === "https:") {
    const insecure = [];
    for (const tag of ["script", "img", "iframe", "source", "audio", "video", "embed", "track"]) {
      for (const a of findTags(clean, tag)) {
        for (const value of [a.src, ...(a.srcset ?? "").split(",").map((s) => s.trim().split(/\s+/)[0])]) {
          if (value && /^http:\/\//i.test(value)) insecure.push(value);
        }
      }
    }
    for (const l of links) {
      if (["stylesheet", "icon", "preload", "modulepreload", "manifest"].some((r) => hasRel(l, r)) && /^http:\/\//i.test(l.href ?? "")) insecure.push(l.href);
    }
    const isHttp = (v) => v && /^http:\/\//i.test(v);
    for (const v of findTags(clean, "video")) if (isHttp(v.poster)) insecure.push(v.poster);
    for (const o of findTags(clean, "object")) if (isHttp(o.data)) insecure.push(o.data);
    for (const f of findTags(clean, "form")) if (isHttp(f.action)) insecure.push(f.action);
    const styles = [...stripComments(html).matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>|\sstyle\s*=\s*("[^"]*"|'[^']*')/gi)].map((m) => m[1] ?? m[2]);
    for (const css of styles) {
      for (const m of css.matchAll(/url\(\s*['"]?(http:\/\/[^'")\s]+)/gi)) insecure.push(m[1]);
    }
    const unique = [...new Set(insecure)];
    add("mixed-content", "No mixed content", unique.length ? "FAIL" : "PASS",
      unique.length ? `${unique.length} http:// resource(s): ${unique.slice(0, 3).join(", ")}` : "all resources load over HTTPS",
      "Load these resources over https://. On WordPress, take a database backup, run wp search-replace 'http://domain' 'https://domain' --all-tables --precise --skip-columns=guid --dry-run, read the counts, and run it without --dry-run only after the site owner says yes.");
  }

  const live = stripComments(html);
  const found = ANALYTICS.filter(([re]) => re.test(live)).map(([, name]) => name);
  add("analytics", "Analytics installed", found.length ? "PASS" : "WARN", found.length ? found.join(", ") : "no known analytics or tag manager snippet found",
    "Confirm with the client whether analytics is needed; if it is, install it (and a consent banner where the law requires one).");

  return results;
}

/** Parse robots.txt: does the group for all crawlers block the whole site, and which sitemaps are listed? */
export function analyzeRobots(text) {
  const sitemaps = [];
  const groups = [];
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "sitemap") { if (value) sitemaps.push(value); continue; }
    if (key === "user-agent") {
      if (!current || current.rules.length) { current = { agents: [], rules: [] }; groups.push(current); }
      current.agents.push(value.toLowerCase());
      continue;
    }
    if ((key === "disallow" || key === "allow") && current) current.rules.push({ key, value });
  }
  let blocksAll = false;
  let blockRule = "";
  for (const g of groups.filter((x) => x.agents.includes("*"))) {
    const block = g.rules.find((r) => r.key === "disallow" && (r.value === "/" || r.value === "/*"));
    const allowRoot = g.rules.some((r) => r.key === "allow" && (r.value === "/" || r.value === "/*" || r.value === "/$"));
    if (block && !allowRoot) { blocksAll = true; blockRule = `Disallow: ${block.value}`; }
  }
  return { blocksAll, blockRule, sitemaps };
}

/** Hosts used in <loc> entries of a sitemap. */
export function sitemapHosts(xml) {
  const hosts = new Set();
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
    try { hosts.add(new URL(decodeEntities(m[1])).host); } catch { /* ignore bad loc */ }
  }
  return [...hosts];
}

// ---------- network ----------

async function request(fetchImpl, url, timeout) {
  return fetchImpl(url, {
    redirect: "manual",
    headers: { "user-agent": USER_AGENT, accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" },
    signal: AbortSignal.timeout(timeout),
  });
}

/** A redirect that would leave the site; it is not followed. */
export class OffSiteRedirect extends Error {
  constructor(target) {
    super(`redirects to another host: ${target} (not followed)`);
    this.target = target;
  }
}

/**
 * Follow redirects by hand so every hop is visible.
 * With `allowedHosts`, a redirect to any other host is not requested: OffSiteRedirect is thrown.
 */
export async function follow(fetchImpl, url, timeout, allowedHosts = null) {
  const chain = [];
  let current = url;
  for (let i = 0; i <= MAX_HOPS; i++) {
    const res = await request(fetchImpl, current, timeout);
    chain.push({ url: current, status: res.status });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      await res.body?.cancel();
      const next = new URL(location, current);
      if (allowedHosts && !allowedHosts.has(next.host)) throw new OffSiteRedirect(next.href);
      current = next.href;
      continue;
    }
    return { chain, response: res, finalUrl: current };
  }
  throw new Error(`more than ${MAX_HOPS} redirects starting at ${url}`);
}

/** Days until the TLS certificate of host expires. */
export function tlsDaysLeft(host, port = 443, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const socket = connect({ host, port, servername: host, rejectUnauthorized: false, timeout }, () => {
      const cert = socket.getPeerCertificate();
      const authorized = socket.authorized;
      const error = socket.authorizationError;
      socket.end();
      if (!cert || !cert.valid_to) return reject(new Error("no certificate"));
      const days = Math.floor((new Date(cert.valid_to).getTime() - Date.now()) / 86400000);
      resolve({ days, validTo: cert.valid_to, authorized, error: error ? String(error) : null });
    });
    socket.on("timeout", () => { socket.destroy(); reject(new Error("TLS connection timed out")); });
    socket.on("error", reject);
  });
}

const chainText = (chain) => chain.map((c) => `${c.url} (${c.status})`).join(" → ");

const CERT_ERROR = /CERT|SELF_SIGNED|UNABLE_TO_VERIFY|ERR_TLS|DEPTH_ZERO|ERR_SSL/i;

/** True when a fetch error was caused by an untrusted or broken certificate. */
export function isCertError(err) {
  const parts = [err?.code, err?.message, err?.cause?.code, err?.cause?.message].filter(Boolean).join(" ");
  return CERT_ERROR.test(parts);
}

/** Read a response body as text, up to max bytes. A gzipped body (a .xml.gz sitemap) is unpacked. */
export async function readText(res, max = MAX_BODY_BYTES) {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
    if (size >= max) { await reader.cancel(); break; }
  }
  const bytes = Buffer.concat(chunks.map((c) => Buffer.from(c))).subarray(0, max);
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    try {
      return gunzipSync(bytes, { maxOutputLength: max }).toString("utf8");
    } catch { /* not complete gzip data: read it as it is */ }
  }
  return bytes.toString("utf8");
}

/**
 * Run every automated check against a live URL.
 * @param {string} input
 * @param {{ fetch?: typeof fetch, tls?: typeof tlsDaysLeft, timeout?: number, missingPath?: string }} [options]
 */
export async function runChecks(input, options = {}) {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const tls = options.tls ?? tlsDaysLeft;
  const timeout = options.timeout ?? 15000;
  const start = new URL(input);
  const results = [];
  const add = (id, check, result, evidence, fix = "") => results.push({ id, check, result, evidence, fix: result === "PASS" ? "" : fix });

  const certificateRow = async (url) => {
    try {
      const cert = await tls(url.hostname, Number(url.port) || 443, timeout);
      let result = cert.days < 14 ? "FAIL" : cert.days < 30 ? "WARN" : "PASS";
      if (cert.authorized === false) result = "FAIL";
      add("tls-certificate", "TLS certificate valid", result,
        `${cert.days} days left (expires ${cert.validTo})${cert.authorized === false ? `, not trusted: ${cert.error}` : ""}`,
        "Renew the certificate or turn on automatic renewal, and serve the full chain.");
    } catch (err) {
      add("tls-certificate", "TLS certificate valid", "MANUAL", `could not read certificate: ${err.message}`, "Check the certificate in the browser or with openssl.");
    }
  };

  // 1. The page itself.
  let main;
  try {
    main = await follow(fetchImpl, start.href, timeout);
  } catch (err) {
    if (start.protocol !== "https:" || !isCertError(err)) throw err;
    // The browser would show a certificate warning: report it instead of giving up.
    add("final-status", "Home page loads", "FAIL", `certificate error: ${err.cause?.code ?? err.cause?.message ?? err.message}`,
      "Visitors see a certificate warning. Install a valid certificate with the full chain.");
    await certificateRow(start);
    return { url: start.href, finalUrl: start.href, results };
  }
  const finalUrl = new URL(main.finalUrl);
  const status = main.response.status;
  const type = (main.response.headers.get("content-type") ?? "").toLowerCase();
  const isHtml = !type || type.includes("text/html") || type.includes("application/xhtml+xml");
  let html = "";
  try {
    html = await readText(main.response);
  } catch (err) {
    add("page-read", "Page could be read", "MANUAL", `reading the page failed: ${err.message}`, "Open the page in a browser and check it loads completely.");
  }
  add("final-status", "Home page loads", status === 200 ? "PASS" : "FAIL", `${chainText(main.chain)}`,
    "The page must answer 200. Check the server, DNS and any maintenance or coming-soon mode.");

  // 2. HTTP to HTTPS.
  const httpUrl = new URL(start.href);
  httpUrl.protocol = "http:";
  // The site's own hosts: requests below never follow a redirect anywhere else.
  // Adding or removing "www." counts as the same site, as do the hosts the start URL redirected through.
  const ownHosts = new Set();
  for (const h of [start.host, finalUrl.host, httpUrl.host, ...main.chain.map((c) => new URL(c.url).host)]) {
    ownHosts.add(h);
    ownHosts.add(h.startsWith("www.") ? h.slice(4) : `www.${h}`);
  }
  const offSite = (err) => err instanceof OffSiteRedirect;
  try {
    const plain = await follow(fetchImpl, httpUrl.href, timeout, ownHosts);
    await plain.response.body?.cancel();
    const first = plain.chain[0];
    const endsHttps = plain.finalUrl.startsWith("https://");
    let result = "FAIL";
    if (endsHttps && [301, 308].includes(first.status)) result = "PASS";
    else if (endsHttps) result = "WARN";
    add("https-redirect", "HTTP redirects to HTTPS", result, chainText(plain.chain),
      endsHttps ? "Use a permanent redirect (301 or 308), not a temporary one." : "Redirect every http:// URL to https:// with a 301.");
    const hops = plain.chain.length - 1;
    add("redirect-hops", "Short redirect chain", hops <= 2 ? "PASS" : "WARN", `${hops} redirect(s) from ${httpUrl.href}`,
      "Redirect http:// and the non-canonical host straight to the final URL in one hop.");
  } catch (err) {
    if (offSite(err)) {
      add("https-redirect", "HTTP redirects to HTTPS", "MANUAL", `${httpUrl.href} ${err.message}`,
        "Check by hand where http:// URLs lead. They should redirect to https:// on the same site.");
    } else {
      add("https-redirect", "HTTP redirects to HTTPS", "MANUAL", `could not open ${httpUrl.href}: ${err.message}`,
        "Port 80 may be closed. Confirm by hand that http:// URLs reach the site.");
    }
  }

  // 3. HTTPS details.
  if (finalUrl.protocol === "https:") {
    const hsts = main.response.headers.get("strict-transport-security");
    add("hsts", "HSTS header", hsts ? "PASS" : "WARN", hsts ? `strict-transport-security: ${hsts}` : "no Strict-Transport-Security header",
      'Add "Strict-Transport-Security: max-age=31536000" once HTTPS works on every subdomain you use.');
    await certificateRow(finalUrl);
  } else {
    add("tls-certificate", "TLS certificate valid", "FAIL", `final URL is not HTTPS: ${finalUrl.href}`, "Install a certificate (for example Let's Encrypt) and serve the site over HTTPS.");
  }

  // 4. Header noindex.
  const xRobots = main.response.headers.get("x-robots-tag");
  add("x-robots-tag", "No noindex header", hasNoindex(xRobots) ? "FAIL" : "PASS", xRobots ? `x-robots-tag: ${xRobots}` : "no X-Robots-Tag header",
    "Remove the X-Robots-Tag noindex header (often set by the host for staging sites).");

  // 5. The HTML (only for a real HTML page; a maintenance page or JSON would give noisy rows).
  if (status === 200 && isHtml) {
    for (const r of analyzeHtml(html, finalUrl.href)) {
      if (r.id === "favicon" && r.result !== "PASS") {
        // Browsers also ask for /favicon.ico when the page has no icon link.
        const ico = await follow(fetchImpl, new URL("/favicon.ico", finalUrl).href, timeout, ownHosts).catch(() => null);
        await ico?.response.body?.cancel().catch(() => {});
        if (ico?.response.status === 200) { add("favicon", "Favicon", "PASS", "/favicon.ico (200)"); continue; }
        r.evidence = "no icon link in the page and /favicon.ico is missing";
      }
      results.push(r);
    }
  } else {
    add("html-checks", "Page content checks", "MANUAL", `skipped: status ${status}, content-type ${type || "none"}`,
      "Fix the page first, then run the check again.");
  }

  // 6. robots.txt and sitemap.
  let robots = { blocksAll: false, sitemaps: [] };
  try {
    const robotsRes = await follow(fetchImpl, new URL("/robots.txt", finalUrl).href, timeout, ownHosts);
    if (robotsRes.response.status === 200) {
      robots = analyzeRobots(await readText(robotsRes.response));
      add("robots-txt", "robots.txt allows crawling", robots.blocksAll ? "FAIL" : "PASS",
        robots.blocksAll ? `"${robots.blockRule}" for User-agent: *` : "no site-wide Disallow",
        'Remove the site-wide Disallow from robots.txt (a staging leftover). On WordPress, untick Discourage search engines.');
    } else {
      await robotsRes.response.body?.cancel().catch(() => {});
      add("robots-txt", "robots.txt allows crawling", "WARN", `robots.txt answered ${robotsRes.response.status}`,
        "Add a robots.txt that allows crawling and lists the sitemap.");
    }
  } catch (err) {
    if (offSite(err)) {
      add("robots-txt", "robots.txt allows crawling", "MANUAL", `robots.txt ${err.message}`,
        "Open /robots.txt by hand. It should be served by the site itself.");
    } else {
      add("robots-txt", "robots.txt allows crawling", "WARN", `robots.txt could not be read: ${err.message}`,
        "Add a robots.txt that allows crawling and lists the sitemap.");
    }
  }

  // Only fetch sitemaps on the site's own hosts: robots.txt is written by the site, and the
  // script must not be pointed at other machines by it.
  const listed = [];
  const otherHostSitemaps = [];
  for (const s of robots.sitemaps) {
    let u;
    try { u = new URL(s, finalUrl); } catch { continue; }
    if (["http:", "https:"].includes(u.protocol) && ownHosts.has(u.host)) listed.push(u.href);
    else otherHostSitemaps.push(s);
  }
  const candidates = [...listed, ...["/sitemap.xml", "/sitemap_index.xml", "/wp-sitemap.xml"].map((p) => new URL(p, finalUrl).href)];
  let sitemap = null;
  for (const url of [...new Set(candidates)]) {
    try {
      const res = await follow(fetchImpl, url, timeout, ownHosts);
      if (res.response.status !== 200) { await res.response.body?.cancel().catch(() => {}); continue; }
      const xml = await readText(res.response);
      if (/<(urlset|sitemapindex)\b/i.test(xml)) { sitemap = { url, xml }; break; }
    } catch (err) {
      if (offSite(err)) otherHostSitemaps.push(err.target);
      /* try the next candidate */
    }
  }
  if (!sitemap && otherHostSitemaps.length) {
    add("sitemap", "XML sitemap", "MANUAL", `robots.txt lists a sitemap on another host (not fetched): ${otherHostSitemaps.slice(0, 3).join(", ")}`,
      "Open that sitemap by hand. If it is a staging or old host, list a sitemap on the live domain instead.");
  } else if (!sitemap) {
    add("sitemap", "XML sitemap", "WARN", "no sitemap found in robots.txt, /sitemap.xml, /sitemap_index.xml or /wp-sitemap.xml",
      "Publish an XML sitemap and add a Sitemap: line to robots.txt.");
  } else {
    const other = sitemapHosts(sitemap.xml).filter((h) => h !== finalUrl.host);
    add("sitemap", "XML sitemap", other.length ? "FAIL" : "PASS",
      other.length ? `${sitemap.url} lists other hosts: ${other.join(", ")}` : sitemap.url,
      "The sitemap lists URLs on another host (often staging). Regenerate it on the live domain.");
  }

  // 7. Missing pages answer 404 (after any redirect, such as adding a trailing slash).
  const missing = new URL(options.missingPath ?? `/launch-check-${Math.random().toString(36).slice(2, 10)}-missing`, finalUrl).href;
  try {
    const nf = await follow(fetchImpl, missing, timeout, ownHosts);
    await nf.response.body?.cancel().catch(() => {});
    const nfStatus = nf.response.status;
    const endsHome = new URL(nf.finalUrl).pathname === "/" && new URL(missing).pathname !== "/";
    let nfResult = "WARN";
    if (nfStatus === 404 || nfStatus === 410) nfResult = "PASS";
    else if (nfStatus === 200) nfResult = "FAIL";
    add("not-found", "Missing pages return 404", nfResult, chainText(nf.chain),
      endsHome ? "Missing pages redirect to the home page. Return 404 with a helpful page instead." :
        nfStatus === 200 ? "Missing pages answer 200 (soft 404). Make the server return 404 with a helpful page." :
          "Missing pages should answer 404 with a helpful page.");
  } catch (err) {
    add("not-found", "Missing pages return 404", "MANUAL", offSite(err) ? `${missing} ${err.message}` : `could not open ${missing}: ${err.message}`,
      "Open a made-up URL by hand and check it answers 404.");
  }

  return { url: start.href, finalUrl: finalUrl.href, results };
}

// ---------- output ----------

/** One Markdown table cell. Text with HTML tags goes in a code span so it shows as text. */
export function cell(value) {
  let s = String(value ?? "").replace(/\r?\n/g, " ");
  if (/[<>]/.test(s)) s = `\`${s.replace(/`/g, "'")}\``;
  return s.replace(/\|/g, "\\|");
}

export function summarize(results) {
  const count = (r) => results.filter((x) => x.result === r).length;
  return { pass: count("PASS"), fail: count("FAIL"), warn: count("WARN"), manual: count("MANUAL"), verdict: count("FAIL") ? "NO-GO" : "GO" };
}

export function formatMarkdown(report, date = new Date().toISOString().slice(0, 10)) {
  const s = summarize(report.results);
  const lines = [
    `## Launch check: ${report.finalUrl} (${date})`,
    "",
    "| # | Check | Result | Evidence | Fix |",
    "|---|---|---|---|---|",
    ...report.results.map((r, i) => `| ${i + 1} | ${cell(r.check)} | ${r.result} | ${cell(r.evidence)} | ${cell(r.fix)} |`),
    "",
    `**Automated verdict: ${s.verdict}** (${s.pass} pass, ${s.fail} fail, ${s.warn} warn, ${s.manual} manual)`,
    "",
    "Forms, email delivery, legal pages and staging leftovers still need the manual checklist.",
  ];
  return lines.join("\n");
}

const HELP = `Usage: node launch-check.mjs <url> [--json] [--timeout ms]

Runs automated pre-launch checks on one site and prints a Markdown table.
  url           the site, for example https://example.com
  --json        print JSON instead of Markdown
  --timeout ms  timeout for each request (default 15000)

Exit codes: 0 no failures, 1 at least one FAIL, 2 bad input or site unreachable.`;

export function parseArgs(argv) {
  const opts = { url: null, json: false, timeout: 15000, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") opts.json = true;
    else if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--timeout" || a.startsWith("--timeout=")) {
      const v = a.includes("=") ? a.slice(a.indexOf("=") + 1) : argv[++i];
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1000 || n > 120000) throw new Error("--timeout must be a whole number from 1000 to 120000");
      opts.timeout = n;
    } else if (a.startsWith("-")) throw new Error(`Unknown option: ${a}`);
    else if (opts.url) throw new Error("Give one URL at a time.");
    else opts.url = a;
  }
  if (opts.help) return opts;
  if (!opts.url) throw new Error("A URL is required.");
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(opts.url) ? opts.url : `https://${opts.url}`;
  let url;
  try { url = new URL(withScheme); } catch { throw new Error(`Not a valid URL: ${opts.url}`); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("The URL must start with http:// or https://");
  opts.url = url.href;
  return opts;
}

export async function main(argv = process.argv.slice(2), out = console, options = {}) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    out.error(`${err.message}\n\n${HELP}`);
    return 2;
  }
  if (opts.help) {
    out.log(HELP);
    return 0;
  }
  let report;
  try {
    report = await runChecks(opts.url, { timeout: opts.timeout, ...options });
  } catch (err) {
    out.error(`Could not check ${opts.url}: ${err.cause?.message ?? err.message}`);
    return 2;
  }
  const s = summarize(report.results);
  out.log(opts.json ? JSON.stringify({ ...report, summary: s }, null, 2) : formatMarkdown(report));
  return s.fail ? 1 : 0;
}

function isMain() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) process.exitCode = await main();
