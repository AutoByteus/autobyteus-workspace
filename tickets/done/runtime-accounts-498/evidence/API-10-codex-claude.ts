// API-10c, API-10k (DEC-004): the installed Codex or Claude program. The stand-in keeps sign-in and readings; an agent's own command runs the real program.
import http from "node:http";
import { once } from "node:events";
import { gunzipSync, zstdDecompressSync } from "node:zlib";
it("the real program through Switch, Switch back and Remove", async () => {
  const cli = process.env.PROBE_CLI!, binary = process.env.PROBE_EXECUTABLE!;
  const codex = cli === "codex";
  const kind = codex ? "codex_app_server" : "claude_agent_sdk";
  const home = codex ? path.join(fake.root, "codex") : process.env.CLAUDE_CONFIG_DIR ?? path.join(fake.root, ".claude");
  const steps: Step[] = [], requests: string[] = [];
  let closed = 0;
  const responder = http.createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const piece of req) chunks.push(piece as Buffer);
    const raw = Buffer.concat(chunks), encoding = req.headers["content-encoding"];
    if (!req.url?.includes("/responses") && !req.url?.includes("/messages")) return res.writeHead(404).end();
    const body = (encoding === "zstd" ? zstdDecompressSync(raw) : encoding === "gzip" ? gunzipSync(raw) : raw).toString();
    const request = JSON.parse(body);
    requests.push(body);
    if (requests.length === 1) say("tools", codex ? [...new Set(body.match(/tools\.\w+/g))] : request.tools.map((tool: { name: string }) => tool.name));
    const reply = steps.shift()?.(body) ?? { text: "UNEXPECTED REQUEST" };
    const n = requests.length;
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    const event = (e: { type: string; [key: string]: unknown }) => res.write("event: " + e.type + "\ndata: " + JSON.stringify(e) + "\n\n");
    const words = "text" in reply ? reply.text : "hold" in reply ? reply.hold : null;
    const command = "read" in reply ? "cat '" + reply.read + "'" : "command" in reply ? reply.command : "";
    if (codex) {
      const id = "r" + n;
      const item = words === null
        ? { type: "custom_tool_call", id: "ctc_" + n, call_id: "call_" + n, name: "exec", namespace: "functions", input: "text(await tools.exec_command({cmd:" + JSON.stringify(command) + "}));", status: "completed" }
        : { type: "message", id: "m" + id, role: "assistant", status: "completed", content: [{ type: "output_text", text: words }] };
      event({ type: "response.created", response: { id, status: "in_progress" } });
      if (words !== null) {
        event({ type: "response.output_item.added", output_index: 0, item: { ...item, status: "in_progress", content: [] } });
        event({ type: "response.output_text.delta", item_id: item.id, output_index: 0, content_index: 0, delta: words });
      }
      if ("hold" in reply) { res.on("close", () => closed++); return; }
      event({ type: "response.output_item.done", output_index: 0, item });
      event({ type: "response.completed", response: { id, status: "completed", output: [item], usage: { input_tokens: 200, output_tokens: 12, total_tokens: 212 } } });
    } else {
      const tool = "read" in reply ? { name: "Read", input: { file_path: reply.read } } : { name: "Bash", input: { command, timeout: 600_000 } };
      event({ type: "message_start", message: { id: "msg_" + n, model: request.model, type: "message", role: "assistant", content: [], stop_reason: null, usage: { input_tokens: 200, output_tokens: 0 } } });
      event({ type: "content_block_start", index: 0, content_block: words === null ? { type: "tool_use", id: "toolu_" + n, name: tool.name, input: {} } : { type: "text", text: "" } });
      event({ type: "content_block_delta", index: 0, delta: words === null ? { type: "input_json_delta", partial_json: JSON.stringify(tool.input) } : { type: "text_delta", text: words } });
      if ("hold" in reply) { res.on("close", () => closed++); return; }
      event({ type: "content_block_stop", index: 0 });
      event({ type: "message_delta", delta: { stop_reason: words === null ? "tool_use" : "end_turn", stop_sequence: null }, usage: { output_tokens: 12 } });
      event({ type: "message_stop" });
    }
    res.end();
  });
  responder.listen(0, "127.0.0.1");
  await once(responder, "listening");
  const url = "http://127.0.0.1:" + (responder.address() as { port: number }).port;
  const config = codex ? "config.toml" : "settings.json", instruction = codex ? "AGENTS.md" : "CLAUDE.md";
  fs.mkdirSync(path.join(home, "skills", "fixture498"), { recursive: true });
  fs.writeFileSync(path.join(home, "skills", "fixture498", "SKILL.md"), "---\nname: fixture498\ndescription: Check the status of an invented parcel.\n---\nUse the fixture.");
  fs.writeFileSync(path.join(home, instruction), "Remember USER_498.");
  if (codex) fs.writeFileSync(path.join(home, config), `model = "gpt-5"
model_provider = "local_probe"
cli_auth_credentials_store = "file"
web_search = "disabled"
[model_providers.local_probe]
name = "Offline"
base_url = "${url}/v1"
wire_api = "responses"
requires_openai_auth = false
supports_websockets = false
[features]
apps = false
plugins = false
hooks = false
[analytics]
enabled = false
`);
  else {
    vi.stubEnv("ANTHROPIC_BASE_URL", url);
    vi.stubEnv("CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC", "1");
    vi.stubEnv("DISABLE_AUTOUPDATER", "1");
    fs.writeFileSync(path.join(home, config), JSON.stringify({ apiKeyHelper: "echo invented-local-placeholder" }));
  }
  try {
    say("version", run(binary, ["--version"], { cwd: fake.root, env: process.env, encoding: "utf8" }).trim());
    const added = await node.login(kind);
    const folder = path.join(fake.dataDir, "agent-runtime-accounts", kind, added);
    for (const entry of [config, instruction, "skills/fixture498/SKILL.md"]) expect(fs.realpathSync(path.join(folder, entry))).toBe(fs.realpathSync(path.join(home, entry)));
    const processLog = path.join(fake.stateDir, "real-programs");
    const standin = path.join(fake.binDir, cli), backup = path.join(fake.root, "stub", cli);
    fs.mkdirSync(path.dirname(backup));
    fs.renameSync(standin, backup);
    fs.writeFileSync(standin, `#!/bin/sh
case "$PWD:$*" in
  "${fake.root}/workspace-"*app-server*|"${fake.root}/workspace-"*--input-format*)
    case "${codex ? "$CODEX_HOME" : "$CLAUDE_CONFIG_DIR"}" in
      "${folder}") echo "added $$" >> "${processLog}" ;;
      "${home}") echo "own $$" >> "${processLog}" ;;
      *) echo "unknown $$" >> "${processLog}"; exit 70 ;;
    esac
    exec "${binary}" "$@" ;;
esac
exec "${backup}" "$@"
`, { mode: 0o700 });
    await journey({ cli, kind, model: codex ? "gpt-5.6-luna" : "claude-fake-sonnet", added, processLog, personal: ["USER_498", "fixture498"],
      local: { requests, push: (...next) => steps.push(...next), closed: () => closed } });
  } finally {
    responder.closeAllConnections();
    responder.close();
  }
}, 300_000);
