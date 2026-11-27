// API-T2-03: auth keys on the BUILT binary (network that requires a key). Usage: node authkey-cases.mjs <net-dir> <key>
import fs from "node:fs";
import { Program, check, sleep, startStandinNode, summary } from "./lib.mjs";

const [netDir, KEY] = process.argv.slice(2);
const controlUrl = fs.readFileSync(`${netDir}/control-url`, "utf8").trim();
const adminUrl = fs.readFileSync(`${netDir}/admin-url`, "utf8").trim();
const root = fs.mkdtempSync("/tmp/661-api/t2/k-");
const node = await startStandinNode(`${root}/caller.sock`);
const WRONG = "tskey-auth-kWRONGE2E-2222222222222222222222222222";
const C = new Program("C", { stateDir: `${root}/state`, hostname: "abx-e2e-key", callerSocket: `${root}/caller.sock`, controlUrl,
  env: { TS_AUTHKEY: KEY, TS_AUTH_KEY: KEY }, extra: ["--verbose"] });
try {
  await C.start();
  await sleep(10_000);
  const st = await C.status();
  const registered = await (await fetch(`${adminUrl}/nodes`)).json();
  check("K-01 TS_AUTHKEY / TS_AUTH_KEY in the environment are ignored: still notJoined after 10 s; the network registered nobody", st.state === "notJoined" && (registered ?? []).length === 0, { state: st.state, registered });
  const notKey = await C.call("useAuthKey", { key: "not a key" });
  check("K-02 not a key: AUTH_KEY_INVALID", !notKey.ok && notKey.error.code === "AUTH_KEY_INVALID", notKey.error);
  const t0 = Date.now();
  const wrongP = C.call("useAuthKey", { key: WRONG });
  const s0 = Date.now(); const during = await C.status(); const statusMs = Date.now() - s0;
  const wrong = await wrongP; const wrongMs = Date.now() - t0;
  check("K-03a a key the network refuses: AUTH_KEY_REFUSED, answered within 15 s", !wrong.ok && wrong.error.code === "AUTH_KEY_REFUSED" && wrongMs < 15_000, { error: wrong.error, wrongMs });
  check("K-03b a status asked while the key is tried is answered at once (requests at the same time)", statusMs < 2_000, { statusMs, state: during.state });
  const good = await C.call("useAuthKey", { key: KEY });
  check("K-04a the key: ok, the reply is the status (joined or waitingApproval)", good.ok && ["joined", "waitingApproval"].includes(good.result.state), good);
  const joined = await C.waitState("joined");
  check("K-04b joined with the machine", Boolean(joined.machine?.id), joined.machine);
  const again = await C.call("useAuthKey", { key: KEY });
  check("K-05 useAuthKey while joined: ALREADY_JOINED", !again.ok && again.error.code === "ALREADY_JOINED", again.error);
  await C.closeStdin();
  const secretParts = [KEY, KEY.slice(11, 30), WRONG, WRONG.slice(11, 30)];
  const leaks = secretParts.filter((p) => C.output.includes(p));
  check("K-06 no key (valid or refused) anywhere in stdout or the --verbose stderr log", leaks.length === 0 && C.stderr.length > 1000, { leaks, stderrBytes: C.stderr.length });
  fs.writeFileSync(`${root}/C.stderr.log`, C.stderr); fs.writeFileSync(`${root}/C.stdout.log`, C.stdoutLines.join("\n"));
  console.log("root", root);
} catch (error) { check("UNEXPECTED", false, String(error?.stack ?? error)); }
finally { C.kill(); await node.close(); process.exit(summary() ? 1 : 0); }
