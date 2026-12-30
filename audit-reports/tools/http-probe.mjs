// Audit-only helper (not application code).
// Crawls the running REVORA site: page status, metadata, heading structure,
// alt text, security headers, and every internal link and image URL.
// Usage: node audit-reports/tools/http-probe.mjs
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const BASE = process.env.AUDIT_BASE ?? "http://localhost:3000";
const OUT_DIR = path.resolve("audit-reports/evidence");
await mkdir(OUT_DIR, { recursive: true });

const sitemapXml = await (await fetch(`${BASE}/sitemap.xml`)).text();
const sitemapPaths = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(/\/$/, "") || "/");
const routes = [...new Set([...sitemapPaths, "/does-not-exist"])];

const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ");

const metaOf = (html) => {
  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
  const desc = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? "";
  const robots = html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? "";
  const ogTitle = decode(html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] ?? "");
  const ogImage = html.match(/<meta property="og:image" content="([^"]*)"/)?.[1] ?? "";
  const H1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => decode(m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()));
  const H2 = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => decode(m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()));
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  const headingSkips = [];
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] - levels[i - 1] > 1) headingSkips.push(`h${levels[i - 1]} -> h${levels[i]} (#${i})`);
  }
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  const imgsNoAlt = imgs.filter((tag) => !/\balt=/.test(tag)).length;
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    try {
      return JSON.parse(m[1])["@type"] ?? "unknown";
    } catch {
      return "invalid-json";
    }
  });
  const lang = html.match(/<html[^>]*lang="([^"]*)"/)?.[1] ?? "";
  const icon = html.match(/<link rel="icon"[^>]*href="([^"]*)"/)?.[1] ?? html.match(/<link rel="icon"[^>]*>/)?.[0] ?? "";
  const hrefs = [...html.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map((m) => decode(m[1]));
  const srcs = [...html.matchAll(/<img\b[^>]*src="([^"]*)"/g)].map((m) => decode(m[1]));
  return { title, titleLen: title.length, desc, descLen: desc.length, canonical, robots, ogTitle, ogImage, h1Count: H1.length, h1: H1, h2Count: H2.length, headingSkips, imgCount: imgs.length, imgsNoAlt, jsonLd, lang, icon, hrefs, srcs };
};

const pages = [];
const linkTargets = new Map();
for (const route of routes) {
  const res = await fetch(`${BASE}${route}`, { redirect: "manual" });
  const html = await res.text();
  const meta = metaOf(html);
  pages.push({ route, status: res.status, ...meta, hrefs: undefined, srcs: undefined });
  for (const href of [...meta.hrefs, ...meta.srcs]) {
    if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("data:")) continue;
    let url;
    try {
      url = new URL(href, BASE + route);
    } catch {
      continue;
    }
    if (url.origin !== BASE) continue;
    const key = url.pathname + url.search;
    if (!linkTargets.has(key)) linkTargets.set(key, new Set());
    linkTargets.get(key).add(route);
  }
}

// Check every unique internal link/image target once.
const linkResults = [];
for (const [key, sources] of [...linkTargets.entries()].sort()) {
  let status = "ERR";
  let type = "";
  let location = "";
  let bytes = 0;
  try {
    const res = await fetch(`${BASE}${key}`, { method: "GET", redirect: "manual" });
    status = String(res.status);
    type = res.headers.get("content-type") ?? "";
    location = res.headers.get("location") ?? "";
    bytes = (await res.arrayBuffer()).byteLength;
  } catch (err) {
    status = `ERR ${err.message}`;
  }
  linkResults.push({ target: key, status, type, bytes, redirect: location, sources: [...sources] });
}

// Headers: HTML page, optimised image, static asset.
const headOf = async (url, method = "GET") => {
  const res = await fetch(url, { method });
  const headers = {};
  res.headers.forEach((value, key) => (headers[key] = value));
  await res.arrayBuffer();
  return { url: url.replace(BASE, ""), status: res.status, headers };
};

const homeHtml = await (await fetch(`${BASE}/`)).text();
const nextImage = homeHtml.match(/\/_next\/image[^"'\\ ]+/)?.[0]?.replace(/&amp;/g, "&");
const cssAsset = homeHtml.match(/\/_next\/static\/css\/[^"'\\ ]+\.css/)?.[0];
const jsAsset = homeHtml.match(/\/_next\/static\/chunks\/[^"'\\ ]+\.js/)?.[0];
const securityHeaders = {
  home: await headOf(`${BASE}/`),
  optimizedImage: nextImage ? await headOf(BASE + nextImage) : null,
  css: cssAsset ? await headOf(BASE + cssAsset) : null,
  js: jsAsset ? await headOf(BASE + jsAsset) : null,
  heroImage: await headOf(`${BASE}/images/hero.jpg`),
  apiOptions: await headOf(`${BASE}/api/enquiry`, "OPTIONS"),
  apiGet: await headOf(`${BASE}/api/enquiry`, "GET"),
};

const broken = linkResults.filter((l) => l.status !== "200" && l.status !== "308" && !(l.target === "/does-not-exist" && l.status === "404"));
const summary = {
  base: BASE,
  routeCount: routes.length,
  pageTitles: pages.map((p) => ({ route: p.route, status: p.status, title: p.title, titleLen: p.titleLen, descLen: p.descLen, canonical: p.canonical, h1Count: p.h1Count, h1: p.h1[0] ?? "", h2Count: p.h2Count, headingSkips: p.headingSkips, imgCount: p.imgCount, imgsNoAlt: p.imgsNoAlt, jsonLd: p.jsonLd, lang: p.lang, ogImage: p.ogImage })),
  duplicateTitles: Object.entries(pages.reduce((acc, p) => { acc[p.title] = (acc[p.title] ?? 0) + 1; return acc; }, {})).filter(([, n]) => n > 1),
  duplicateDescriptions: Object.entries(pages.reduce((acc, p) => { acc[p.desc] = (acc[p.desc] ?? 0) + 1; return acc; }, {})).filter(([, n]) => n > 1),
  linkTargetCount: linkResults.length,
  brokenLinks: broken,
  linkStatusCounts: linkResults.reduce((acc, l) => { acc[l.status] = (acc[l.status] ?? 0) + 1; return acc; }, {}),
  securityHeaders,
};

await writeFile(path.join(OUT_DIR, "http-probe.json"), JSON.stringify({ summary, pages: pages.map((p) => ({ ...p, hrefs: undefined, srcs: undefined })), links: linkResults }, null, 2));

console.log("=== PAGES ===");
for (const p of summary.pageTitles) {
  console.log(`${p.status} ${p.route} | h1=${p.h1Count} | title=${p.titleLen}ch | desc=${p.descLen}ch | imgs=${p.imgCount} noAlt=${p.imgsNoAlt} | jsonld=${p.jsonLd.join(",") || "-"} | skips=${p.headingSkips.join(";") || "-"} | canonical=${p.canonical}`);
}
console.log("\n=== DUPLICATES ===");
console.log("titles:", JSON.stringify(summary.duplicateTitles));
console.log("descriptions:", JSON.stringify(summary.duplicateDescriptions));
console.log("\n=== LINKS ===");
console.log("unique internal targets checked:", summary.linkTargetCount, "status counts:", JSON.stringify(summary.linkStatusCounts));
console.log("broken:", JSON.stringify(summary.brokenLinks));
console.log("\n=== SECURITY / CACHE HEADERS ===");
for (const [name, info] of Object.entries(summary.securityHeaders)) {
  if (!info) { console.log(name, "missing"); continue; }
  const h = info.headers;
  console.log(`${name} (${info.url}) status=${info.status} | cache=${h["cache-control"] ?? "-"} | csp=${h["content-security-policy"] ? "yes" : "no"} | xcto=${h["x-content-type-options"] ?? "no"} | xfo=${h["x-frame-options"] ?? "no"} | referrer=${h["referrer-policy"] ?? "no"} | hsts=${h["strict-transport-security"] ?? "no"} | allow=${h["allow"] ?? "-"} | x-powered-by=${h["x-powered-by"] ?? "no"}`);
}
