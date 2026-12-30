// Audit-only helper: tablet (820px) screenshots, full page height via tall viewport.
import { spawn } from "node:child_process";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9336;
const BASE = "http://localhost:3000";
const OUT = path.resolve("audit-reports/evidence");
await mkdir(OUT, { recursive: true });
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.resolve("audit-reports/evidence/tablet-profile")}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60 && !ws; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    const page = list.find((t) => t.type === "page");
    if (page?.webSocketDebuggerUrl) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch {}
  if (!ws) await sleep(250);
}
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("ws")); });
let id = 1; const pending = new Map(); const listeners = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); return; } const w = listeners.get(m.method); if (w) { listeners.delete(m.method); w.forEach((fn) => fn()); } };
const send = (method, params = {}) => new Promise((resolve, reject) => { const i = id++; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params })); });
const once = (method) => new Promise((resolve) => { const t = setTimeout(resolve, 12000); listeners.set(method, [() => { clearTimeout(t); resolve(); }]); });
const ev = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
await send("Page.enable"); await send("Runtime.enable");
for (const [name, p, h] of [["tablet-home", "/", 2100], ["tablet-buycars", "/buy-cars", 1900], ["tablet-vehicle", "/buy-cars/hyundai-i20-sportz", 1800]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: 820, height: h, deviceScaleFactor: 1, mobile: false });
  const loaded = once("Page.loadEventFired"); await send("Page.navigate", { url: BASE + p }); await loaded; await sleep(1200);
  const overflow = await ev(`JSON.stringify({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })`);
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 72 });
  await writeFile(path.join(OUT, `${name}.jpg`), Buffer.from(data, "base64"));
  console.log(name, overflow);
}
ws.close(); chrome.kill();
