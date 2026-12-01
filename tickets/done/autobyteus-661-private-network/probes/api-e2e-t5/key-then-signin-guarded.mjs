// Characterise: join → leave → useAuthKey (a made-up key) → signIn, on the bare program (testcontrol, sign-in required).
import fs from "node:fs";
import { Program, check, sleep, startStandinNode, summary } from "/tmp/661-api/t5/lib.mjs";
const net = process.argv[2];
const controlUrl = fs.readFileSync(`${net}/control-url`, "utf8").trim();
const adminUrl = fs.readFileSync(`${net}/admin-url`, "utf8").trim();
const root = fs.mkdtempSync("/tmp/661-api/t5/ks-");
const node = await startStandinNode(`${root}/a.sock`);
const A = new Program("A", { stateDir: `${root}/a`, hostname: "abx-ks-a", callerSocket: `${root}/a.sock`, controlUrl, extra: ["--verbose"] });
const fromTestControl = (link) => typeof link === "string" && link.startsWith(`${controlUrl}/auth/`);
try {
  await A.start();
  const s1 = await A.call("signIn"); check("guard: the first link is testcontrol's", fromTestControl(s1.result?.loginUrl), (s1.result?.loginUrl ?? "").replace(/\/auth\/.*/, "/auth/…")); await fetch(`${adminUrl}/complete?url=${encodeURIComponent(s1.result.loginUrl)}`); await A.waitState("joined");
  await A.call("leave"); await A.waitState("notJoined");
  const k = await A.call("useAuthKey", { key: "tskey-auth-kAPIE2EKS-1234567890abcdefghij" });
  const t0 = Date.now(); const s2 = await A.call("signIn", undefined, 70_000); const ms = Date.now() - t0;
  check("after a refused key, signIn gives testcontrol's link", s2.ok && fromTestControl(s2.result?.loginUrl), { keyReply: k.ok ? "ok" : k.error, signIn: s2.ok ? "link" : s2.error, ms, state: (await A.status()).state });
  if (s2.ok && fromTestControl(s2.result.loginUrl)) { await fetch(`${adminUrl}/complete?url=${encodeURIComponent(s2.result.loginUrl)}`); const st = await A.waitState("joined").catch(() => null); check("completing that link joins", st?.state === "joined", st?.state); }
  const outside = A.stderr.split("\n").filter((l) => /tailscale\.com|127\.0\.0\.1:9\b|proxyconnect/i.test(l)).map((l) => l.slice(0, 160));
  // Strict: no login attempt toward Tailscale's service at all (even one the closed proxy stopped). The startup notice
  // "tshttpproxy: using proxy … for URL" is the proxy setting, not a connection.
  const attempts = outside.filter((l) => /tailscale\.com/.test(l) && !/tshttpproxy: using proxy/.test(l));
  check("guard: no attempt to reach Tailscale's service", attempts.length === 0, attempts.slice(0, 3));
} catch (e) { check("UNEXPECTED", false, String(e?.stack ?? e)); }
finally { A.kill(); await node.close(); process.exit(summary() ? 1 : 0); }
