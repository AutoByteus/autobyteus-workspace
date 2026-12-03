#!/usr/bin/env node
// API/E2E probe for autobyteus-710 on a BUILT server (dist/app.js), through GraphQL, on a synthetic data dir:
//   P1 the vault move (mcpSecretMoveCandidates + moveMcpSecretsToVault) on a real-shaped file;
//   P2 the Settings import (importMcpServerConfigs): one existing id (update) and one new id (create);
//   P3 eight concurrent creates (the file lock);
//   P4 a no-op update writes nothing;
//   P5 a duplicate-keyed file: an update is refused with its reason and the file is unchanged;
//   P6 observation: the file's mode bits (0600 set before) after a write.
// Every check compares bytes outside the target entry. No value from the synthetic file is printed except fixed test
// strings; the launch credential is generated here and never printed.
// Usage (from autobyteus-server-ts, under env -i): node probe710.mjs <dataDir>
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";

const dataDir = path.resolve(process.argv[2]);
if (dataDir.includes(".autobyteus") || !dataDir.startsWith("/private/tmp/api710/")) throw new Error("refusing a data dir outside /private/tmp/api710");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
const file = path.join(dataDir, "mcps.json");

const NOTES = '"myNotes": {"owner": "probe", "ratio": 1.0}';
const ALPHA = '"alpha": {\r\n            "command": "node",\r\n            "args": ["alpha.js"],\r\n            "env": {"API_TOKEN": "plain-probe-value", "MODE": "x"},\r\n            "enabled": false,\r\n            "x-note": "keep me"\r\n        }';
const BETA = '"beta": {"command": "node", "args": ["beta.js"], "enabled": false, "x-note": "beta note"}';
const GAMMA = '"gamma": {\r\n            "url": "http://127.0.0.1:9/mcp",\r\n            "transport_type": "streamable_http",\r\n            "enabled": false,\r\n            "x-weight": 1.0\r\n        }';
const fixture = `{\r\n    ${NOTES},\r\n    "mcpServers": {\r\n        ${ALPHA},\r\n        ${BETA},\r\n        ${GAMMA}\r\n    },\r\n    "zTrailer": [1.50, "\\u00e9"]\r\n}\r\n`;
JSON.parse(fixture);
fs.writeFileSync(file, fixture);
fs.chmodSync(file, 0o600);

const credential = `own_${randomBytes(32).toString("base64url")}`;
const child = spawn(process.execPath, ["dist/app.js", "--data-dir", dataDir, "--host", "127.0.0.1", "--port", "0"],
  { cwd: process.cwd(), env: { ...process.env, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential }, stdio: ["ignore", "pipe", "pipe"] });
let logs = "";
child.stdout.on("data", (d) => { logs += d; }); child.stderr.on("data", (d) => { logs += d; });
let origin = null;
for (const started = Date.now(); !origin; ) {
  if (child.exitCode !== null) throw new Error(`the server exited:\n${logs.slice(-3000)}`);
  if (Date.now() - started > 180_000) throw new Error("no start in 3 minutes");
  const listening = [...logs.matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)].at(-1);
  if (listening && await fetch(`${listening[1]}/rest/health`).then((r) => r.ok, () => false)) origin = listening[1];
  else await new Promise((resolve) => setTimeout(resolve, 250));
}
const gql = async (query, variables = {}) => {
  const response = await fetch(`${origin}/graphql`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${credential}` },
    body: JSON.stringify({ query, variables }) });
  return response.json();
};
const listIds = async () => ((await gql("{ mcpServers { ... on StdioMcpServerConfig { serverId } ... on StreamableHttpMcpServerConfig { serverId } } }")).data?.mcpServers ?? []).map((s) => s.serverId).sort();
const configure = (input) => gql("mutation($input: McpServerInput!) { configureMcpServer(input: $input) { savedConfig { __typename } } }", { input });
const read = () => fs.readFileSync(file, "utf8");
const crlfOnly = (text) => !/(^|[^\r])\n/.test(text);
const out = {};
const errorsOf = (r) => (r.errors ?? []).map((e) => e.message);

try {
  // P6 observation first: no write yet, mode as set.
  out.modeBeforeAnyWrite = (fs.statSync(file).mode & 0o777).toString(8);

  // P1 the vault move.
  const before1 = read();
  const candidates = (await gql("{ mcpSecretMoveCandidates { serverId field matchedBy } }")).data?.mcpSecretMoveCandidates ?? [];
  const selection = candidates.filter((c) => c.serverId === "alpha" && c.field === "env:API_TOKEN").map(({ serverId, field }) => ({ serverId, field }));
  const moved = await gql("mutation($s: [McpServerFieldInput!]!) { moveMcpSecretsToVault(selection: $s) { backupPath moved { serverId field } skipped { serverId field } serversFailingAfterMove { serverId reason } } }", { s: selection });
  const after1 = read();
  const json1 = JSON.parse(after1);
  const backupPath = moved.data?.moveMcpSecretsToVault?.backupPath;
  out.P1_vaultMove = {
    candidates: candidates.map((c) => `${c.serverId}/${c.field}/${c.matchedBy}`),
    moved: moved.data?.moveMcpSecretsToVault?.moved, skipped: moved.data?.moveMcpSecretsToVault?.skipped, errors: errorsOf(moved),
    checks: {
      "myNotes byte for byte": after1.includes(NOTES), "beta byte for byte": after1.includes(BETA), "gamma byte for byte": after1.includes(GAMMA),
      "zTrailer byte for byte": after1.includes('"zTrailer": [1.50, "\\u00e9"]'), "CRLF only": crlfOnly(after1),
      "alpha x-note kept": json1.mcpServers.alpha["x-note"] === "keep me", "alpha enabled false kept": json1.mcpServers.alpha.enabled === false,
      "alpha MODE kept": json1.mcpServers.alpha.env.MODE === "x",
      "alpha API_TOKEN no longer plain": typeof json1.mcpServers.alpha.env.API_TOKEN !== "string" || json1.mcpServers.alpha.env.API_TOKEN !== "plain-probe-value",
      "plain value gone from the file": !after1.includes("plain-probe-value"),
      "backup exists": Boolean(backupPath && fs.existsSync(backupPath)),
      "backup equals the file before the move": Boolean(backupPath && fs.existsSync(backupPath) && fs.readFileSync(backupPath, "utf8") === before1),
      "text outside alpha's entry identical": (() => { const s = before1.indexOf(ALPHA); const e = s + ALPHA.length; const head = before1.slice(0, s); const tail = before1.slice(e); return after1.startsWith(head) && after1.endsWith(tail); })(),
    },
    alphaApiTokenShape: typeof json1.mcpServers.alpha.env.API_TOKEN === "object" ? Object.keys(json1.mcpServers.alpha.env.API_TOKEN).sort() : typeof json1.mcpServers.alpha.env.API_TOKEN,
    modeAfterWrite: (fs.statSync(file).mode & 0o777).toString(8),
  };

  // P2 the Settings import: beta (existing, update) and epsilon (new).
  const before2 = read();
  const imported = await gql("mutation($j: String!) { importMcpServerConfigs(jsonString: $j) { success message importedCount failedCount failures { serverId reason } } }",
    { j: JSON.stringify({ mcpServers: { beta: { command: "node", args: ["beta.js", "--imported"], enabled: false }, epsilon: { command: "node", args: ["eps.js"], enabled: false } } }) });
  const after2 = read();
  const json2 = JSON.parse(after2);
  const gammaNow = before2.slice(before2.indexOf('"gamma"'), before2.indexOf("\r\n    },", before2.indexOf('"gamma"')));
  out.P2_import = {
    result: imported.data?.importMcpServerConfigs, errors: errorsOf(imported),
    checks: {
      "myNotes byte for byte": after2.includes(NOTES), "gamma byte for byte": after2.includes(gammaNow), "zTrailer byte for byte": after2.includes('"zTrailer": [1.50, "\\u00e9"]'),
      "CRLF only": crlfOnly(after2), "beta updated": JSON.stringify(json2.mcpServers.beta.args) === JSON.stringify(["beta.js", "--imported"]),
      "beta x-note kept": json2.mcpServers.beta["x-note"] === "beta note", "beta still one line": /"beta": \{[^\r\n]*\}/.test(after2),
      "epsilon created": json2.mcpServers.epsilon?.command === "node",
      "alpha's entry byte for byte from P1": (() => { const s = before2.indexOf('"alpha"'); const e = before2.indexOf('"beta"'); return after2.includes(before2.slice(s, e)); })(),
    },
    servers: await listIds(),
  };

  // P3 eight concurrent creates.
  const before3 = read();
  const ids = Array.from({ length: 8 }, (_, i) => `conc${i}`);
  const results = await Promise.all(ids.map((id) => configure({ serverId: id, transportType: "STDIO", enabled: false, stdioConfig: { command: "node", args: [`${id}.js`] } })));
  const after3 = read();
  const json3 = JSON.parse(after3);
  out.P3_concurrent = {
    errors: results.flatMap(errorsOf),
    checks: {
      "all eight in the file": ids.every((id) => json3.mcpServers[id]?.command === "node"),
      "all eight in the API": (await listIds()).filter((id) => id.startsWith("conc")).length === 8,
      "myNotes byte for byte": after3.includes(NOTES), "zTrailer byte for byte": after3.includes('"zTrailer": [1.50, "\\u00e9"]'), "CRLF only": crlfOnly(after3),
      "every byte before the new entries kept": after3.startsWith(before3.slice(0, before3.lastIndexOf("\r\n    },"))),
    },
  };

  // P4 a no-op update: gamma as it is.
  const before4 = read();
  const mtime4 = fs.statSync(file).mtimeMs;
  await new Promise((r) => setTimeout(r, 50));
  const noop = await configure({ serverId: "gamma", transportType: "STREAMABLE_HTTP", enabled: false, streamableHttpConfig: { url: "http://127.0.0.1:9/mcp" } });
  out.P4_noop = { errors: errorsOf(noop), checks: { "bytes unchanged": read() === before4, "mtime unchanged": fs.statSync(file).mtimeMs === mtime4 } };

  // P5 a duplicate-keyed file, written under the running server; the server's own cache is not the file, so the update reads the file.
  const dup = read().replace('"gamma":', '"beta": {"command": "dup"},\r\n        "gamma":');
  fs.writeFileSync(file, dup);
  const refused = await configure({ serverId: "beta", transportType: "STDIO", enabled: false, stdioConfig: { command: "node", args: ["beta.js", "--again"] } });
  out.P5_duplicate = { errors: errorsOf(refused), data: refused.data?.configureMcpServer ?? null, checks: { "file unchanged": read() === dup } };
} finally {
  const exited = once(child, "exit");
  child.kill("SIGTERM");
  await exited;
}
console.log(JSON.stringify(out, null, 2));
