// IR-006: `machines` sharedBy for a machine shared into the tailnet, on the BUILT binary. testcontrol has no sharing, so a
// machine is made "shared-in" the way PoC 2a read it on the founder's tailnet: its DNS name keeps another tailnet's suffix
// (admin /rename → testcontrol UpdateNode). Usage: node shared-cases.mjs <net-dir>  (network with ABN_E2E_ONLINE=1)
import fs from "node:fs";
import { Program, absReq, basic, check, relayRaw, startStandinNode, summary, until } from "./lib.mjs";

const netDir = process.argv[2];
const controlUrl = fs.readFileSync(`${netDir}/control-url`, "utf8").trim();
const adminUrl = fs.readFileSync(`${netDir}/admin-url`, "utf8").trim();
const root = fs.mkdtempSync("/tmp/661-api/t2r/s-");
const complete = async (u) => (await (await fetch(`${adminUrl}/complete?url=${encodeURIComponent(u)}`)).text()) === "true";
const rename = async (id, name) => (await fetch(`${adminUrl}/rename?id=${id}&name=${encodeURIComponent(name)}`, { method: "POST" })).text();
const nodeA = await startStandinNode(`${root}/a.sock`); const nodeB = await startStandinNode(`${root}/b.sock`);
const A = new Program("A", { stateDir: `${root}/a`, hostname: "abx-e2e-a", callerSocket: `${root}/a.sock`, controlUrl });
const B = new Program("B", { stateDir: `${root}/b`, hostname: "abx-e2e-b", callerSocket: `${root}/b.sock`, controlUrl });
const bIn = async (id, want) => until(`B in A's machines (${want})`, async () => { const m = (await A.call("machines")).result.find((x) => x.id === id); return m && want(m) && m; }, 30_000);
try {
  await A.start(); await B.start();
  for (const p of [A, B]) { const s = await p.call("signIn"); if (!(await complete(s.result.loginUrl))) throw new Error("sign-in"); }
  const stA = await A.waitState("joined"); const stB = await B.waitState("joined");
  const id = stB.machine.id;
  const own = await bIn(id, (m) => true);
  check("S-01 a machine under this tailnet's suffix (abx-e2e-b.tail-scale.ts.net): no sharedBy", own.sharedBy === undefined || own.sharedBy === null, own);

  await rename(id, "abx-e2e-b.other-tailnet.ts.net.");
  const shared = await bIn(id, (m) => Boolean(m.sharedBy));
  check("S-02 its DNS name in another tailnet: sharedBy = its owner's account; id, ip, account, online unchanged", shared.sharedBy === stB.machine.account && shared.account === stB.machine.account && shared.ip === stB.machine.ip && shared.online === true, shared);
  const port = (await A.relay()); const r = await until("hand-over still names A at B", async () => { const x = await relayRaw(port.port, absReq(`http://${stB.machine.ip}:8000/s`, basic("autobyteus", port.credential))); return x.status === 200 && x; });
  check("S-03 the hand-over is unchanged for a shared-in machine (B's node is told A's machine)", nodeB.got.at(-1)?.preamble.includes(`"machine":"${stA.machine.id}"`), nodeB.got.at(-1)?.preamble);

  await rename(id, "abx-e2e-b.eviltail-scale.ts.net.");
  const evil = await bIn(id, (m) => Boolean(m.sharedBy));
  check("S-04 a name that only ends with this tailnet's suffix text (…eviltail-scale.ts.net): shared (the label boundary is kept)", evil.sharedBy === stB.machine.account, evil);

  await rename(id, "ABX-E2E-B.Tail-Scale.TS.NET.");
  const upper = await bIn(id, (m) => !m.sharedBy);
  check("S-05 the own suffix in another letter case: not shared", !upper.sharedBy, upper);

  await rename(id, "abx-e2e-b.tail-scale.ts.net.");
  const back = await bIn(id, (m) => !m.sharedBy);
  check("S-06 back under the own suffix: sharedBy gone", !back.sharedBy, back);
  await A.closeStdin(); await B.closeStdin();
  check("S-07 stdout only JSON lines; exit 0", A.nonJson.length === 0 && B.nonJson.length === 0 && A.exit?.code === 0 && B.exit?.code === 0, { a: A.exit, b: B.exit });
} catch (error) { check("UNEXPECTED", false, String(error?.stack ?? error)); }
finally { A.kill(); B.kill(); await nodeA.close(); await nodeB.close(); process.exit(summary() ? 1 : 0); }
