// CRR-030 rerun on the page: Use an auth key (a made-up key, refused) → Sign in instead → Sign in with Tailscale → the
// link is testcontrol's (guard) → completed → joined. Usage: node page-key-then-signin.mjs <cdp> <node port> <net dir>
import fs from "node:fs";
import { evaluate } from "./cdp.mjs";
import { uiEntry } from "./ui.mjs";
const [port, srv, net] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const controlUrl = fs.readFileSync(`${net}/control-url`, "utf8").trim(); const admin = fs.readFileSync(`${net}/admin-url`, "utf8").trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
await m.nav("#/settings?section=extensions"); await sleep(2500);
if (!(await m.js(`!!document.querySelector('iframe')`))) { await m.js(`[...document.querySelectorAll('button')].find((b) => /Show settings/.test(b.textContent))?.click()`); await sleep(4000); }
const frame = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "iframe" && t.url.includes("private-network"));
const ev = (e) => evaluate(frame.webSocketDebuggerUrl, e);
const text = () => ev(`document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 400)`);
const press = (re) => ev(`(() => { const b = [...document.querySelectorAll('button, a')].find((x) => ${re}.test(x.textContent.trim())); b?.click(); return b?.textContent.trim() ?? null; })()`);
const start = await text();
await press(/Use an auth key instead/); await sleep(600);
await ev(`(() => { const i = document.querySelector('input'); i.value = 'tskey-auth-kAPIE2EPAGE-1234567890abcdefgh'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
await press(/^Join$/); await sleep(5000);
const refused = await text();
await press(/Sign in instead/); await sleep(600);
await press(/Sign in with Tailscale/); await sleep(4000);
const waiting = await text();
const link = await m.js(`fetch('http://127.0.0.1:${srv}/rest/extensions/private-network/actions/signIn', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'null' }).then((r) => r.json()).then((b) => b.output?.loginUrl ?? null)`);
const fromTestControl = typeof link === "string" && link.startsWith(`${controlUrl}/auth/`);
if (fromTestControl) await fetch(`${admin}/complete?url=${encodeURIComponent(link)}`);
let joined = null; for (let i = 0; i < 40 && fromTestControl; i++) { await sleep(1500); const t = await text(); if (/This machine/.test(t)) { joined = t; break; } }
await m.js(`document.querySelector('iframe')?.scrollIntoView({ block: 'start' })`); await m.shot("shots/page-key-then-signin.png");
console.log(JSON.stringify({ start: start.slice(0, 80), refused: refused.match(/Tailscale did not accept[^.]*\./)?.[0] ?? refused.slice(-200), waiting: waiting.slice(0, 110), linkFromTestControl: fromTestControl, joined: joined?.slice(0, 120) ?? null }, null, 1));
