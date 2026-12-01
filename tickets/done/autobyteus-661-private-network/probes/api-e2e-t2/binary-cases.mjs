// API-T2-02: the BUILT binary (README build command) against a standalone test network in another process.
// Usage: node binary-cases.mjs <net-dir>   (a network started with ABN_E2E_ONLINE=1, sign-in by link)
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import { BIN, Program, absReq, basic, check, connectReq, relayRaw, sleep, startStandinNode, summary, until } from "./lib.mjs";

const netDir = process.argv[2];
const controlUrl = fs.readFileSync(`${netDir}/control-url`, "utf8").trim();
const adminUrl = fs.readFileSync(`${netDir}/admin-url`, "utf8").trim();
const root = fs.mkdtempSync("/tmp/661-api/t2/b-");
const complete = async (loginUrl) => (await (await fetch(`${adminUrl}/complete?url=${encodeURIComponent(loginUrl)}`)).text()) === "true";
const adminNodes = async () => (await fetch(`${adminUrl}/nodes`)).json();

// B-01 smoke
{
  const v = spawnSync(BIN, ["--version"], { encoding: "utf8" });
  check("B-01a --version prints and exits 0", v.status === 0 && v.stdout.trim() === "dev", { status: v.status, out: v.stdout.trim() });
  const none = spawnSync(BIN, [], { encoding: "utf8" });
  check("B-01b no flags: exit 2 with the reason on stderr, stdout empty", none.status === 2 && /--state-dir, --hostname and --caller-socket are needed/.test(none.stderr) && none.stdout === "", { status: none.status, err: none.stderr.trim() });
  const port0 = spawnSync(BIN, ["--state-dir", `${root}/x`, "--hostname", "x", "--caller-socket", `${root}/x.sock`, "--listen-port", "0"], { encoding: "utf8" });
  check("B-01c --listen-port 0: exit 2", port0.status === 2, { status: port0.status });
  const bad = spawnSync(BIN, ["--state-dir", "/dev/null/nope", "--hostname", "x", "--caller-socket", `${root}/x.sock`, "--control-url", controlUrl], { encoding: "utf8", input: "" , timeout: 30_000});
  check("B-01d a state folder that cannot be made: exit 1 (could not start)", bad.status === 1, { status: bad.status, err: bad.stderr.trim().slice(-200) });
}

const nodeA = await startStandinNode(`${root}/a/caller.sock`);
let nodeB = await startStandinNode(`${root}/b/caller.sock`);
const A = new Program("A", { stateDir: `${root}/a/state`, hostname: "abx-e2e-a", callerSocket: `${root}/a/caller.sock`, controlUrl });
const B = new Program("B", { stateDir: `${root}/b/state`, hostname: "abx-e2e-b", callerSocket: `${root}/b/caller.sock`, controlUrl });
const cleanup = () => { A.kill(); B.kill(); };
process.on("exit", cleanup);
try {
  // B-02 ready, not joined, relay from the start, listening sockets
  const readyA = await A.start(); await B.start();
  check("B-02a first stdout line is the ready event with the version", A.stdoutLines[0] === JSON.stringify({ event: "ready", result: { version: "dev" } }) || (readyA.event === "ready" && readyA.result?.version === "dev"), A.stdoutLines[0]);
  const st0 = await A.waitState("notJoined");
  check("B-02b status notJoined, no machine", st0.state === "notJoined" && st0.machine === undefined, st0);
  const m0 = await A.call("machines");
  check("B-02c machines while not joined: []", m0.ok && Array.isArray(m0.result) && m0.result.length === 0, m0);
  const relayA1 = await A.relay();
  check("B-02d relay {port, credential} from the start (credential 32 random bytes encoded)", relayA1.port > 0 && typeof relayA1.credential === "string" && relayA1.credential.length >= 40, { port: relayA1.port, credLen: relayA1.credential.length });
  const lsof = execFileSync("lsof", ["-nP", "-a", "-p", String(A.child.pid), "-iTCP", "-sTCP:LISTEN"], { encoding: "utf8" }).trim();
  const listens = lsof.split("\n").slice(1).map((l) => l.trim().split(/\s+/)[8]);
  check("B-02e the only TCP listener on the computer is the relay on 127.0.0.1", listens.length === 1 && listens[0] === `127.0.0.1:${relayA1.port}`, listens);
  const stateMode = (fs.statSync(`${root}/a/state`).mode & 0o777).toString(8);
  check("B-02f state folder 0700", stateMode === "700", stateMode);

  // B-03 sign-in by link
  const sA = await A.call("signIn");
  check("B-03a signIn gives the network's link", sA.ok && sA.result.loginUrl.startsWith(`${controlUrl}/auth/`), sA);
  check("B-03b the link never goes to stderr (the log)", !A.stderr.includes(sA.result.loginUrl.split("/auth/")[1]), A.stderr.slice(-300));
  check("B-03c the link is in exactly one stdout line (the reply)", A.stdoutLines.filter((l) => l.includes(sA.result.loginUrl)).length === 1);
  const sB = await B.call("signIn");
  check("B-03d the network takes both sign-ins", (await complete(sA.result.loginUrl)) && (await complete(sB.result.loginUrl)));
  const stA = await A.waitState("joined"); const stB = await B.waitState("joined");
  check("B-03e joined: machine {name, ip 100.64/10, stable id, account}", stA.machine?.name === "abx-e2e-a" && /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(stA.machine.ip) && /^TESTCTRL/.test(stA.machine.id) && /@/.test(stA.machine.account ?? ""), stA);
  const already = await A.call("signIn");
  check("B-03f signIn while joined: ALREADY_JOINED", !already.ok && already.error.code === "ALREADY_JOINED", already);
  check("B-03g status events were sent", A.events.some((e) => e.event === "status"), A.events.map((e) => e.event));
  const memMode = (fs.statSync(`${root}/a/state/membership.json`).mode & 0o777).toString(8);
  check("B-03h membership.json 0600", memMode === "600", memMode);

  // B-04 machines
  const mA = await until("B in A's machines", async () => { const r = await A.call("machines"); return r.result.find((m) => m.id === stB.machine.id) && r.result; });
  const bInA = mA.find((m) => m.id === stB.machine.id);
  check("B-04a A's list: B with the id, ip, name and account B's status gives; online; no sharedBy", bInA.ip === stB.machine.ip && bInA.name === "abx-e2e-b" && bInA.account === stB.machine.account && bInA.online === true && !("sharedBy" in bInA && bInA.sharedBy), bInA);
  check("B-04b A's list leaves A out", !mA.some((m) => m.id === stA.machine.id), mA.map((m) => m.name));
  check("B-04c machines events were sent", A.events.some((e) => e.event === "machines"));
  const nodes = await adminNodes();
  check("B-04d the ids are the network's stable node ids", nodes.some((n) => n.StableID === stA.machine.id) && nodes.some((n) => n.StableID === stB.machine.id), nodes.map((n) => n.StableID));
  const mB = (await B.call("machines")).result; const aInB = mB.find((m) => m.id === stA.machine.id);

  // B-05 hand-over through A's relay (CONNECT) to B :8000
  const auth = basic("autobyteus", relayA1.credential);
  const target = `${stB.machine.ip}:8000`;
  const t1 = await until("CONNECT through A's relay reaches B's node", async () => { const r = await relayRaw(relayA1.port, connectReq(target, auth), { inner: `GET /rest/x HTTP/1.1\r\nHost: ${target}\r\nConnection: close\r\n\r\n` }); return r.status === 200 && r.rest.includes("AUTOBYTEUS-CALLER") && r; }, 60_000);
  const want = `AUTOBYTEUS-CALLER {"machine":"${stA.machine.id}","account":"${stA.machine.account}","ip":"${stA.machine.ip}"}\n`;
  const lastB = nodeB.got.at(-1);
  check("B-05a B's node gets exactly one caller line naming A's machine, account and ip", lastB.preamble === want, { got: lastB.preamble, want });
  check("B-05b the caller's machine is the id B's own machines list gives for A, and the account agrees", aInB && aInB.id === stA.machine.id && aInB.account === stA.machine.account, aInB);
  check("B-05c the node gets the request bytes after the line unchanged", lastB.head.startsWith("GET /rest/x HTTP/1.1\r\nHost: "), lastB.head);

  // B-06 absolute form
  const r6 = await relayRaw(relayA1.port, absReq(`http://${target}/rest/remote/info?x=1`, auth, "X-Test: 1\r\n"));
  const head6 = nodeB.got.at(-1).head.toLowerCase();
  check("B-06a absolute-form GET http://<B ip>:8000/… is forwarded and answered", r6.status === 200 && r6.rest.includes("AUTOBYTEUS-CALLER"), r6.statusLine);
  check("B-06b the node gets origin-form with the caller line; no proxy credential, no Proxy-Connection, no X-Forwarded-*", head6.startsWith("get /rest/remote/info?x=1 http/1.1") && !head6.includes("proxy-authorization") && !head6.includes("proxy-connection") && !head6.includes("x-forwarded") && head6.includes("x-test: 1") && nodeB.got.at(-1).preamble === want, nodeB.got.at(-1).head);

  // B-07 relay refusals
  const r407 = await relayRaw(relayA1.port, connectReq(target));
  check("B-07a no credential: 407 with Proxy-Authenticate: Basic realm=\"AutoByteus Network\"", r407.status === 407 && r407.headers.includes('Proxy-Authenticate: Basic realm="AutoByteus Network"'), r407.raw.slice(0, 200));
  const rWrong = await relayRaw(relayA1.port, connectReq(target, basic("autobyteus", "wrong")));
  const rUser = await relayRaw(relayA1.port, connectReq(target, basic("someone", relayA1.credential)));
  const rBearer = await relayRaw(relayA1.port, connectReq(target, `Bearer ${relayA1.credential}`));
  const rAbs407 = await relayRaw(relayA1.port, absReq(`http://${target}/`));
  check("B-07b wrong password, other user, Bearer, absolute form without credential: all 407", [rWrong, rUser, rBearer, rAbs407].every((r) => r.status === 407), [rWrong, rUser, rBearer, rAbs407].map((r) => r.status));
  let sinkHits = 0; const sink = http.createServer((q, s) => { sinkHits++; s.end("sink"); }); await new Promise((r) => sink.listen(0, "127.0.0.1", r));
  const sinkPort = sink.address().port;
  const refusedTargets = [`127.0.0.1:${sinkPort}`, `localhost:${sinkPort}`, "192.168.1.1:80", "10.0.0.1:80", "172.16.0.1:80", "8.8.8.8:443", "example.com:443", "abx-e2e-b:8000", "abx-e2e-b.tail-scale.ts.net:8000", "100.128.0.1:8000", "100.63.255.255:8000", "[::1]:80", "[fd7a:115c:a1e1::1]:80", `[::ffff:127.0.0.1]:${sinkPort}`, "0.0.0.0:80"];
  const connects = []; for (const t of refusedTargets) connects.push([t, (await relayRaw(relayA1.port, connectReq(t, auth))).status]);
  check("B-07c CONNECT with the credential to loopback, LAN, public, names, MagicDNS names, outside 100.64/10, other IPv6: all 403", connects.every(([, s]) => s === 403), connects);
  const abs = []; for (const u of [`http://127.0.0.1:${sinkPort}/`, `http://localhost:${sinkPort}/`, "http://example.com/", "http://abx-e2e-b:8000/", `http://[::ffff:127.0.0.1]:${sinkPort}/`]) abs.push([u, (await relayRaw(relayA1.port, absReq(u, auth))).status]);
  check("B-07d absolute form with the credential to loopback, names: all 403", abs.every(([, s]) => s === 403), abs);
  check("B-07e nothing reached the loopback sink", sinkHits === 0, sinkHits);
  sink.close();
  const v6 = (await adminNodes()).find((n) => n.StableID === stB.machine.id).Addresses.find((x) => x.includes(":")).split("/")[0];
  const r6c = await until("CONNECT to B's private IPv6", async () => { const r = await relayRaw(relayA1.port, connectReq(`[${v6}]:8000`, auth), { inner: `GET /v6 HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n` }); return r.status === 200 && r.rest.includes("AUTOBYTEUS-CALLER") && r; }, 30_000);
  check("B-07f CONNECT to B's fd7a:115c:a1e0::/48 address is handed over too", Boolean(r6c), { v6, line: nodeB.got.at(-1).preamble.trim() });
  const otherPort = await relayRaw(relayA1.port, connectReq(`${stB.machine.ip}:8001`, auth), { ms: 20_000 });
  check("B-07g CONNECT to a port nothing listens on at B: not 200", otherPort.status !== 200, otherPort.statusLine ?? otherPort.why);

  // B-08 the node is gone: the connection is closed, the program keeps running
  await nodeB.close(); fs.rmSync(`${root}/b/caller.sock`, { force: true });
  const before8 = B.stderr.length;
  const gone = await relayRaw(relayA1.port, connectReq(target, auth), { inner: `GET /gone HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n` });
  check("B-08a no node behind B's caller socket: the tunnel is closed with no reply bytes", gone.status === 200 && gone.rest === "" && gone.why === "end", { status: gone.status, rest: gone.rest, why: gone.why });
  await sleep(500);
  check("B-08b B logged it on stderr", B.stderr.length > before8, B.stderr.slice(before8).trim().slice(0, 300));
  nodeB = await startStandinNode(`${root}/b/caller.sock`);
  const back = await relayRaw(relayA1.port, connectReq(target, auth), { inner: `GET /back HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n` });
  check("B-08c the node back: handed over again (no program restart)", back.status === 200 && nodeB.got.at(-1)?.preamble === want && nodeB.got.at(-1)?.head.startsWith("GET /back "), nodeB.got.at(-1));

  // B-09 bad lines
  A.raw("this is not json");
  await sleep(500);
  const badReply = A.stdoutLines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((m) => m && m.error?.code === "BAD_REQUEST");
  check("B-09a a line that is not a request: BAD_REQUEST reply, the program keeps running", badReply.length === 1 && A.exit === null, badReply);
  const unk = await A.call("dance");
  const noKey = await A.call("useAuthKey");
  const emptyKey = await A.call("useAuthKey", { key: "" });
  check("B-09b unknown action UNKNOWN_ACTION; useAuthKey without input or empty: AUTH_KEY_INVALID (or ALREADY_JOINED while joined)", unk.error?.code === "UNKNOWN_ACTION" && ["AUTH_KEY_INVALID", "ALREADY_JOINED"].includes(noKey.error?.code) && ["AUTH_KEY_INVALID", "ALREADY_JOINED"].includes(emptyKey.error?.code), [unk.error, noKey.error, emptyKey.error]);
  const ver = await A.call("version");
  check("B-09c version action", ver.ok && ver.result.version === "dev", ver);
  // concurrency: many statuses at once all answered
  const many = await Promise.all(Array.from({ length: 20 }, () => A.call("status")));
  check("B-09d 20 concurrent requests all answered with their ids", many.every((m) => m.ok && m.result.state === "joined"));

  // B-10 restart by closing stdin: exit 0; rejoins by itself; a new relay credential
  const ex = await A.closeStdin();
  check("B-10a stdin closed: exit 0", ex && ex.code === 0, ex);
  check("B-10b stdout carried only JSON lines in A's whole run", A.nonJson.length === 0, A.nonJson.slice(0, 3));
  await A.start();
  const stA2 = await A.waitState("joined", 60_000);
  check("B-10c a restart rejoins by itself with the same machine id", stA2.machine?.id === stA.machine.id, stA2);
  const relayA2 = await A.relay();
  check("B-10d a new relay credential at every start", relayA2.credential !== relayA1.credential, { old: relayA1.credential.slice(0, 4), new: relayA2.credential.slice(0, 4) });
  const oldCred = await relayRaw(relayA2.port, connectReq(target, auth));
  check("B-10e the old credential is refused by the new relay (407)", oldCred.status === 407, oldCred.status);
  const via2 = await until("through the restarted relay", async () => { const r = await relayRaw(relayA2.port, absReq(`http://${target}/again`, basic("autobyteus", relayA2.credential))); return r.status === 200 && r; }, 60_000);
  check("B-10f the hand-over through the restarted program", nodeB.got.at(-1).preamble === want, nodeB.got.at(-1).preamble);

  // B-11 SIGTERM and SIGINT
  const term = await B.signal("SIGTERM");
  check("B-11a SIGTERM: exit 0", term && term.code === 0, term);
  await B.start(); await B.waitState("joined");
  const intr = await B.signal("SIGINT");
  check("B-11b SIGINT: exit 0", intr && intr.code === 0, intr);
  await B.start(); await B.waitState("joined");

  // B-12 expiry
  await fetch(`${adminUrl}/expire?on=1`, { method: "POST" });
  const exp = await until("A expired", async () => { const s = await A.status(); return s.state === "expired" && s; }, 90_000).catch((e) => ({ error: String(e) }));
  check("B-12a the network expires the machine: expired", exp.state === "expired", exp);
  await fetch(`${adminUrl}/expire?on=0`, { method: "POST" });

  // B-13 leave
  const left = await A.call("leave");
  check("B-13a leave: the status is notJoined", left.ok && left.result.state === "notJoined", left);
  const mLeft = await A.call("machines");
  check("B-13b machines after leave: []", mLeft.ok && mLeft.result.length === 0, mLeft.result?.length);
  const again = await A.call("signIn");
  check("B-13c signIn after leaving gives a new link", again.ok && again.result.loginUrl !== sA.result.loginUrl, again.ok);
  await A.closeStdin(); await A.start();
  const afterLeave = await A.status(); await sleep(3000); const afterLeave2 = await A.status();
  check("B-13d a restart after leave stays notJoined (forgotten)", afterLeave.state === "notJoined" && afterLeave2.state === "notJoined", [afterLeave.state, afterLeave2.state]);

  const finalA = await A.closeStdin(); const finalB = await B.closeStdin();
  check("B-14 both stop with exit 0; stdout only JSON lines in every run", finalA?.code === 0 && finalB?.code === 0 && A.nonJson.length === 0 && B.nonJson.length === 0, { finalA, finalB });
  fs.writeFileSync(`${root}/A.stderr.log`, A.stderr); fs.writeFileSync(`${root}/B.stderr.log`, B.stderr);
  console.log("root", root);
} catch (error) {
  check("UNEXPECTED", false, String(error?.stack ?? error));
} finally {
  cleanup(); await nodeA.close().catch(() => {}); await nodeB.close().catch(() => {});
  process.exit(summary() ? 1 : 0);
}
