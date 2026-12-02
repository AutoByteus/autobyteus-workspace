// Reproduction (autobyteus-661 T-2 program, found in T-6 API/E2E): a machine that is joined is restarted; `signIn`
// asked right after the `ready` event gives a NEW sign-in link instead of ALREADY_JOINED, the program then reports
// `joined`, and the hand-over to/from the other machine stops working until that link is completed.
// Usage: node signin-after-restart.mjs <net-dir>   (testcontrol with ABN_E2E_ONLINE=1)
import fs from "node:fs";
import netmod from "node:net";
import { Program, absReq, basic, check, relayRaw, sleep, startStandinNode, summary, until } from "/tmp/661-api/t2r/lib.mjs";

const net = process.argv[2];
let delayMs = 0;
const realControl = new URL(fs.readFileSync(`${process.argv[2]}/control-url`, "utf8").trim());
const fwd = netmod.createServer((c) => { setTimeout(() => { const u = netmod.connect(Number(realControl.port), "127.0.0.1"); c.pipe(u); u.pipe(c); u.on("error", () => c.destroy()); c.on("error", () => u.destroy()); }, delayMs); });
await new Promise((r) => fwd.listen(0, "127.0.0.1", r));
const slowControl = `http://127.0.0.1:${fwd.address().port}`;
const controlUrl = fs.readFileSync(`${net}/control-url`, "utf8").trim();
const adminUrl = fs.readFileSync(`${net}/admin-url`, "utf8").trim();
const root = fs.mkdtempSync("/tmp/661-api/t6/sr-");
const complete = async (u) => (await (await fetch(`${adminUrl}/complete?url=${encodeURIComponent(u)}`)).text()) === "true";
const nodeA = await startStandinNode(`${root}/a.sock`); const nodeB = await startStandinNode(`${root}/b.sock`);
const A = new Program("A", { stateDir: `${root}/a`, hostname: "abx-sr-a", callerSocket: `${root}/a.sock`, controlUrl: process.env.SLOW ? slowControl : controlUrl });
const B = new Program("B", { stateDir: `${root}/b`, hostname: "abx-sr-b", callerSocket: `${root}/b.sock`, controlUrl });
const reach = async () => { const r = await A.relay(); const x = await relayRaw(r.port, absReq(`http://${bIp}:8000/x`, basic("autobyteus", r.credential)), { ms: 8000 }); return x.status; };
let bIp = "";
try {
  await A.start(); await B.start();
  for (const p of [A, B]) { const s = await p.call("signIn"); await complete(s.result.loginUrl); }
  await A.waitState("joined"); bIp = (await B.waitState("joined")).machine.ip;
  const before = await until("A reaches B", async () => (await reach()) === 200 && 200, 60_000);
  check("R-0 joined, A reaches B through its relay", before === 200);
  const old = A.child; const oldExited = A.exited; old.stdin.end(); // as the stand-in's stop(): stdin closed, exit not awaited
  await sleep(Number(process.env.GAP_MS ?? 0));
  delayMs = Number(process.env.SLOW ?? 0); // the coordination server answers slowly after the restart (a busy machine)
  await A.start();
  const oldStillRunning = old.exitCode === null; await oldExited;
  console.log(`old program still running when the new one started: ${oldStillRunning}`);
  const seq = []; if (process.env.NOSIGNIN) { for (let i = 0; i < 20; i++) { seq.push((await A.status()).state); if (i === 9) delayMs = 0; await sleep(1000); } console.log(`states each second (control slow for the first ~10 s): ${seq.join(",")}`); }
  const asked = process.env.NOSIGNIN ? { ok: false, error: { code: "ALREADY_JOINED", message: "(not asked)" } } : await A.call("signIn"); // as a server part that asks signIn when the machine is not (yet) seen joined
  const st0 = (await A.status()).state;
  check("R-1 signIn right after the restart of a joined machine: ALREADY_JOINED expected", !asked.ok && asked.error?.code === "ALREADY_JOINED",
    { reply: asked.ok ? { loginUrl: "…" } : asked.error, stateRightAfter: st0 });
  delayMs = 0;
  await sleep(15_000);
  const st = await A.status();
  let status = 0; for (let i = 0; i < 6; i++) { status = await reach(); if (status === 200) break; await sleep(5000); }
  check("R-2 then the machine reaches B (it reports joined)", status === 200, { state: st.state, relayToB: status });
  if (asked.ok) {
    await complete(asked.result.loginUrl);
    const after = await until("A reaches B after the link", async () => (await reach()) === 200 && 200, 60_000).catch(() => 0);
    console.log(`after completing the second link: relay to B ${after}`);
  }
} catch (e) { check("UNEXPECTED", false, String(e?.stack ?? e)); }
finally { fwd.close(); A.kill(); B.kill(); await nodeA.close(); await nodeB.close(); process.exit(summary() ? 1 : 0); }
