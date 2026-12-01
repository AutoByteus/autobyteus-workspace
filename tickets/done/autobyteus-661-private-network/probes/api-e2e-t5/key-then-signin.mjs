// Characterise: join → leave → useAuthKey (a made-up key) → signIn, on the bare program (testcontrol, sign-in required).
import fs from "node:fs";
import { Program, check, sleep, startStandinNode, summary } from "/tmp/661-api/t2r/lib.mjs";
const net = process.argv[2];
const controlUrl = fs.readFileSync(`${net}/control-url`, "utf8").trim();
const adminUrl = fs.readFileSync(`${net}/admin-url`, "utf8").trim();
const root = fs.mkdtempSync("/tmp/661-api/t5/ks-");
const node = await startStandinNode(`${root}/a.sock`);
const A = new Program("A", { stateDir: `${root}/a`, hostname: "abx-ks-a", callerSocket: `${root}/a.sock`, controlUrl });
try {
  await A.start();
  const s1 = await A.call("signIn"); await fetch(`${adminUrl}/complete?url=${encodeURIComponent(s1.result.loginUrl)}`); await A.waitState("joined");
  await A.call("leave"); await A.waitState("notJoined");
  const k = await A.call("useAuthKey", { key: "tskey-auth-kAPIE2EKS-1234567890abcdefghij" });
  const t0 = Date.now(); const s2 = await A.call("signIn", undefined, 70_000); const ms = Date.now() - t0;
  check("after a refused key, signIn gives a link", s2.ok && /\/auth\//.test(s2.result?.loginUrl ?? ""), { keyReply: k.ok ? "ok" : k.error, signIn: s2.ok ? "link" : s2.error, ms, state: (await A.status()).state });
  await A.closeStdin(); await A.start();
  const s3 = await A.call("signIn", undefined, 70_000);
  check("after a restart, signIn gives a link", s3.ok && /\/auth\//.test(s3.result?.loginUrl ?? ""), s3.ok ? "link" : s3.error);
} catch (e) { check("UNEXPECTED", false, String(e?.stack ?? e)); }
finally { A.kill(); await node.close(); process.exit(summary() ? 1 : 0); }
