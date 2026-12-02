// API/E2E probe (autobyteus-661 T-7): NAS-55, the local control socket and the CLI on the BUILT server, started the
// way server-runtime is (--host/--port), so the reachable address comes from what the node really listens on.
// Usage: node nas55-built-server.mjs <server-root (autobyteus-server-ts)>
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const serverRoot = fs.realpathSync(process.argv[2]);
const app = path.join(serverRoot, "dist", "app.js");
const cliPath = path.join(serverRoot, "dist", "node-access-cli.js");
const OWNER = `own_${randomBytes(32).toString("base64url")}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0; const results = [];
const check = (id, ok, detail) => { results.push(id); if (!ok) failures++; console.log(`${ok ? "PASS" : "FAIL"} ${id}${detail === undefined ? "" : ` :: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`}`); };
const freePort = () => new Promise((r) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const lanIp = spawnSync("ipconfig", ["getifaddr", "en0"], { encoding: "utf8" }).stdout.trim();
const tsIp = spawnSync("tailscale", ["ip", "-4"], { encoding: "utf8" }).stdout.trim().split("\n")[0];
const root = fs.realpathSync(fs.mkdtempSync("/tmp/661-api/t7/n-"));
const decode = (code) => JSON.parse(Buffer.from(code.replace(/^abps_/, ""), "base64url").toString("utf8"));

const start = async (name, host) => {
  const port = await freePort(); const dataDir = path.join(root, name);
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(dataDir, ".env"), `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${port}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n`);
  const logs = [];
  const child = spawn(process.execPath, [app, "--host", host, "--port", String(port), "--data-dir", dataDir], { cwd: serverRoot,
    env: { PATH: process.env.PATH, HOME: path.join(root, `${name}-home`), TMPDIR: process.env.TMPDIR, APP_ENV: "test", LOG_LEVEL: "WARN", HTTP_ACCESS_LOG_MODE: "off",
      AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${port}`, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: OWNER }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (c) => logs.push(String(c))); child.stderr.on("data", (c) => logs.push(String(c)));
  // A node listening on one specific address is reached there (not on loopback).
  const base = `http://${["127.0.0.1", "0.0.0.0", "::"].includes(host) ? "127.0.0.1" : host}:${port}`;
  for (let i = 0; i < 240; i++) { if (child.exitCode !== null) throw new Error(`${name} exited: ${logs.join("").slice(-2000)}`); if ((await fetch(`${base}/rest/health`).catch(() => null))?.ok) break; await sleep(500); }
  const owner = { authorization: `Bearer ${OWNER}` };
  const json = async (method, p, body, headers = owner, at = base) => { const r = await fetch(`${at}${p}`, { method, headers: { ...headers, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); let b = null; try { b = await r.json(); } catch {} return { status: r.status, body: b }; };
  const stop = async () => { child.kill("SIGTERM"); for (let i = 0; i < 30 && child.exitCode === null; i++) await sleep(500); if (child.exitCode === null) child.kill("SIGKILL"); };
  return { name, host, port, dataDir, base, json, stop, child, socket: path.join(dataDir, "node-access", "local-control.sock") };
};
const socketAsk = (sock, line) => new Promise((resolve) => { const s = net.createConnection(sock, () => s.write(`${line}\n`)); let d = ""; s.setEncoding("utf8"); s.on("data", (c) => { d += c; }); s.on("end", () => resolve(d.trim())); s.on("error", (e) => resolve(`error ${e.code}`)); setTimeout(() => { s.destroy(); resolve(d.trim() || "timeout"); }, 5000); });
const cli = (args) => spawnSync(process.execPath, [cliPath, ...args], { encoding: "utf8", cwd: serverRoot, env: { PATH: process.env.PATH, HOME: root } });
const exchange = (at, setupCode) => fetch(`${at}/rest/node-access/setup-exchanges`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ setupCode, desktopName: "API/E2E T-7" }) })
  .then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));

console.log(`env: LAN ${lanIp || "(none)"}; this computer's Tailscale ${tsIp || "(none)"}`);
const nodes = [];
try {
  // ---- N-01..N-04: listening on loopback only
  const lo = await start("loopback", "127.0.0.1"); nodes.push(lo);
  check("N-01 --host 127.0.0.1: GET address → {address: null}", JSON.stringify((await lo.json("GET", "/rest/node-access/access-codes/address")).body) === JSON.stringify({ address: null }));
  const r409 = await lo.json("POST", "/rest/node-access/access-codes", {});
  check("N-02 --host 127.0.0.1: POST → 409 NODE_NO_REACHABLE_ADDRESS", r409.status === 409 && JSON.stringify(r409.body).includes("NODE_NO_REACHABLE_ADDRESS"), r409);
  const none = await lo.json("GET", "/rest/node-access/access-codes/address", null, {});
  const nonePost = await lo.json("POST", "/rest/node-access/access-codes", {}, {});
  const bad = await lo.json("GET", "/rest/node-access/access-codes/address", null, { authorization: `Bearer own_${"A".repeat(43)}` });
  check("N-03 no credential → 401 (GET and POST); a credential the node never issued → 401", none.status === 401 && nonePost.status === 401 && bad.status === 401, [none.status, nonePost.status, bad.status]);
  await lo.json("PUT", "/rest/remote-access/settings", { phoneAccessEnabled: true });
  const session = await lo.json("POST", "/rest/remote-access/pairing-sessions", { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net" });
  const ex = await lo.json("POST", "/rest/remote-access/pairing-exchanges", { pairingCode: session.body?.payload?.pairingCode, serverBaseUrl: String(session.body?.mobileUrl).split("?", 1)[0], deviceName: "Phone" }, {});
  const phone = { authorization: `Bearer ${ex.body?.credential}` };
  const pg = await lo.json("GET", "/rest/node-access/access-codes/address", null, phone); const pp = await lo.json("POST", "/rest/node-access/access-codes", {}, phone);
  check("N-04 a phone credential → 403 (GET and POST)", session.status === 201 && ex.status === 201 && pg.status === 403 && pp.status === 403, [session.status, ex.status, pg.status, pp.status]);

  // ---- N-05..N-09: socket and CLI against the loopback node
  check("N-05 socket: setup-code (an older launcher) → {\"error\":\"UNKNOWN_REQUEST\"}", (await socketAsk(lo.socket, "setup-code")) === '{"error":"UNKNOWN_REQUEST"}', await socketAsk(lo.socket, "setup-code"));
  const parts = JSON.parse(await socketAsk(lo.socket, "access-code"));
  check("N-06 socket: access-code → {nodeId, address: null, setupCode, expiresAt}", /^srv_/.test(parts.nodeId) && parts.address === null && typeof parts.setupCode === "string" && parts.setupCode.length > 10 && !Number.isNaN(Date.parse(parts.expiresAt)), { ...parts, setupCode: `${parts.setupCode.slice(0, 4)}…` });
  const c1 = cli(["access-code", "--data-dir", lo.dataDir]);
  check("N-07 CLI on a loopback node without --address: exit 1, 'Pass --address'", c1.status === 1 && /--address/.test(c1.stderr + c1.stdout), { status: c1.status, out: (c1.stderr + c1.stdout).trim() });
  const c2 = cli(["access-code", "--data-dir", lo.dataDir, "--address", `127.0.0.1:${lo.port}`]);
  const code2 = /abps_[A-Za-z0-9_-]+/.exec(c2.stdout)?.[0];
  const d2 = code2 ? decode(code2) : null;
  check("N-08 CLI --address 127.0.0.1:<port>: exit 0, 'Access code: abps_…' carrying nodeId and that address", c2.status === 0 && /^Access code: abps_/m.test(c2.stdout) && d2?.nodeId === parts.nodeId && d2?.address === `127.0.0.1:${lo.port}`, { status: c2.status, out: c2.stdout.replace(/abps_\S+/, "abps_…").trim(), decoded: d2 && { ...d2, setupCode: "…" } });
  const e1 = await exchange(`http://${d2.address}`, d2.setupCode); const e2 = await exchange(`http://${d2.address}`, d2.setupCode);
  check("N-09 the code's setup code exchanges once at its address (201 owner credential), then 401 NODE_SETUP_CODE_INVALID", e1.status === 201 && /^own_/.test(e1.body?.credential ?? "") && e2.status === 401 && JSON.stringify(e2.body).includes("NODE_SETUP_CODE_INVALID"), [e1.status, e2.status, e2.body]);
  const c3 = cli(["access-code", "--data-dir", lo.dataDir, "--address", "not an address"]);
  const c4 = cli(["setup-code", "--data-dir", lo.dataDir]);
  check("N-10 CLI malformed --address → exit 2; setup-code → exit 2 'setup-code is now access-code'", c3.status === 2 && c4.status === 2 && /setup-code is now access-code/.test(c4.stderr + c4.stdout), [c3.status, (c3.stderr + c3.stdout).trim(), c4.status, (c4.stderr + c4.stdout).trim()]);
  await lo.stop();
  const c5 = cli(["access-code", "--data-dir", lo.dataDir, "--address", `127.0.0.1:${lo.port}`]);
  check("N-11 CLI against a stopped node → exit 1", c5.status === 1, { status: c5.status, out: (c5.stderr + c5.stdout).trim() });

  // ---- N-12..N-14: --host 0.0.0.0 on a computer with Tailscale → this computer's Tailscale address first
  const any = await start("wildcard", "0.0.0.0"); nodes.push(any);
  const anyAddr = (await any.json("GET", "/rest/node-access/access-codes/address")).body;
  check("N-12 --host 0.0.0.0, local network NOT allowed: GET address → this computer's Tailscale address and the listen port", tsIp ? anyAddr?.address === `${tsIp}:${any.port}` : anyAddr?.address === null, { anyAddr, tsIp });
  const created = await any.json("POST", "/rest/node-access/access-codes", {});
  const dc = created.body?.accessCode ? decode(created.body.accessCode) : null;
  check("N-13 POST → 201 {accessCode, expiresAt, address}; the code decodes to {nodeId, address, setupCode, expiresAt} with the same address and expiry", created.status === 201 && dc?.address === created.body.address && dc?.expiresAt === created.body.expiresAt && /^srv_/.test(dc?.nodeId ?? "") && Date.parse(dc.expiresAt) - Date.now() > 29 * 60_000 && Date.parse(dc.expiresAt) - Date.now() <= 30 * 60_000 + 5000, { status: created.status, decoded: dc && { ...dc, setupCode: "…" } });
  if (dc) {
    const x = await exchange(`http://${dc.address}`, dc.setupCode);
    check("N-14 the code's address really reaches the node (exchange over the Tailscale address: 201)", x.status === 201, { status: x.status, at: dc.address });
  }
  const cAny = cli(["access-code", "--data-dir", any.dataDir]);
  const dAny = decode(/abps_[A-Za-z0-9_-]+/.exec(cAny.stdout)?.[0] ?? "abps_e30");
  check("N-15 CLI without --address uses the node's own reachable address", cAny.status === 0 && dAny.address === anyAddr?.address, { status: cAny.status, address: dAny.address });

  // ---- N-16..N-20: the local-network branch. The setting is allowed on the wildcard node (through 127.0.0.1): the
  // Tailscale address still comes first. The same data folder restarted on the LAN IP only: the LAN address.
  const network = (await any.json("GET", "/rest/remote-access/network")).body?.network;
  const local = network?.localNetwork ?? null;
  const allow = local ? await any.json("PUT", `/rest/remote-access/network/local-networks/${encodeURIComponent(local.networkId)}`, { allowed: true }) : { status: 0 };
  const both = (await any.json("GET", "/rest/node-access/access-codes/address")).body;
  check("N-16 --host 0.0.0.0, local network allowed: the Tailscale address still comes first", allow.status === 200 && both?.address === `${tsIp}:${any.port}`, { allow: allow.status, both, local: local && { networkId: local.networkId, addresses: local.addresses } });
  await any.stop();
  if (lanIp) {
    const lan = await start("wildcard", lanIp); nodes.push(lan);
    const lanAddr = (await lan.json("GET", "/rest/node-access/access-codes/address")).body;
    check("N-17 the same node on --host <LAN IP> (its local network allowed): address → <LAN IP>:<port> (Tailscale not listened on)", lanAddr?.address === `${lanIp}:${lan.port}`, lanAddr);
    const made = await lan.json("POST", "/rest/node-access/access-codes", {});
    const dl = made.body?.accessCode ? decode(made.body.accessCode) : null;
    const xl = dl ? await exchange(`http://${dl.address}`, dl.setupCode) : { status: 0 };
    check("N-18 POST 201 with the LAN address; the exchange over it works (201)", made.status === 201 && dl?.address === `${lanIp}:${lan.port}` && xl.status === 201, { status: made.status, address: dl?.address, exchange: xl.status });
    await lan.stop();
    const fresh = await start("lanfresh", lanIp); nodes.push(fresh);
    const refused = await fresh.json("GET", "/rest/node-access/access-codes/address");
    check("N-19 (observation, NA-3, not T-7) a fresh node on --host <LAN IP> refuses this computer's own LAN-source requests until its local network is allowed", refused.status === 403 && refused.body?.code === "NODE_NETWORK_REFUSED", refused);
    await fresh.stop();
  } else check("N-17..19 no LAN address on en0", false, "skipped");
} catch (error) {
  check("UNEXPECTED", false, String(error?.stack ?? error));
} finally {
  for (const n of nodes) await n.stop().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
  console.log(`\nSUMMARY ${results.length - failures}/${results.length} pass`);
  process.exit(failures ? 1 : 0);
}
