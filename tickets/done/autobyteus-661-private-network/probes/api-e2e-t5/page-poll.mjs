// CR-T5-006: with the page open and joined, a machine that joins appears without reopening the page (polls every 15 s
// while joined). Usage: node page-poll.mjs <cdp> <node port>
import { spawn } from "node:child_process";
import fs from "node:fs";
import { evaluate } from "./cdp.mjs";
import { uiEntry } from "./ui.mjs";
const [port, srv] = [Number(process.argv[2]), process.argv[3]];
const net = "/tmp/661-api/t5/tn"; const controlUrl = fs.readFileSync(`${net}/control-url`, "utf8").trim(); const admin = fs.readFileSync(`${net}/admin-url`, "utf8").trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
await m.js(`fetch('http://127.0.0.1:${srv}/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: 'mutation{ setExtensionEnabled(id: "private-network", enabled: true){ id } }' }) })`);
await sleep(4000);
await m.nav("#/chat"); await m.nav("#/settings?section=extensions"); await sleep(2500);
if (!(await m.js(`!!document.querySelector('iframe')`))) { await m.js(`[...document.querySelectorAll('button')].find((b) => /Show settings/.test(b.textContent))?.click()`); await sleep(4000); }
const frame = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "iframe" && t.url.includes("private-network"));
const text = () => evaluate(frame.webSocketDebuggerUrl, `document.body.innerText.replace(/\\s+/g, ' ')`);
// join through the page (sign-in link from the same action; guard: testcontrol's)
await evaluate(frame.webSocketDebuggerUrl, `[...document.querySelectorAll('button')].find((x) => /Sign in with Tailscale/.test(x.textContent))?.click()`);
await sleep(3000);
const link = await m.js(`fetch('http://127.0.0.1:${srv}/rest/extensions/private-network/actions/signIn', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'null' }).then((r) => r.json()).then((b) => b.output?.loginUrl ?? null)`);
if (!link?.startsWith(`${controlUrl}/auth/`)) throw new Error("guard: not testcontrol's link");
await fetch(`${admin}/complete?url=${encodeURIComponent(link)}`);
for (let i = 0; i < 30 && !/This machine/.test(await text()); i++) await sleep(1000);
const before = (await text()).match(/My machines \d+/)?.[0];
// a machine joins while the page stays open
const peer = spawn(process.execPath, ["xss-peer.mjs", net, "abx-late-peer"], { env: { ...process.env, ABN_BIN: "/tmp/661-api/t5/prog/autobyteus-network-4d9d" }, stdio: ["ignore", "pipe", "pipe"] });
let joinedAt = null; peer.stdout.on("data", (c) => { if (/joinedAs/.test(String(c))) joinedAt = Date.now(); });
for (let i = 0; i < 60 && !joinedAt; i++) await sleep(500);
let seenAt = null; for (let i = 0; i < 40; i++) { if ((await text()).includes("abx-late-peer")) { seenAt = Date.now(); break; } await sleep(1000); }
await m.js(`document.querySelector('iframe')?.scrollIntoView({ block: 'start' })`); await m.shot("shots/page-poll-late-peer.png");
const after = (await text()).match(/My machines \d+/)?.[0];
peer.kill("SIGTERM");
console.log(JSON.stringify({ before, after, peerJoined: Boolean(joinedAt), appearedWithoutReopenAfterMs: seenAt && joinedAt ? seenAt - joinedAt : null }, null, 1));
process.exit(0);
