#!/usr/bin/env node
// A token-free `grok` for checking the live smoke suite's model choice (GROK_BUILD_COMMAND=<this file>).
// `--version` and `agent --help` pass the server's CLI check. `agent ... stdio` speaks ACP: `initialize` offers
// grok-4.5 and grok-4.6 (not the pinned grok-4.7), sessions open and read their MCP tool lists, and every prompt
// is refused. It never calls a provider, so a run spends nothing and needs no key.
import readline from "node:readline";

const args = process.argv.slice(2);
if (args[0] === "--version") {
  process.stdout.write("grok 1.0.48 (fake) [stable]\n");
  process.exit(0);
}
if (args[0] === "agent" && args.includes("--help")) {
  process.stdout.write("Commands:\n  stdio  Run the agent over stdio\nOptions:\n  --no-leader\n");
  process.exit(0);
}
if (!(args[0] === "agent" && args.at(-1) === "stdio")) process.exit(2);

const efforts = ["high", "low"].map((value) => ({ id: value, value, label: value, default: value === "high" }));
const model = (modelId) => ({ modelId, name: modelId, description: "fake",
  _meta: { totalContextTokens: 100000, supportsReasoningEffort: true, reasoningEfforts: efforts } });
const INITIALIZE = {
  protocolVersion: 1,
  agentCapabilities: { loadSession: true, mcpCapabilities: { http: true, sse: true },
    promptCapabilities: { image: false, audio: false, embeddedContext: true }, sessionCapabilities: { close: {} } },
  authMethods: [],
  _meta: { agentVersion: "1.0.48", modelState: { currentModelId: "grok-4.5", availableModels: [model("grok-4.5"), model("grok-4.6")] } },
};

const send = (message) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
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

readline.createInterface({ input: process.stdin }).on("line", (line) => {
  if (!line.trim()) return;
  const { id, method, params } = JSON.parse(line);
  if (id === undefined || !method) return; // notifications and answers need nothing
  if (method === "initialize") return send({ id, result: INITIALIZE });
  if (method === "session/new" || method === "session/load" || method === "session/resume") {
    const sessionId = params?.sessionId ?? "fake-grok-session";
    send({ id, result: { sessionId, models: INITIALIZE._meta.modelState } });
    return readTools(params?.mcpServers);
  }
  if (method === "session/set_config_option") return send({ id, result: { configOptions: [] } });
  if (method === "session/close") return send({ id, result: {} });
  if (method === "session/prompt") {
    return send({ id, error: { code: -32603, message: "fake Grok refuses prompts (token-free model-choice check)" } });
  }
  send({ id, error: { code: -32601, message: `fake Grok does not support ${method}` } });
});
process.stdin.on("end", () => process.exit(0));
