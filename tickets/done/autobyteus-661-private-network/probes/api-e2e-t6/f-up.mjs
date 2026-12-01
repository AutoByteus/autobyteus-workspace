// T-6 round 4: node F, a built server with the pn-real stand-in (the real program, guarded), joined on the test network
// AFTER /sameuser?on=0, so its account is its own: someone else's node, a real teammate. Writes f.json (mode 600).
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
const D = "/tmp/661-api/t6d"; const s = JSON.parse(fs.readFileSync(`${D}/s/stack.json`, "utf8"));
const serverRoot = fs.realpathSync(`${D}/clone/autobyteus-server-ts`);
const OWNER = `own_${randomBytes(32).toString("base64url")}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = await new Promise((r) => { const x = net.createServer(); x.listen(0, "127.0.0.1", () => { const p = x.address().port; x.close(() => r(p)); }); });
const root = fs.realpathSync(fs.mkdtempSync(`${D}/f-`)); const dataDir = `${root}/data`; fs.mkdirSync(dataDir);
fs.writeFileSync(`${dataDir}/.env`, `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${port}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n`);
const child = spawn(process.execPath, [`${serverRoot}/dist/app.js`, "--host", "127.0.0.1", "--port", String(port), "--data-dir", dataDir], { cwd: serverRoot,
  env: { PATH: process.env.PATH, HOME: `${root}/home`, TMPDIR: process.env.TMPDIR, APP_ENV: "test", LOG_LEVEL: "WARN", HTTP_ACCESS_LOG_MODE: "off", AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${port}`,
    AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: OWNER, AUTOBYTEUS_EXTENSIONS_CATALOG_URL: s.catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: s.catalog.publicKeyPem,
    PN_PROGRAM_BIN: s.bin, PN_CONTROL_URL: s.controlUrl, PN_STATE_DIR: `${root}/net`, PN_HOSTNAME: "abx-node-f" }, stdio: ["ignore", "ignore", "ignore"] });
const base = `http://127.0.0.1:${port}`; const h = { authorization: `Bearer ${OWNER}`, "content-type": "application/json" };
for (let i = 0; i < 240; i++) { if ((await fetch(`${base}/rest/health`).catch(() => null))?.ok) break; await sleep(500); }
const gql = async (q) => (await (await fetch(`${base}/graphql`, { method: "POST", headers: h, body: JSON.stringify({ query: q }) })).json());
await gql(`mutation{ installExtension(id: "pn-real"){ id } }`);
for (let i = 0; i < 60 && !fs.existsSync(`${root}/net.login-url`); i++) await sleep(1000);
const link = fs.readFileSync(`${root}/net.login-url`, "utf8"); if (!link.startsWith(`${s.controlUrl}/auth/`)) throw new Error("guard: not testcontrol's link");
await fetch(`${s.adminUrl}/complete?url=${encodeURIComponent(link)}`);
let st = null; for (let i = 0; i < 60; i++) { st = (await gql(`{ privateNetwork { state machine { id ip account } } }`)).data?.privateNetwork; if (st?.state === "joined") break; await sleep(1000); }
await gql(`mutation{ setNodeVisibility(privateNetwork: true){ privateNetwork } }`);
const nodeId = (await (await fetch(`${base}/rest/remote-access/status`, { headers: h })).json()).nodeId;
fs.writeFileSync(`${D}/f.json`, JSON.stringify({ owner: OWNER, base, port, nodeId, machine: st.machine }, null, 1), { mode: 0o600 });
console.log(`F READY ${base} private ${st.machine.ip} account ${st.machine.account}`);
while (!fs.existsSync(`${D}/f-stop`)) await sleep(1000);
child.kill("SIGTERM"); await sleep(3000); fs.rmSync(root, { recursive: true, force: true });
