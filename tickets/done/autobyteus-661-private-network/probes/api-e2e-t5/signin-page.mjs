// T-5: the Private Network page's sign-in in the packaged app. Usage: node signin-page.mjs <cdp> <node port> <admin url>
import { createRequire } from "node:module";
import { evaluate } from "./cdp.mjs";
import { uiEntry } from "./ui.mjs";
const require = createRequire("/tmp/661-api/t5/clone/autobyteus-server-ts/package.json");
const WebSocket = require("ws");
const [port, srv, admin] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const main = targets.find((t) => t.type === "page"); const frame = targets.find((t) => t.type === "iframe" && t.url.includes("private-network"));
// console of the app window (the bridge) and of the page
const consoleLines = [];
const listen = (wsUrl, who) => { const ws = new WebSocket(wsUrl, { perMessageDeflate: false }); ws.on("open", () => ws.send(JSON.stringify({ id: 1, method: "Runtime.enable" }))); ws.on("message", (raw) => { const m = JSON.parse(String(raw)); if (m.method === "Runtime.consoleAPICalled") consoleLines.push(`${who} ${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`); }); return ws; };
const w1 = listen(main.webSocketDebuggerUrl, "app"); const w2 = listen(frame.webSocketDebuggerUrl, "page");
await new Promise((r) => setTimeout(r, 800));
const pageText = () => evaluate(frame.webSocketDebuggerUrl, `document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 600)`);
const clicked = await evaluate(frame.webSocketDebuggerUrl, `(() => { const b = [...document.querySelectorAll('button')].find((x) => /Sign in with Tailscale/.test(x.textContent)); b?.click(); return b?.textContent.trim() ?? null; })()`);
await new Promise((r) => setTimeout(r, 6000));
const afterClick = await pageText();
// the pending link, from the same action the page called
const m = await uiEntry(port);
const link = await m.js(`fetch('http://127.0.0.1:${srv}/rest/extensions/private-network/actions/signIn', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'null' }).then((r) => r.json()).then((b) => b.output?.loginUrl ?? JSON.stringify(b))`);
const completed = await (await fetch(`${admin}/complete?url=${encodeURIComponent(link)}`)).text();
let joined = null; for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 1500)); const t = await pageText(); if (/This machine|My machines/.test(t)) { joined = t; break; } }
await m.js(`document.querySelector('iframe')?.scrollIntoView({ block: 'start' })`); await m.shot("shots/pn-page-joined.png");
w1.close(); w2.close();
console.log(JSON.stringify({ clicked, afterClick, linkIsHttp: /^http:\/\//.test(link), completed, joined, console: consoleLines.map((l) => l.replace(/\/auth\/[0-9a-f]+/g, "/auth/<masked>")), linkInConsole: consoleLines.some((l) => l.includes(link)) }, null, 1));
