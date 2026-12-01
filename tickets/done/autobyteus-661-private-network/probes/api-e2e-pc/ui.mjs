// UI helpers over raw CDP for the packaged desktop (API/E2E probe). `ui(cdpPort, pageMatch)` → helpers bound to the
// first page whose URL contains pageMatch (default: the main window, the first index.html page).
import { evaluate, pages } from "./cdp.mjs";

export const ui = async (port, match = "index.html", pick = 0) => {
  const list = (await pages(port)).filter((p) => p.url.includes(match));
  const page = list[pick] ?? list[0];
  const js = (expr) => evaluate(page.webSocketDebuggerUrl, expr);
  const sel = (id) => `document.querySelector('[data-testid="' + ${JSON.stringify(id)} + '"]')`;
  return {
    page, js,
    nav: (hash) => js(`(async () => { location.hash = ${JSON.stringify(hash)}; await new Promise((r) => setTimeout(r, 2500)); return location.hash; })()`),
    ids: (prefix = "") => js(`[...document.querySelectorAll('[data-testid]')].map((e) => e.dataset.testid).filter((t) => t.startsWith(${JSON.stringify(prefix)}))`),
    text: (id) => js(`(${sel(id)})?.textContent?.replace(/\\s+/g, ' ').trim() ?? null`),
    exists: (id) => js(`!!(${sel(id)})`),
    set: (id, value) => js(`(() => { const e = ${sel(id)}; if (!e) return false; const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, ${JSON.stringify(value)}); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`),
    click: (id) => js(`(() => { const e = ${sel(id)}; if (!e) return false; e.click(); return true; })()`),
    wait: async (id, ms = 20000, gone = false) => { const end = Date.now() + ms; while (Date.now() < end) { const x = await js(`!!(${sel(id)})`); if (x !== gone) return true; await new Promise((r) => setTimeout(r, 300)); } return false; },
    waitText: async (id, re, ms = 20000) => { const end = Date.now() + ms; let t = null; while (Date.now() < end) { t = await js(`(${sel(id)})?.textContent?.replace(/\\s+/g, ' ').trim() ?? null`); if (t && re.test(t)) return t; await new Promise((r) => setTimeout(r, 300)); } return t; },
    shot: async (file) => { const { default: fs } = await import("node:fs"); const data = await rawCdp(page.webSocketDebuggerUrl, "Page.captureScreenshot", { format: "png" }); fs.writeFileSync(file, Buffer.from(data.data, "base64")); return file; },
  };
};

import { createRequire } from "node:module";
const require = createRequire("/tmp/661-api/r16/clone/autobyteus-server-ts/package.json");
const WebSocket = require("ws");
export const rawCdp = (wsUrl, method, params = {}) => new Promise((resolve, reject) => {
  const ws = new WebSocket(wsUrl, { perMessageDeflate: false });
  ws.on("open", () => ws.send(JSON.stringify({ id: 1, method, params })));
  ws.on("message", (raw) => { const m = JSON.parse(String(raw)); if (m.id === 1) { ws.close(); m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result); } });
  ws.on("error", reject);
});

/** The window bound to a node entry ("embedded-local" = the main window). */
export const uiEntry = async (port, entryId = "embedded-local") => {
  for (const [i, p] of (await pages(port)).entries()) {
    const ctx = await evaluate(p.webSocketDebuggerUrl, "window.electronAPI?.getWindowContext?.()").catch(() => null);
    if (ctx?.entryId === entryId) { const same = (await pages(port)).filter((x) => x.url === p.url); return ui(port, p.url, same.findIndex((x) => x.id === p.id)); }
  }
  throw new Error(`no window for ${entryId}`);
};
