// QA helper: drives headless Chrome over the DevTools protocol.
// Captures desktop/mobile screenshots at true viewport sizes, reports horizontal
// overflow, console errors and exercises the forms, filters and mobile menu.
// Usage: node scripts/qa-cdp.mjs
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9333;
const BASE = process.env.QA_BASE ?? "http://localhost:3000";
const OUT = path.resolve("qa/cdp");
await mkdir(OUT, { recursive: true });

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${path.resolve("qa/cdp-profile")}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getWsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((target) => target.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(250);
  }
  throw new Error("Chrome DevTools endpoint not reachable");
}

const ws = new WebSocket(await getWsUrl());
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = () => reject(new Error("WebSocket failed"));
});

let nextId = 1;
const pending = new Map();
const listeners = new Map();
let consoleErrors = [];

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
    return;
  }
  if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
    consoleErrors.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ")}`);
  }
  if (msg.method === "Runtime.exceptionThrown") {
    const details = msg.params.exceptionDetails;
    consoleErrors.push(`exception: ${details?.exception?.description ?? details?.text}`);
  }
  if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
    consoleErrors.push(`log: ${msg.params.entry.text} ${msg.params.entry.url ?? ""}`);
  }
  const waiters = listeners.get(msg.method);
  if (waiters) {
    listeners.delete(msg.method);
    waiters.forEach((fn) => fn(msg.params));
  }
};

function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function once(method, timeout = 12000) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      listeners.delete(method);
      resolve(null);
    }, timeout);
    listeners.set(method, [
      (params) => {
        clearTimeout(timer);
        resolve(params);
      },
    ]);
  });
}

async function evaluate(expression) {
  const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) {
    return `EVAL_ERROR: ${res.exceptionDetails.exception?.description ?? res.exceptionDetails.text}`;
  }
  return res.result?.value;
}

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");

async function goto(pathname, viewport) {
  await send("Emulation.setDeviceMetricsOverride", {
    width: viewport.w,
    height: viewport.h,
    deviceScaleFactor: 1,
    mobile: Boolean(viewport.mobile),
  });
  consoleErrors = [];
  const loaded = once("Page.loadEventFired", 15000);
  await send("Page.navigate", { url: BASE + pathname });
  await loaded;
  await sleep(900);
}

const desktop = { w: 1440, h: 900 };
const mobile = { w: 390, h: 844, mobile: true };

const setVal = (selector, value) => `(() => {
  const el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return "missing ${selector}";
  const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${JSON.stringify(value)});
  el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
})()`;

const submitForm = `(() => { const form = document.querySelector("main form.form-card form, main .form-card form, main .enquiry-card form"); if (!form) return "no form"; form.querySelector('button[type="submit"]').click(); })()`;

const readForm = `JSON.stringify({
  fieldErrors: [...document.querySelectorAll(".field__error")].map((e) => e.textContent),
  status: document.querySelector(".form-status")?.innerText ?? null,
  invalidCount: document.querySelectorAll('[aria-invalid="true"]').length,
})`;

const cases = [
  // ---------- Desktop homepage sections ----------
  { name: "d-home-top", path: "/", viewport: desktop },
  { name: "d-home-featured", path: "/", viewport: desktop, scrollTo: "#featured-title" },
  { name: "d-home-why", path: "/", viewport: desktop, scrollTo: "#why-title" },
  { name: "d-home-process", path: "/", viewport: desktop, scrollTo: "#process-title" },
  {
    name: "d-home-process-selling",
    path: "/",
    viewport: desktop,
    scrollTo: "#process-title",
    actions: [{ script: `document.querySelector("#process-tab-selling").click()`, wait: 500 }],
    report: `JSON.stringify({ selected: document.querySelector('[role="tab"][aria-selected="true"]')?.innerText, steps: [...document.querySelectorAll('[role="tabpanel"] .step h3')].map((h) => h.innerText) })`,
  },
  { name: "d-home-services", path: "/", viewport: desktop, scrollTo: "#services-title" },
  { name: "d-home-trust", path: "/", viewport: desktop, scrollTo: "#trust-title" },
  { name: "d-home-cta", path: "/", viewport: desktop, scrollTo: "#cta-band-title" },
  { name: "d-about-top", path: "/about", viewport: desktop },
  { name: "d-services-top", path: "/services", viewport: desktop },
  { name: "d-buycars-top", path: "/buy-cars", viewport: desktop },
  { name: "d-vehicle-top", path: "/buy-cars/hyundai-i20-sportz", viewport: desktop },
  { name: "d-notfound", path: "/does-not-exist", viewport: desktop },

  // ---------- Filters, sorting, load more ----------
  {
    name: "d-buycars-filtered",
    path: "/buy-cars?brand=BMW&budget=2000000-4000000&sort=price-desc",
    viewport: desktop,
    report: `JSON.stringify({ count: document.querySelector(".filter-panel__count")?.innerText, titles: [...document.querySelectorAll(".car-card__title")].map((e) => e.innerText), sort: document.querySelector("#filter-sort")?.value, brand: document.querySelector("#filter-brand")?.value })`,
  },
  {
    name: "d-buycars-loadmore",
    path: "/buy-cars",
    viewport: desktop,
    scrollTo: ".load-more",
    actions: [{ script: `document.querySelector(".load-more button").click()`, wait: 500 }],
    report: `JSON.stringify({ cards: document.querySelectorAll(".car-card").length, loadMoreGone: !document.querySelector(".load-more"), url: location.pathname + location.search })`,
  },
  {
    name: "d-buycars-empty",
    path: "/buy-cars?q=zzzz-no-match",
    viewport: desktop,
    report: `JSON.stringify({ empty: document.querySelector(".empty-state h2")?.innerText ?? null, cards: document.querySelectorAll(".car-card").length })`,
  },

  // ---------- Forms ----------
  {
    name: "d-contact-errors",
    path: "/contact",
    viewport: desktop,
    actions: [{ script: submitForm, wait: 1200 }],
    report: readForm,
  },
  {
    name: "d-contact-valid",
    path: "/contact?category=automotive-services",
    viewport: desktop,
    actions: [
      { script: `JSON.stringify(document.querySelector("#contact-category")?.value)`, wait: 100 },
      { script: setVal("#contact-name", "Test User"), wait: 100 },
      { script: setVal("#contact-email", "test@example.com"), wait: 100 },
      { script: setVal("#contact-phone", "9876543210"), wait: 100 },
      { script: setVal("#contact-message", "I would like to know more about REVORA automotive services."), wait: 100 },
      { script: submitForm, wait: 1500 },
    ],
    report: `JSON.stringify({ preselectedCategory: document.querySelector("#contact-category")?.options[document.querySelector("#contact-category").selectedIndex]?.text, fieldErrors: [...document.querySelectorAll(".field__error")].map((e) => e.textContent), status: document.querySelector(".form-status")?.innerText ?? null, invalidCount: document.querySelectorAll('[aria-invalid="true"]').length })`,
  },
  {
    name: "d-sell-errors",
    path: "/sell-your-car",
    viewport: desktop,
    actions: [{ script: submitForm, wait: 1200 }],
    report: readForm,
  },
  {
    name: "d-sell-valid",
    path: "/sell-your-car",
    viewport: desktop,
    scrollTo: "#sell-fullName",
    actions: [
      { script: setVal("#sell-fullName", "Test Seller"), wait: 80 },
      { script: setVal("#sell-mobile", "+91 98765 43210"), wait: 80 },
      { script: setVal("#sell-email", "seller@example.com"), wait: 80 },
      { script: setVal("#sell-brand", "Hyundai"), wait: 80 },
      { script: setVal("#sell-model", "i20 Sportz"), wait: 80 },
      { script: setVal("#sell-year", "2021"), wait: 80 },
      { script: setVal("#sell-registrationLocation", "Pune, Maharashtra"), wait: 80 },
      { script: setVal("#sell-km", "34000"), wait: 80 },
      { script: setVal("#sell-fuel", "Petrol"), wait: 80 },
      { script: setVal("#sell-transmission", "Manual"), wait: 80 },
      { script: setVal("#sell-expectedPrice", "700000"), wait: 80 },
      { script: setVal("#sell-additionalInfo", "Single owner, full service history."), wait: 80 },
      { script: submitForm, wait: 1500 },
    ],
    report: readForm,
  },
  {
    name: "d-vehicle-enquiry",
    path: "/buy-cars/hyundai-i20-sportz",
    viewport: desktop,
    scrollTo: "#enquiry",
    offset: -90,
    actions: [
      { script: setVal("#vehicle-name", "Test Buyer"), wait: 80 },
      { script: setVal("#vehicle-phone", "9876543210"), wait: 80 },
      { script: setVal("#vehicle-email", "buyer@example.com"), wait: 80 },
      { script: setVal("#vehicle-message", "Is a test drive possible this weekend?"), wait: 80 },
      { script: submitForm, wait: 1600 },
    ],
    report: readForm,
  },
  {
    name: "d-legal-glossary-check",
    path: "/legal/disclaimer",
    viewport: desktop,
    report: `JSON.stringify({ h1: document.querySelector("h1")?.innerText, sections: document.querySelectorAll(".legal-doc section").length, notice: Boolean(document.querySelector(".legal-doc__notice")) })`,
  },

  // ---------- Mobile ----------
  { name: "m-home-top", path: "/", viewport: mobile },
  {
    name: "m-menu-open",
    path: "/",
    viewport: mobile,
    actions: [{ script: `document.querySelector(".menu-toggle").click()`, wait: 400 }],
    report: `JSON.stringify({ expanded: document.querySelector(".menu-toggle").getAttribute("aria-expanded"), links: [...document.querySelectorAll(".mobile-nav__link")].map((a) => a.innerText), navVisible: getComputedStyle(document.querySelector("#mobile-nav")).display })`,
  },
  { name: "m-home-featured", path: "/", viewport: mobile, scrollTo: "#featured-title" },
  { name: "m-home-why", path: "/", viewport: mobile, scrollTo: "#why-title" },
  { name: "m-home-process", path: "/", viewport: mobile, scrollTo: "#process-title" },
  { name: "m-home-services", path: "/", viewport: mobile, scrollTo: "#services-title" },
  { name: "m-home-trust", path: "/", viewport: mobile, scrollTo: "#trust-title" },
  { name: "m-home-cta", path: "/", viewport: mobile, scrollTo: "#cta-band-title" },
  { name: "m-buycars-top", path: "/buy-cars", viewport: mobile },
  { name: "m-buycars-cards", path: "/buy-cars", viewport: mobile, scrollTo: ".browser-notice" },
  { name: "m-vehicle-top", path: "/buy-cars/hyundai-i20-sportz", viewport: mobile },
  { name: "m-vehicle-form", path: "/buy-cars/hyundai-i20-sportz", viewport: mobile, scrollTo: "#enquiry" },
  { name: "m-sell-top", path: "/sell-your-car", viewport: mobile },
  { name: "m-sell-photos", path: "/sell-your-car", viewport: mobile, scrollTo: "#sell-photos", offset: -320 },
  { name: "m-contact-top", path: "/contact", viewport: mobile, scrollTo: "#contact-form-title" },
  { name: "m-contact-details", path: "/contact", viewport: mobile, scrollTo: "#contact-details-title" },
  { name: "m-services-top", path: "/services", viewport: mobile },
  { name: "m-about-top", path: "/about", viewport: mobile },
  { name: "m-legal-top", path: "/legal/terms-and-conditions", viewport: mobile },
];

const reports = [];
const problems = [];
const only = process.env.QA_ONLY ? process.env.QA_ONLY.split(",").map((name) => name.trim()) : null;
const activeCases = only ? cases.filter((testCase) => only.includes(testCase.name)) : cases;

for (const testCase of activeCases) {
  await goto(testCase.path, testCase.viewport);

  if (testCase.scrollTo) {
    await evaluate(
      `(() => { document.documentElement.style.scrollBehavior = "auto"; const el = document.querySelector(${JSON.stringify(testCase.scrollTo)}); if (el) { el.scrollIntoView({ block: "start", behavior: "instant" }); window.scrollBy(0, ${testCase.offset ?? -90}); } else { return "scroll target missing"; } })()`,
    );
    await sleep(600);
  }

  if (testCase.actions) {
    for (const action of testCase.actions) {
      await evaluate(action.script);
      await sleep(action.wait ?? 300);
    }
  }

  if (testCase.report) {
    const out = await evaluate(testCase.report);
    reports.push(`${testCase.name}: ${typeof out === "string" ? out : JSON.stringify(out)}`);
  }

  const overflow = await evaluate(
    `JSON.stringify({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bodySw: document.body.scrollWidth })`,
  );
  try {
    const parsed = JSON.parse(overflow);
    if (parsed.sw > parsed.cw + 1) {
      problems.push(`${testCase.name}: HORIZONTAL OVERFLOW scrollWidth=${parsed.sw} clientWidth=${parsed.cw}`);
    }
  } catch {
    // ignore
  }

  for (const error of consoleErrors) problems.push(`${testCase.name}: CONSOLE ${error}`);
  consoleErrors = [];

  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 78 });
  await writeFile(path.join(OUT, `${testCase.name}.jpg`), Buffer.from(data, "base64"));
  console.log(`shot ${testCase.name}`);
}

console.log("\n=== REPORTS ===");
for (const line of reports) console.log(line);
console.log("\n=== PROBLEMS ===");
if (problems.length === 0) console.log("none");
for (const line of problems) console.log(line);

ws.close();
chrome.kill();
