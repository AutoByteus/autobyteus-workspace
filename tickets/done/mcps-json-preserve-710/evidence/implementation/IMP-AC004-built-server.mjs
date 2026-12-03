#!/usr/bin/env node
// AC-004 (autobyteus-710): on a BUILT server (dist/app.js), through GraphQL, create, update and delete MCP servers on a
// synthetic mcps.json with an extra top-level key, unknown fields, 4-space indentation, CRLF line endings, a compact entry
// and a `1.0`; after each step, check every byte outside the target entry and the API's server list. Synthetic data only,
// under the data dir given (never ~/.autobyteus). Run under `env -i` from autobyteus-server-ts after its build:
//   node IMP-AC004-built-server.mjs <dataDir>
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";

const dataDir = path.resolve(process.argv[2]);
if (dataDir.includes(".autobyteus")) throw new Error("refusing a data dir under ~/.autobyteus");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
const file = path.join(dataDir, "mcps.json");
const NOTES = '"myNotes": {"owner": "test", "ratio": 1.0}';
const ALPHA = '"alpha": {\r\n            "command": "node",\r\n            "args": ["alpha.js"],\r\n            "x-note": "keep me"\r\n        }';
const BETA = '"beta": {"command": "node", "args": ["beta.js"], "x-note": "beta note"}';
const GAMMA = '"gamma": {\r\n            "url": "http://127.0.0.1:9/mcp",\r\n            "x-weight": 1.0\r\n        }';
const fixture = `{\r\n    ${NOTES},\r\n    "mcpServers": {\r\n        ${ALPHA},\r\n        ${BETA},\r\n        ${GAMMA}\r\n    }\r\n}\r\n`;
JSON.parse(fixture);
fs.writeFileSync(file, fixture);

const credential = `own_${randomBytes(32).toString("base64url")}`;
const child = spawn(process.execPath, ["dist/app.js", "--data-dir", dataDir, "--host", "127.0.0.1", "--port", "0"],
  { cwd: process.cwd(), env: { ...process.env, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential }, stdio: ["ignore", "pipe", "pipe"] });
let logs = "";
child.stdout.on("data", (d) => { logs += d; }); child.stderr.on("data", (d) => { logs += d; });
let origin = null;
for (const started = Date.now(); !origin; ) {
  if (child.exitCode !== null) throw new Error(`the server exited:\n${logs.slice(-3000)}`);
  if (Date.now() - started > 180_000) throw new Error("no start in 3 minutes");
  const listening = logs.includes("Server listening on 127.0.0.1:0") ? [...logs.matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)].at(-1) : null;
  if (listening && await fetch(`${listening[1]}/rest/health`).then((r) => r.ok, () => false)) origin = listening[1];
  else await new Promise((resolve) => setTimeout(resolve, 250));
}
const gql = async (query, variables = {}) => {
  const response = await fetch(`${origin}/graphql`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${credential}` },
    body: JSON.stringify({ query, variables }) });
  return response.json();
};
const list = async () => (await gql("{ mcpServers { __typename ... on StdioMcpServerConfig { serverId command args } ... on StreamableHttpMcpServerConfig { serverId url } } }"));
const configure = (input) => gql("mutation($input: McpServerInput!) { configureMcpServer(input: $input) { savedConfig { __typename } } }", { input });

const report = { fixture };
const step = async (label, run, checks) => {
  const before = fs.readFileSync(file, "utf8");
  const result = await run();
  const after = fs.readFileSync(file, "utf8");
  const parsed = JSON.parse(after);
  report[label] = {
    result,
    checks: Object.fromEntries(Object.entries(checks).map(([name, check]) => [name, check(after, parsed)])),
    crlfKept: !/(^|[^\r])\n/.test(after),
    servers: await list(),
    before, after,
  };
};
try {
  await step("create delta", () => configure({ serverId: "delta", transportType: "STDIO", enabled: true, stdioConfig: { command: "node", args: ["delta.js"] } }), {
    "myNotes kept, byte for byte": (text) => text.includes(NOTES),
    "alpha kept, byte for byte": (text) => text.includes(ALPHA),
    "beta kept, byte for byte (compact)": (text) => text.includes(BETA),
    "gamma kept, byte for byte (1.0)": (text) => text.includes(GAMMA),
    "delta stored": (_t, json) => json.mcpServers?.delta?.command === "node",
  });
  await step("update alpha", () => configure({ serverId: "alpha", transportType: "STDIO", enabled: true, stdioConfig: { command: "node", args: ["alpha.js", "--verbose"] } }), {
    "myNotes kept, byte for byte": (text) => text.includes(NOTES),
    "beta kept, byte for byte (compact)": (text) => text.includes(BETA),
    "gamma kept, byte for byte (1.0)": (text) => text.includes(GAMMA),
    "alpha's unknown field kept": (_t, json) => json.mcpServers?.alpha?.["x-note"] === "keep me",
    "alpha updated": (_t, json) => JSON.stringify(json.mcpServers?.alpha?.args) === JSON.stringify(["alpha.js", "--verbose"]),
  });
  await step("delete beta", () => gql('mutation { deleteMcpServer(serverId: "beta") { success message } }'), {
    "myNotes kept, byte for byte": (text) => text.includes(NOTES),
    "gamma kept, byte for byte (1.0)": (text) => text.includes(GAMMA),
    "beta gone": (_t, json) => !("beta" in (json.mcpServers ?? {})),
  });
} finally {
  const exited = once(child, "exit");
  child.kill("SIGTERM");
  await exited;
}
const summary = Object.fromEntries(Object.entries(report).filter(([k]) => k !== "fixture").map(([k, v]) => [k, { checks: v.checks, crlfKept: v.crlfKept,
  servers: (v.servers.data?.mcpServers ?? v.servers.errors ?? []).map((s) => s.serverId ?? s.message) }]));
console.log(JSON.stringify(summary, null, 2));
console.log("--- full bytes per step (JSON-escaped) ---");
for (const [label, value] of Object.entries(report)) if (label !== "fixture") console.log(label, JSON.stringify({ before: value.before, after: value.after }));
