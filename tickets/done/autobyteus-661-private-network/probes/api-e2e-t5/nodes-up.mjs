// T-5: node B (built server of the clone with the REAL Private Network extension from the test catalog, program via the
// guarded developer folder, joined on testcontrol through its own signIn action) and node C (plain built server on
// loopback). Writes nodes.json (mode 600: owner credential); runs until nodes/stop exists.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
const D = "/tmp/661-api/t5"; const serverRoot = fs.realpathSync(`${D}/clone/autobyteus-server-ts`);
const catalog = JSON.parse(fs.readFileSync(`${D}/catalog-info.json`, "utf8"));
const controlUrl = fs.readFileSync(`${D}/tn/control-url`, "utf8").trim(); const admin = fs.readFileSync(`${D}/tn/admin-url`, "utf8").trim();
const OWNER = `own_${randomBytes(32).toString("base64url")}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((r) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const root = fs.realpathSync(fs.mkdtempSync(`${D}/n-`)); fs.mkdirSync(`${D}/nodes`, { recursive: true }); fs.rmSync(`${D}/nodes/stop`, { force: true });
const children = [];
const start = async (name, extraEnv) => {
  const port = await freePort(); const dataDir = `${root}/${name}`; fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(`${dataDir}/.env`, `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${port}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n`);
  const child = spawn(process.execPath, [`${serverRoot}/dist/app.js`, "--host", "127.0.0.1", "--port", String(port), "--data-dir", dataDir], { cwd: serverRoot,
    env: { PATH: process.env.PATH, HOME: `${root}/${name}-home`, TMPDIR: process.env.TMPDIR, APP_ENV: "test", LOG_LEVEL: "WARN", HTTP_ACCESS_LOG_MODE: "off", AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${port}`, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: OWNER, ...extraEnv }, stdio: ["ignore", "pipe", "pipe"] });
  children.push(child); const logs = []; child.stdout.on("data", (c) => logs.push(String(c))); child.stderr.on("data", (c) => logs.push(String(c)));
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 240; i++) { if (child.exitCode !== null) throw new Error(`${name} exited: ${logs.join("").slice(-1500)}`); if ((await fetch(`${base}/rest/health`).catch(() => null))?.ok) break; await sleep(500); }
  const h = { authorization: `Bearer ${OWNER}`, "content-type": "application/json" };
  const gql = async (query, variables) => (await (await fetch(`${base}/graphql`, { method: "POST", headers: h, body: JSON.stringify({ query, variables }) })).json());
  const action = async (a) => (await (await fetch(`${base}/rest/extensions/private-network/actions/${a}`, { method: "POST", headers: h, body: "null" })).json());
  const nodeId = (await (await fetch(`${base}/rest/remote-access/status`, { headers: h })).json()).nodeId;
  return { name, port, base, dataDir, gql, action, nodeId };
};
const B = await start("b", { AUTOBYTEUS_EXTENSIONS_CATALOG_URL: catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalog.publicKeyPem, AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL: `${D}/progdir` });
const C = await start("c", {});
await B.gql(`mutation{ installExtension(id: "private-network"){ id } }`);
for (let i = 0; i < 60; i++) { const e = (await B.gql(`query{ extensions{ extensions{ id state enabled ready message } } }`)).data.extensions.extensions.find((x) => x.id === "private-network"); if (e?.state === "installed" && e.enabled) break; await sleep(1000); }
let link = null; for (let i = 0; i < 10 && !link; i++) { const r = await B.action("signIn"); link = r.output?.loginUrl ?? null; if (!link) await sleep(2000); }
if (!link?.startsWith(`${controlUrl}/auth/`)) throw new Error(`guard: B's sign-in link is not testcontrol's (${link ? "other host" : "none"})`);
await fetch(`${admin}/complete?url=${encodeURIComponent(link)}`);
let st = null; for (let i = 0; i < 60; i++) { st = (await B.action("status")).output; if (st?.state === "joined") break; await sleep(1000); }
await B.gql(`mutation{ setNodeVisibility(privateNetwork: true){ privateNetwork } }`);
fs.writeFileSync(`${D}/nodes/nodes.json`, JSON.stringify({ owner: OWNER, b: { port: B.port, base: B.base, dataDir: B.dataDir, nodeId: B.nodeId, machine: st.machine }, c: { port: C.port, base: C.base, dataDir: C.dataDir, nodeId: C.nodeId } }, null, 1), { mode: 0o600 });
console.log(`NODES READY b ${B.base} private ${st.machine.ip} · c ${C.base}`);
while (!fs.existsSync(`${D}/nodes/stop`)) await sleep(1000);
for (const c of children) c.kill("SIGTERM"); await sleep(3000); fs.rmSync(root, { recursive: true, force: true });
