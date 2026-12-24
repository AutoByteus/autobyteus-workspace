#!/usr/bin/env node
// Replays a recorded ACP fixture as a fake agent over stdio for unit tests.
// Script rows (`tests/fixtures/grok-acp/*.jsonl`): `{"dir":"in"|"out","msg":{...}}`.
//   `out` request/notification: wait until the client sends that method (ids are mapped).
//   `out` response: wait until the client answers the agent request with that id.
//   `in` message: send it; responses carry the client's actual request id. A string "$<id>.<name>" in it is replaced by
//   that param of the client request matched by script id <id> (an id only the client knows).
//   `{"dir":"pause","ms":N}`: wait N ms before the next row (the agent's own pause, e.g. a model call after a wake),
//   so a test can act in between.
// Env: FAKE_ACP_FIXTURE (required), FAKE_ACP_EXIT_AT_END=1 exits after the script ends,
// FAKE_ACP_STOP_BEFORE=<method> exits before replaying that client method,
// FAKE_ACP_RECORD=<file> appends every client message as one JSON line,
// Read the supplied HTTP tool lists on open. Config choices are recorded like other requests.
// FAKE_ACP_BILLING supplies an independent billing reply during catalog discovery.
import fs from "node:fs";
import readline from "node:readline";

const rows = fs.readFileSync(process.env.FAKE_ACP_FIXTURE, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
const recordedConfig = rows.some(({ dir, msg }) => dir === "out" && msg.method === "session/set_config_option");
const idMap = new Map();
const paramsById = new Map();
const withClientParams = (message) => JSON.parse(JSON.stringify(message).replace(/"\$(\d+)\.(\w+)"/g,
  (_, id, name) => JSON.stringify(paramsById.get(Number(id))?.[name] ?? null)));
const received = [];
let waiter = null;

const send = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);

readline.createInterface({ input: process.stdin }).on("line", (line) => {
  if (!line.trim()) return;
  if (process.env.FAKE_ACP_RECORD) fs.appendFileSync(process.env.FAKE_ACP_RECORD, `${line}\n`);
  const request = JSON.parse(line);
  if (!recordedConfig && request.method === "session/set_config_option") {
    return send({ jsonrpc: "2.0", id: request.id, result: { configOptions: [] } });
  }
  if (request.method === "_x.ai/billing" && process.env.FAKE_ACP_BILLING) {
    return send({ jsonrpc: "2.0", id: request.id, result: JSON.parse(process.env.FAKE_ACP_BILLING) });
  }
  received.push(request);
  waiter?.();
});

const take = (predicate) => new Promise((resolve) => {
  const check = () => {
    const index = received.findIndex(predicate);
    if (index < 0) return;
    waiter = null;
    resolve(received.splice(index, 1)[0]);
  };
  waiter = check;
  check();
});

const tick = () => new Promise((resolve) => setImmediate(resolve));
const readTools = async (servers) => {
  for (const server of servers ?? []) {
    if (server.type !== "http") continue;
    // Unit tests may supply an unreachable stub. Only a successful list on the actual host signals readiness.
    await fetch(server.url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      signal: AbortSignal.timeout(10_000),
    }).then((response) => response.text()).catch(() => undefined);
  }
};

const SESSION_OPENING_METHODS = new Set(["session/new", "session/load", "session/resume"]);

for (const { dir, msg, ms } of rows) {
  if (dir === "pause") {
    await new Promise((resolve) => setTimeout(resolve, ms));
    continue;
  }
  if (dir === "out") {
    if ("method" in msg) {
      if (process.env.FAKE_ACP_STOP_BEFORE === msg.method) process.exit(3);
      const actual = await take((candidate) => candidate.method === msg.method);
      if ("id" in msg) {
        idMap.set(msg.id, actual.id);
        paramsById.set(msg.id, actual.params);
      }
      if (SESSION_OPENING_METHODS.has(actual.method)) await readTools(actual.params?.mcpServers);
    } else {
      await take((candidate) => !("method" in candidate) && candidate.id === msg.id);
    }
    continue;
  }
  const outgoing = !("method" in msg) && idMap.has(msg.id) ? { ...msg, id: idMap.get(msg.id) } : msg;
  send(withClientParams(outgoing));
  await tick();
}

if (process.env.FAKE_ACP_EXIT_AT_END === "1") process.exit(0);
process.stdin.on("end", () => process.exit(0));
