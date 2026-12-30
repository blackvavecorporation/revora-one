// Audit-only helper (not application code).
// Measures accessibility basics and lab performance (TTFB, LCP, CLS, JS/CSS/image
// transfer) in headless Chrome via the DevTools protocol.
// Usage: node audit-reports/tools/cdp-probe.mjs
import { spawn } from "node:child_process";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9334;
const BASE = process.env.AUDIT_BASE ?? "http://localhost:3000";
const OUT_DIR = path.resolve("audit-reports/evidence");
await mkdir(OUT_DIR, { recursive: true });

const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.resolve("audit-reports/evidence/cdp-profile")}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error("DevTools not reachable");
}

const ws = new WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("ws fail")); });
let id = 1;
const pending = new Map();
const listeners = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    return;
  }
  const w = listeners.get(m.method);
  if (w) { listeners.delete(m.method); w.forEach((fn) => fn(m.params)); }
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const i = id++; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params })); });
const once = (method, timeout = 15000) => new Promise((resolve) => { const t = setTimeout(() => { listeners.delete(method); resolve(null); }, timeout); listeners.set(method, [(p) => { clearTimeout(t); resolve(p); }]); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); return r.exceptionDetails ? `ERR ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}` : r.result?.value; };

await send("Page.enable");
await send("Runtime.enable");

// Observers injected before any page script runs.
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `
    window.__audit = { lcp: 0, cls: 0, longTasks: 0 };
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__audit.lcp = Math.max(window.__audit.lcp, e.startTime); }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.hadRecentInput) window.__audit.cls += e.value; } }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((l) => { window.__audit.longTasks += l.getEntries().length; }).observe({ type: "longtask", buffered: true });
    } catch (e) {}
  `,
});

const desktop = { w: 1440, h: 900 };
const mobile = { w: 390, h: 844, mobile: true };
const cases = [
  { name: "home-desktop", path: "/", viewport: desktop },
  { name: "home-mobile", path: "/", viewport: mobile },
  { name: "buy-cars-desktop", path: "/buy-cars", viewport: desktop },
  { name: "buy-cars-mobile", path: "/buy-cars", viewport: mobile },
  { name: "vehicle-desktop", path: "/buy-cars/hyundai-i20-sportz", viewport: desktop },
  { name: "vehicle-mobile", path: "/buy-cars/hyundai-i20-sportz", viewport: mobile },
  { name: "sell-desktop", path: "/sell-your-car", viewport: desktop },
  { name: "contact-desktop", path: "/contact", viewport: desktop },
  { name: "services-desktop", path: "/services", viewport: desktop },
  { name: "about-desktop", path: "/about", viewport: desktop },
  { name: "legal-desktop", path: "/legal/terms-and-conditions", viewport: desktop },
  { name: "notfound-desktop", path: "/does-not-exist", viewport: desktop },
];

const a11yExpr = `(() => {
  const controls = [...document.querySelectorAll("input:not([type=hidden]), select, textarea")];
  const names = [...document.querySelectorAll("button, a[href]")];
  const headings = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => +h.tagName[1]);
  const skips = []; for (let i = 1; i < headings.length; i++) if (headings[i] - headings[i - 1] > 1) skips.push("h" + headings[i - 1] + "->h" + headings[i]);
  return JSON.stringify({
    lang: document.documentElement.lang,
    h1Count: document.querySelectorAll("h1").length,
    headingCount: headings.length,
    headingSkips: skips,
    images: document.images.length,
    imagesMissingAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
    imagesBroken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src")),
    controls: controls.length,
    unlabeledControls: controls.filter((el) => !(el.labels && el.labels.length) && !el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby")).map((el) => el.id || el.name || el.tagName),
    interactiveNoName: names.filter((el) => !(el.innerText.trim() || el.getAttribute("aria-label") || el.getAttribute("title") || el.querySelector("img[alt]:not([alt=''])"))).length,
    landmarks: { header: !!document.querySelector("header"), nav: document.querySelectorAll("nav").length, main: !!document.querySelector("main"), footer: !!document.querySelector("footer") },
    skipLink: !!document.querySelector(".skip-link"),
    iframesWithoutTitle: [...document.querySelectorAll("iframe")].filter((f) => !f.getAttribute("title")).length,
    viewportMeta: !!document.querySelector("meta[name=viewport]"),
    hScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  });
})()`;

const perfExpr = `(() => {
  const nav = performance.getEntriesByType("navigation")[0] || {};
  const res = performance.getEntriesByType("resource");
  const by = {};
  for (const r of res) {
    const t = r.initiatorType || "other";
    by[t] = by[t] || { count: 0, transfer: 0 };
    by[t].count++;
    by[t].transfer += r.transferSize || 0;
  }
  return JSON.stringify({
    ttfbMs: Math.round(nav.responseStart || 0),
    dclMs: Math.round(nav.domContentLoadedEventEnd || 0),
    loadMs: Math.round(nav.loadEventEnd || 0),
    lcpMs: Math.round(window.__audit?.lcp || 0),
    cls: Math.round((window.__audit?.cls || 0) * 1000) / 1000,
    longTasks: window.__audit?.longTasks || 0,
    resources: res.length,
    byType: by,
    totalTransferKB: Math.round(res.reduce((s, r) => s + (r.transferSize || 0), 0) / 1024),
  });
})()`;

const results = [];
for (const c of cases) {
  await send("Emulation.setDeviceMetricsOverride", { width: c.viewport.w, height: c.viewport.h, deviceScaleFactor: 1, mobile: !!c.viewport.mobile });
  const loaded = once("Page.loadEventFired", 15000);
  await send("Page.navigate", { url: BASE + c.path });
  await loaded;
  await sleep(2800);
  const a11y = JSON.parse(await ev(a11yExpr));
  const perf = JSON.parse(await ev(perfExpr));
  let tabFocus = null;
  if (c.name === "home-desktop") {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await sleep(200);
    tabFocus = await ev(`(() => { const el = document.activeElement; return el ? (el.className || el.tagName) + " :: " + (el.innerText || "").trim().slice(0, 40) : null; })()`);
  }
  results.push({ name: c.name, path: c.path, viewport: c.viewport, a11y, perf, firstTabFocus: tabFocus });
  console.log(`${c.name}: LCP=${perf.lcpMs}ms CLS=${perf.cls} TTFB=${perf.ttfbMs}ms load=${perf.loadMs}ms JS=${Math.round((perf.byType.script?.transfer || 0) / 1024)}KB imgs=${Math.round((perf.byType.img?.transfer || 0) / 1024)}KB fonts=${Math.round((perf.byType.css?.transfer || 0) / 1024)}KB controls=${a11y.controls} unlabeled=${a11y.unlabeledControls.length} imgNoAlt=${a11y.imagesMissingAlt} brokenImgs=${a11y.imagesBroken.length} hSkips=${a11y.headingSkips.join(",") || "-"} hScroll=${a11y.hScroll}`);
}

const out = { base: BASE, results };
await writeFile(path.join(OUT_DIR, "cdp-probe.json"), JSON.stringify(out, null, 2));
console.log("\nFIRST TAB FOCUS (home-desktop):", results[0].firstTabFocus);
ws.close();
chrome.kill();
