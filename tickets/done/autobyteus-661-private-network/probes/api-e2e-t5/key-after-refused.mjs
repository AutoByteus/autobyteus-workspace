// CRR-030: a refused key, then the network's valid key → joined (a network that requires a key). Guarded.
import fs from "node:fs";
import { Program, check, startStandinNode, summary } from "/tmp/661-api/t5/lib.mjs";
const [net, KEY] = process.argv.slice(2);
const controlUrl = fs.readFileSync(`${net}/control-url`, "utf8").trim();
const root = fs.mkdtempSync("/tmp/661-api/t5/kr-");
const node = await startStandinNode(`${root}/a.sock`);
const A = new Program("A", { stateDir: `${root}/a`, hostname: "abx-kr-a", callerSocket: `${root}/a.sock`, controlUrl, extra: ["--verbose"] });
try {
  await A.start();
  const bad = await A.call("useAuthKey", { key: "tskey-auth-kAPIE2EKR-0000000000000000000000" });
  check("a made-up key is refused", !bad.ok && bad.error.code === "AUTH_KEY_REFUSED", bad.error);
  const good = await A.call("useAuthKey", { key: KEY });
  const st = await A.waitState("joined").catch(() => null);
  check("then the network's key joins", good.ok && st?.state === "joined", { reply: good.ok ? good.result.state : good.error, state: st?.state });
  await A.closeStdin();
  const attempts = A.stderr.split("\n").filter((l) => /tailscale\.com/.test(l) && !/tshttpproxy: using proxy/.test(l));
  check("guard: no attempt to reach Tailscale's service", attempts.length === 0, attempts.slice(0, 3).map((l) => l.slice(0, 140)));
  check("no key in the output", !A.output.includes("kAPIE2EKR") && !A.output.includes(KEY.slice(11, 30)));
} catch (e) { check("UNEXPECTED", false, String(e?.stack ?? e)); }
finally { A.kill(); await node.close(); process.exit(summary() ? 1 : 0); }
