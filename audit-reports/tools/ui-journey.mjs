// Audit-only helper (not application code). Exercises click-through user journeys.
// Usage: node audit-reports/tools/ui-journey.mjs
import { spawn } from "node:child_process";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9335;
const BASE = "http://localhost:3000";
const OUT_DIR = path.resolve("audit-reports/evidence");
await mkdir(OUT_DIR, { recursive: true });

const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.resolve("audit-reports/evidence/journey-profile")}`, "about:blank"], { stdio: "ignore" });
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
  if (m.id && pending.has(m.id)) { const { resolve, reject } = pending.get(m.id); pending.delete(m.id); m.error ? reject(new Error(m.error.message)) : resolve(m.result); return; }
  const w = listeners.get(m.method); if (w) { listeners.delete(m.method); w.forEach((fn) => fn(m.params)); }
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const i = id++; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params })); });
const once = (method, timeout = 12000) => new Promise((resolve) => { const t = setTimeout(() => { listeners.delete(method); resolve(null); }, timeout); listeners.set(method, [(p) => { clearTimeout(t); resolve(p); }]); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); return r.exceptionDetails ? `ERR ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}` : r.result?.value; };
const go = async (p, viewport = { w: 1440, h: 900 }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: viewport.w, height: viewport.h, deviceScaleFactor: 1, mobile: !!viewport.mobile });
  const loaded = once("Page.loadEventFired"); await send("Page.navigate", { url: BASE + p }); await loaded; await sleep(900);
};
const setSelect = (sel, value) => `(() => { const el = document.querySelector(${JSON.stringify(sel)}); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event("change", { bubbles: true })); })()`;

await send("Page.enable"); await send("Runtime.enable");
const results = [];
const record = (name, actual) => { results.push({ name, actual }); console.log(`${name}: ${typeof actual === "string" ? actual : JSON.stringify(actual)}`); };

// 1. Home search → Buy Cars with filters applied
await go("/");
await ev(setSelect("#search-brand", "BMW"));
await ev(setSelect("#search-budget", "2000000-4000000"));
await sleep(200);
await ev(`document.querySelector(".search-panel button[type=submit]").click()`);
await sleep(1800);
record("home-search-submit", await ev(`JSON.stringify({ url: location.pathname + location.search, cards: [...document.querySelectorAll(".car-card__title")].map((e) => e.innerText), count: document.querySelector(".filter-panel__count")?.innerText })`));

// 2. Header nav "Buy Cars" from home
await go("/");
await ev(`[...document.querySelectorAll(".nav__link")].find((a) => a.innerText.trim() === "Buy Cars").click()`);
await sleep(1500);
record("header-nav-buy-cars", await ev(`location.pathname`));

// 3. Vehicle detail: gallery thumbnail switch
await go("/buy-cars/hyundai-i20-sportz");
const before = await ev(`document.querySelector(".gallery__main img")?.getAttribute("src")`);
await ev(`document.querySelectorAll(".gallery__thumb")[1].click()`);
await sleep(600);
const after = await ev(`document.querySelector(".gallery__main img")?.getAttribute("src")`);
record("gallery-thumb-switch", await ev(`JSON.stringify({ before: ${JSON.stringify(before)} ? ${JSON.stringify(before)}.slice(0, 60) : null, after: ${JSON.stringify(after)} ? ${JSON.stringify(after)}.slice(0, 60) : null, counter: document.querySelector(".gallery__count")?.innerText, pressed: [...document.querySelectorAll(".gallery__thumb")].map((b) => b.getAttribute("aria-pressed")) })`));

// 4. Vehicle "More demo listings" card link
await ev(`document.querySelector(".related .car-card__title a").click()`);
await sleep(1400);
record("related-car-link", await ev(`location.pathname`));

// 5. Footer legal link
await go("/");
await ev(`[...document.querySelectorAll(".site-footer a")].find((a) => a.innerText.trim() === "Privacy Policy").click()`);
await sleep(1400);
record("footer-privacy-link", await ev(`location.pathname`));

// 6. Services page "Enquire Now" → Contact with category preselected
await go("/services");
await ev(`document.querySelector(".service-card .btn").click()`);
await sleep(1500);
record("services-enquire-cta", await ev(`JSON.stringify({ url: location.pathname + location.search, selected: document.querySelector("#contact-category")?.options[document.querySelector("#contact-category").selectedIndex]?.text })`));

// 7. Mobile menu: open, navigate, confirm menu closes
await go("/", { w: 390, h: 844, mobile: true });
await ev(`document.querySelector(".menu-toggle").click()`);
await sleep(400);
const openState = await ev(`document.querySelector(".menu-toggle").getAttribute("aria-expanded")`);
await ev(`[...document.querySelectorAll(".mobile-nav__link")].find((a) => a.innerText.trim() === "Contact Us").click()`);
await sleep(1600);
record("mobile-menu-nav", await ev(`JSON.stringify({ opened: ${JSON.stringify(openState)}, path: location.pathname, expandedAfter: document.querySelector(".menu-toggle")?.getAttribute("aria-expanded"), navHidden: document.querySelector("#mobile-nav")?.hidden })`));

// 8. 404 recovery button
await go("/does-not-exist");
await ev(`[...document.querySelectorAll(".not-found__actions a")].find((a) => a.innerText.trim() === "Explore Cars").click()`);
await sleep(1500);
record("404-explore-cars", await ev(`location.pathname`));

// 9. Home CTA "Sell Your Car" hero button
await go("/");
await ev(`document.querySelector(".hero__actions a.btn--light").click()`);
await sleep(1500);
record("hero-sell-cta", await ev(`location.pathname`));

// 10. Home search submit with no filters → all listings
await go("/");
await ev(`document.querySelector(".search-panel button[type=submit]").click()`);
await sleep(1800);
record("home-search-empty", await ev(`JSON.stringify({ url: location.pathname + location.search, count: document.querySelector(".filter-panel__count")?.innerText })`));

await writeFile(path.join(OUT_DIR, "ui-journey.json"), JSON.stringify(results, null, 2));
ws.close(); chrome.kill();
