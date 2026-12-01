// API-PC-10 (autobyteus-661 round 16, PC-F2 in the real product): D1's main window controls B at its private address
// (Found on your private network → Control, with B's access code), then the row's **Pair** (one click). Then: both
// records keep the other's machine and private address; signed requests both ways; D1's node holds no direct
// connection to B (B's private address is reachable only through the relay); and each program's TCP listeners are on
// loopback only (PC-F1). Never prints a code, credential, grant or key.
// Usage: node pc10-pair.mjs   (reads /private/tmp/661-api/r16/pc10)
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { ui } from "./ui.mjs";
const D = "/private/tmp/661-api/r16/pc10";
const [cp, srv] = fs.readFileSync(`${D}/d1-ports`, "utf8").trim().split(" ");
const s = JSON.parse(fs.readFileSync(`${D}/s/stack.json`, "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PEER = "nodeId name address machine account relation paired";
const bgql = async (q, v) => (await (await fetch(`${s.b.baseUrl}/graphql`, { method: "POST", headers: { authorization: `Bearer ${s.owner}`, "content-type": "application/json" }, body: JSON.stringify({ query: q, variables: v }) })).json());
const m = await ui(Number(cp));
const dgql = (q, v) => m.js(`fetch('http://127.0.0.1:${srv}/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: ${JSON.stringify(q)}, variables: ${JSON.stringify(v ?? {})} }) }).then((r) => r.json())`);
const out = { b: { private: `${s.b.ip}:8000`, machine: s.b.machine } };
const d1 = (await dgql("{ privateNetwork { state machine { id name } } }")).data.privateNetwork;
out.d1 = { state: d1.state, machine: d1.machine?.id, machineName: d1.machine?.name };
out.d1NodeId = (await m.js(`fetch('http://127.0.0.1:${srv}/rest/remote-access/status').then((r) => r.json())`)).nodeId;

// 1. B's access code (the Docker Guide's command on B's data folder), kept in memory only.
const cli = execFileSync(process.execPath, ["dist/node-access-cli.js", "access-code", "--data-dir", s.b.dataDir, "--address", `${s.b.ip}:8000`],
  { cwd: "/tmp/661-api/r16/clone/autobyteus-server-ts", env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR }, encoding: "utf8" });
const code = cli.match(/abps_[A-Za-z0-9_-]+/)?.[0];
if (!code) throw new Error("no access code in the CLI's output");

// 2. Found on your private network → Control (B), with the code.
await m.nav("#/chat"); await m.nav("#/nodes");
let found = null; for (let i = 0; i < 40 && !(found ?? "").includes(s.b.ip); i++) { found = await m.text("private-network-found"); if (!(found ?? "").includes(s.b.ip)) { await m.js(`[...document.querySelectorAll('[data-testid="private-network-found-card"] button')].find((b) => /check again/i.test(b.textContent))?.click()`); await sleep(1500); } }
out.foundBefore = found?.slice(0, 240);
const ctl = (await m.ids("private-network-control-"))[0];
out.controlButton = ctl; await m.click(ctl); await sleep(1000);
const input = (await m.js(`[...document.querySelectorAll('[data-testid="private-network-found-card"] input')].map((e) => e.dataset.testid)`))[0];
await m.set(input, code); await sleep(500);
out.controlSubmit = await m.js(`(() => { const f = document.querySelector('[data-testid="private-network-found-card"] form'); const b = f?.querySelector('button[type="submit"]'); if (b) { b.click(); return b.dataset.testid || b.textContent.trim(); } return null; })()`);
const rowOfB = () => m.js(`[...document.querySelectorAll('[data-testid^="node-row-"]')].map((e) => ({ rowId: e.dataset.testid.slice(9), text: e.textContent.replace(/\\s+/g, ' ').trim(), inControlled: !!e.closest('[data-testid="node-list"]'), inPaired: !!e.closest('[data-testid="paired-list"]'), pair: !!e.querySelector('[data-testid^="node-pair-"]') })).find((r) => r.text.includes(${JSON.stringify(s.b.ip)})) ?? null`);
let row = null; for (let i = 0; i < 40 && !(row?.inControlled && row.pair); i++) { await sleep(1000); row = await rowOfB(); }
out.bRowControlled = row && { ...row, text: row.text.slice(0, 220) };
await m.js(`document.querySelector('[data-testid="node-list-card"]')?.scrollIntoView({ block: 'start' })`); await m.shot(`${D}/shots/pc10-b-controlled.png`);
if (!row?.pair) { console.log(JSON.stringify(out, null, 1)); throw new Error("B's row has no Pair"); }

// 3. The row's Pair, one click.
const peersOnB0 = ((await bgql(`{ peerNodes { ${PEER} } }`)).data?.peerNodes ?? []).length;
const t0 = Date.now(); await m.click(`node-pair-${row.rowId}`);
let after = null; for (let i = 0; i < 60; i++) { await sleep(1000); after = await rowOfB(); if (after && /Paired/.test(after.text) && !after.pair) break; }
out.pairMs = Date.now() - t0;
out.bRowAfter = after && { ...after, text: after.text.slice(0, 260) };
out.notice = await m.js(`[...document.querySelectorAll('[data-testid*="pair"], [role="status"], [role="alert"]')].map((e) => e.textContent.replace(/\\s+/g, ' ').trim()).filter((t) => /pair/i.test(t)).slice(0, 4)`);
await m.shot(`${D}/shots/pc10-b-paired.png`);

// 4. Both records.
out.d1RecordOfB = ((await dgql(`{ peerNodes { ${PEER} } }`)).data?.peerNodes ?? []).find((p) => p.nodeId === s.b.nodeId) ?? null;
const bPeers = (await bgql(`{ peerNodes { ${PEER} } }`)).data?.peerNodes ?? [];
out.bRecordOfD1 = bPeers.find((p) => p.nodeId === out.d1NodeId) ?? null; out.bPeersBefore = peersOnB0; out.bPeersAfter = bPeers.length;

// 5. Signed requests both ways.
const AV = "query($n:String!){ peerNodeAvailability(nodeId:$n){ available refusalCode unreachableReason } }";
out.d1ToB = (await dgql(AV, { n: s.b.nodeId })).data?.peerNodeAvailability ?? null;
out.bToD1 = (await bgql(AV, { n: out.d1NodeId })).data?.peerNodeAvailability ?? null;

// 6. Sockets: D1's embedded node holds no connection to B's private address; each program listens on loopback only.
const lsof = (args) => { try { return execFileSync("/usr/sbin/lsof", args, { encoding: "utf8" }); } catch (e) { if (e.status === 1) return ""; throw e; } };
const pidsOf = (pattern) => execFileSync("/usr/bin/pgrep", ["-f", pattern], { encoding: "utf8" }).trim().split("\n").filter(Boolean);
const serverPids = lsof(["-t", `-iTCP:${srv}`, "-sTCP:LISTEN", "-nP"]).trim().split("\n").filter(Boolean);
out.d1ServerPids = serverPids;
out.d1DirectToB = serverPids.flatMap((p) => lsof(["-a", "-p", p, "-iTCP", "-nP"]).split("\n").filter((l) => l.includes(s.b.ip)));
const programs = pidsOf("autobyteus-network-real");
out.programListeners = Object.fromEntries(programs.map((p) => [p, lsof(["-a", "-p", p, "-iTCP", "-sTCP:LISTEN", "-nP"]).split("\n").slice(1).filter(Boolean).map((l) => l.split(/\s+/).slice(-2, -1)[0])]));
out.programListenersAllLoopback = Object.values(out.programListeners).every((l) => l.length > 0 && l.every((a) => a.startsWith("127.0.0.1:") || a.startsWith("[::1]:")));
console.log(JSON.stringify(out, null, 1));
