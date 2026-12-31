/**
 * The tools set on a Team reach the model of every member on every runtime (autobyteus-965, AC-002, AC-003, AC-004):
 * one Team with a member on each of Claude, Codex, Grok Build, the DeepSeek harness, the native AutoByteus runtime and
 * Antigravity. Every program is the real installed one on the real Studio server; only its model is scripted
 * (`tests/e2e/helpers/scripted-team-model.ts`, one local server for the four wire protocols), so each request shows
 * what that program really tells its model, and the scripted call of the Team's MCP tool (`cmr_echo`, a real stdio
 * server) runs through the program's own tool round trip. Which AutoByteus tools a member has is read the way its
 * program offers them: Claude and DeepSeek list them in the request; `agy` names them in its instructions; Codex
 * (`tool_search`), Grok (`GetMcpTools`) and the native runtime (`search_tools`) are asked through their own discovery
 * tool. No account, no key, no paid inference: homes are
 * disposable. The one stand-in: `agy` has no account here, so its account commands (`models`, `login --status`,
 * `/usage`) are answered by the scripted CLI (`tests/fixtures/agy-failure-cli.mjs`); every turn runs the real `agy`.
 *
 *   RTT-01  a new run: each member's model request offers the Team's tools (the MCP tool included) and its own, each
 *           once, and each member's call of the Team's MCP tool returns its result.
 *   RTT-02  a change while the members run (a tool added, one removed): each member's next turn has the change and
 *           hears of it.
 *   RTT-03  all Team tools removed: a member keeps the tool its own definition lists and loses the others.
 *
 * Claude Code keeps a removed MCP tool's definition in its requests while its process runs (an agent's own removed tool
 * too) and refuses a call of it. So for Claude a removed tool is checked by the notice that names it and by the
 * refused call, not by the offered list.
 *
 * Gate: RUN_TEAM_TOOLS_REAL_RUNTIMES_E2E=1 with `claude`, `codex`, `grok`, `dsh` and `agy` on PATH;
 * TEAM_TOOLS_RUNTIMES=<comma list> runs some of them. AGY_SANDBOX_PROFILE=<file> runs `agy` under macOS
 * `sandbox-exec` with that profile (to keep it on loopback and away from the user's own sign-ins).
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_TEAM_TOOLS_REAL_RUNTIMES_E2E=1 \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/teams/team-tools-real-runtimes.e2e.test.ts --no-watch
 * TEAM_TOOLS_E2E_EVIDENCE_DIR keeps a JSON receipt (program versions, each request's tool names).
 */
import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { addKey } from "../../helpers/key-vault.js";
import { openFixtureKeyrings } from "../../helpers/test-keyrings.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { flattenE2eConfiguredAgentExecutions } from "../../helpers/team-run-metadata-helpers.js";
import { AGENT_TOOLS_SERVER, itemsOfTurn, searchedTools, startScriptedTeamModel, type ModelRequestRecord } from "../../helpers/scripted-team-model.js";
import { historyEntriesOfFrames } from "../../../helpers/history-entries.js";

const scripted = vi.hoisted(() => {
  // The server reads ANTIGRAVITY_CLI_COMMAND once, when its module loads: the wrapper's path is set before any import,
  // and the wrapper is written there before the server starts.
  const agyWrapper = `${(process.env.TMPDIR ?? "/tmp").replace(/\/$/, "")}/team-tools-agy-${process.pid}-${Date.now()}.sh`;
  if (process.env.RUN_TEAM_TOOLS_REAL_RUNTIMES_E2E === "1") process.env.ANTIGRAVITY_CLI_COMMAND = agyWrapper;
  return { origin: "", agyWrapper };
});
vi.mock("../../../../src/credential-proxy/provider-relays/provider-relays.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../../src/credential-proxy/provider-relays/provider-relays.js")>();
  /** The studio's relays with DeepSeek's origin replaced by this test's scripted model. */
  class ScriptedProviderRelays extends actual.ProviderRelays {
    constructor(relays?: ConstructorParameters<typeof actual.ProviderRelays>[0]) {
      super(relays ?? actual.createProviderRelayTable((origin) => (origin === "https://api.deepseek.com" ? scripted.origin : origin)));
    }
  }
  return { ...actual, ProviderRelays: ScriptedProviderRelays };
});

type Rec = Record<string, any>;
const RUNTIMES = {
  claude: { kind: "claude_agent_sdk", command: "claude" },
  codex: { kind: "codex_app_server", command: "codex" },
  grok: { kind: "grok_build", command: "grok" },
  deepseek: { kind: "deepseek_harness", command: "dsh" },
  native: { kind: "autobyteus", command: null },
  antigravity: { kind: "antigravity_cli", command: "agy" },
} as const;
type Runtime = keyof typeof RUNTIMES;

const enabled = process.env.RUN_TEAM_TOOLS_REAL_RUNTIMES_E2E === "1";
const selected = (process.env.TEAM_TOOLS_RUNTIMES?.split(",").map((name) => name.trim()).filter(Boolean)
  ?? Object.keys(RUNTIMES)) as Runtime[];
const commandPath = (command: string) => spawnSync("/bin/sh", ["-c", `command -v ${command}`], { encoding: "utf8" }).stdout.trim();
const FIXTURE = fileURLToPath(new URL("../../../../../autobyteus-ts/tests/fixtures/mcp-stdio-fixture-server.mjs", import.meta.url));
const AGY_ACCOUNT_STAND_IN = fileURLToPath(new URL("../../../fixtures/agy-failure-cli.mjs", import.meta.url));
const ECHO = "cmr_echo";
const OWN = ["list_projects", "create_task"];
const NAMED = [ECHO, "request_user_action", "create_task", "update_task", "list_projects"];
const GROK_MODELS = ["grok-4.5", "grok-4.7"].map((id) => ({ id, object: "model", name: id, context_window: 256_000,
  supports_reasoning_effort: true, reasoning_effort: "high",
  reasoning_efforts: ["low", "high"].map((effort) => ({ id: effort, value: effort, label: effort, default: effort === "high" })) }));

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 120_000) => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) { try { if (await check()) return; } catch (error) { last = error; } await wait(200); }
  throw new Error(`Timed out: ${label}${last ? ` (${String(last)})` : ""}`);
};
const quoted = (value: string) => `'${value.replace(/'/g, `'\\''`)}'`;
/** The text of the newest tool result in a request, in each protocol's shape. */
const lastToolResult = (request: ModelRequestRecord): string => {
  if (request.protocol === "gemini") {
    const parts = ((request.body.contents ?? []) as Rec[]).flatMap((content) => content.parts ?? []) as Rec[];
    return JSON.stringify(parts.filter((part) => part.functionResponse).at(-1)?.functionResponse.response ?? "");
  }
  const messages = (request.body.messages ?? []) as Rec[];
  const chat = messages.filter((message) => message.role === "tool").at(-1);
  if (chat) return typeof chat.content === "string" ? chat.content : JSON.stringify(chat.content);
  const output = ((request.body.input ?? []) as Rec[]).filter((item) => item.type === "function_call_output").at(-1);
  if (output) return typeof output.output === "string" ? output.output : JSON.stringify(output.output);
  return JSON.stringify(messages.flatMap((message) => Array.isArray(message.content) ? message.content : [])
    .filter((block: Rec) => block.type === "tool_result").at(-1) ?? "");
};
/** `tool`, `<server>__tool` and `mcp__<server>__tool` are the same AutoByteus tool. */
const bare = (name: string) => name.replace(new RegExp(`^(mcp__)?${AGENT_TOOLS_SERVER}__`), "");
/** The AutoByteus tools the program's own answer names: the names among `NAMED`, once per time they are named. */
const namedIn = (runtime: Runtime, request: ModelRequestRecord): string[] => {
  if (runtime === "native") {
    return lastToolResult(request).split("\n").filter((line) => line.startsWith('{"name":')).map((line) => JSON.parse(line).name as string);
  }
  if (runtime === "codex") return searchedTools(itemsOfTurn(request.body).filter((item) => item.type === "tool_search_output").at(-1)).map((tool) => bare(tool.name));
  // `GetMcpTools` answers `{"server":…,"tools":[{"tool":…,"description":…}]}`.
  if (runtime === "grok") return [...lastToolResult(request).matchAll(/\{"tool":"([A-Za-z0-9_]+)"/g)].map((match) => match[1]!);
  if (runtime === "antigravity") {
    const instructions = ((request.body.systemInstruction?.parts ?? []) as Rec[]).map((part) => part.text ?? "").join("\n");
    const block = new RegExp(`\n# ${AGENT_TOOLS_SERVER}\n([\\s\\S]*?)\n</mcp_servers>`).exec(instructions)?.[1] ?? "";
    return block.split("\n").filter((line) => line && !line.endsWith(":") && !line.startsWith("#"));
  }
  return request.tools.map(bare);
};
const count = (tools: string[], tool: string) => tools.filter((name) => name === tool).length;
/** Programs whose tools are read by asking them, not from what a plain turn shows. */
const ASKED: readonly Runtime[] = ["codex", "grok", "native"];

describe.runIf(enabled)("Team tools on every runtime (real programs on the real server, scripted model)", () => {
  let base = "", dataDir = "", workspace = "", app: FastifyInstance | null = null, url: URL;
  let model: Awaited<ReturnType<typeof startScriptedTeamModel>>;
  let closeVault: (() => Promise<void>) | undefined;
  let teamId = "", teamRunId = "";
  let view: WebSocket;
  let seq = 0;
  const members = new Map<Runtime, string>();
  const evidence: Rec = { versions: {}, steps: {} };

  const graphql = async <T = any>(query: string, variables?: Rec): Promise<T> => {
    const response = await fetch(new URL("/graphql", url), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  const write = async (file: string, content: string, mode?: number) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, content, mode === undefined ? undefined : { mode });
    return file;
  };
  /** Each program's own disposable configuration, pointing it at the scripted model. */
  const pointProgramsAtModel = async (home: string) => {
    const bin = path.join(base, "bin");
    vi.stubEnv("HOME", home);
    if (selected.includes("claude")) {
      vi.stubEnv("CLAUDE_CONFIG_DIR", path.join(home, ".claude"));
      vi.stubEnv("CLAUDE_CODE_EXECUTABLE_PATH", await write(path.join(bin, "claude"), ["#!/bin/sh", "export ANTHROPIC_API_KEY=fixture-pass",
        `export ANTHROPIC_BASE_URL=${quoted(model.origin)}`, "export CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1",
        `exec ${quoted(commandPath("claude"))} "$@"`, ""].join("\n"), 0o755));
    }
    if (selected.includes("codex")) {
      const codex = path.join(home, ".codex");
      await write(path.join(codex, "auth.json"), JSON.stringify({ auth_mode: "apikey", OPENAI_API_KEY: "sk-synthetic" }), 0o600);
      await write(path.join(codex, "config.toml"), ['model_provider = "team_tools"', "[model_providers.team_tools]", 'name = "Team tools"',
        `base_url = "${model.origin}/v1"`, 'experimental_bearer_token = "fixture-pass"', 'wire_api = "responses"', ""].join("\n"));
      vi.stubEnv("CODEX_HOME", codex);
    }
    if (selected.includes("grok")) {
      vi.stubEnv("GROK_BUILD_COMMAND", commandPath("grok"));
      vi.stubEnv("XAI_API_KEY", "synthetic-grok-key");
      vi.stubEnv("GROK_XAI_API_BASE_URL", `${model.origin}/v1`);
    }
    if (selected.includes("deepseek")) vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", commandPath("dsh"));
    if (selected.includes("antigravity")) {
      const sandbox = process.env.AGY_SANDBOX_PROFILE ? `/usr/bin/sandbox-exec -f ${quoted(process.env.AGY_SANDBOX_PROFILE)} ` : "";
      const real = `${sandbox}${quoted(commandPath("agy"))}`;
      await write(scripted.agyWrapper, ["#!/bin/sh",
        'case "$*" in',
        '  *"--input-format stream-json"*)',
        "    export GEMINI_API_KEY=synthetic-gemini-key", `    export GOOGLE_GEMINI_BASE_URL=${quoted(model.origin)}`, "    unset GOOGLE_API_KEY",
        `    exec ${real} --settings '{"modelProvider":"gemini"}' "$@" ;;`,
        `  --version|--help) exec ${real} "$@" ;;`,
        "esac",
        `exec ${quoted(process.execPath)} ${quoted(AGY_ACCOUNT_STAND_IN)} "$@"`, ""].join("\n"), 0o755);
    }
  };
  const modelFor = async (runtime: Runtime): Promise<string> => {
    const preferred: Record<Runtime, RegExp> = { claude: /haiku/i, codex: /gpt-6\.1-terra|gpt-/i, grok: /grok-4\.5/i,
      deepseek: /deepseek-v4-flash/i, native: /team-tools-local/i, antigravity: /flash/i };
    let identifiers: string[] = [];
    await until(async () => {
      const snapshots = (await graphql("query($kind:String){providerModelCatalogSnapshots(runtimeKind:$kind){llmModels{modelIdentifier}}}",
        { kind: RUNTIMES[runtime].kind })).providerModelCatalogSnapshots as Rec[];
      identifiers = snapshots.flatMap((snapshot) => snapshot.llmModels.map((entry: Rec) => entry.modelIdentifier as string));
      return identifiers.some((identifier) => preferred[runtime].test(identifier));
    }, `a ${runtime} model (offered: ${identifiers.join(", ")})`, 90_000);
    return identifiers.find((identifier) => preferred[runtime].test(identifier))!;
  };
  const storedText = async (runtime: Runtime) => JSON.stringify(historyEntriesOfFrames((await graphql(
    `query($a:String!,$root:AgentRunHistoryRoot){agentRunHistoryPage(agentRunId:$a,root:$root){frames}}`,
    { a: members.get(runtime), root: { kind: "agent_team", runId: teamRunId } })).agentRunHistoryPage?.frames ?? []));
  /** One turn of one member; answers the requests its program sent the model for it, once its reply is stored. */
  const turn = async (runtime: Runtime, action: "list" | "echo" | "find"): Promise<{ first: ModelRequestRecord; last: ModelRequestRecord }> => {
    const number = ++seq;
    sendE2eSendMessageCommand(view, { agent_run_id: members.get(runtime)!, content: `SCRIPT-${runtime}-${action}-${number}` });
    // Side requests (a title, a summary) offer at most one tool and are not the member's turn.
    const mine = () => model.requests.filter((request) => request.turn?.member === runtime && request.turn.seq === number && request.tools.length > 1);
    await until(async () => mine().length > 0 && (await storedText(runtime)).includes(`REPLY-${runtime}-${number}`), `${runtime} turn ${number} (${action})`);
    return { first: mine()[0]!, last: mine().at(-1)! };
  };
  /** The AutoByteus tools the member has now, as its program offers them, and the request that shows it. */
  const has = async (runtime: Runtime): Promise<{ tools: string[]; request: ModelRequestRecord }> => {
    const answered = await turn(runtime, ASKED.includes(runtime) ? "find" : "list");
    const request = ASKED.includes(runtime) ? answered.last : answered.first;
    return { tools: namedIn(runtime, request), request };
  };
  const hasUntil = async (runtime: Runtime, done: (now: { tools: string[]; request: ModelRequestRecord }) => boolean, label: string) => {
    let now!: { tools: string[]; request: ModelRequestRecord };
    let asked = 0;
    await until(async () => { asked += 1; now = await has(runtime); if (!done(now) && asked >= 8) throw new Error("limit"); return done(now); },
      `${runtime}: ${label} (last seen: ${now?.tools.join(", ")})`, 90_000);
    return now;
  };
  const noticesIn = (request: ModelRequestRecord) => [...JSON.stringify(request.body).matchAll(/Your tools changed\.[^"\\]*/g)].map((match) => match[0]);
  /** Claude keeps a removed tool listed: a call of it must come back refused, not run. */
  const expectCallRefused = async (runtime: Runtime, tools: string[]) => {
    if (count(tools, ECHO) === 0) return "not offered";
    const after = (await turn(runtime, "echo")).last;
    const result = lastToolResult(after);
    expect(result).toContain('"is_error":true');
    expect(result).not.toContain(`echo-${runtime}-${after.turn!.seq}`);
    return result;
  };
  const setTeamTools = async (toolNames: string[]) => {
    const team = (await graphql("query{agentTeamDefinitions{id revision}}")).agentTeamDefinitions.find((entry: Rec) => entry.id === teamId);
    await graphql("mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){id toolNames}}",
      { input: { id: teamId, toolNames, expectedRevision: team.revision } });
  };

  beforeAll(async () => {
    base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "team-tools-runtimes-")));
    dataDir = path.join(base, "server-data");
    workspace = path.join(base, "workspace");
    const home = path.join(base, "home");
    await fs.mkdir(workspace, { recursive: true });
    await fs.mkdir(home, { recursive: true });
    await write(path.join(dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    for (const runtime of selected) {
      const command = RUNTIMES[runtime].command;
      if (!command) continue;
      expect(commandPath(command), `${command} on PATH`).not.toBe("");
      const version = spawnSync(commandPath(command), ["--version"], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: home } });
      evidence.versions[runtime] = `${version.stdout}${version.stderr}`.trim().split("\n")[0];
    }
    model = await startScriptedTeamModel({ echoTool: ECHO, findQuery: NAMED.join(" "), geminiModels: ["gemini-3.8-flash-low"],
      openAiModels: [...GROK_MODELS, { id: "team-tools-local", object: "model", name: "team-tools-local", context_window: 128_000 }] });
    scripted.origin = model.origin;
    await pointProgramsAtModel(home);
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    closeVault = await openFixtureKeyrings();
    const started = await startStudioE2eRuntimeServer();
    app = started.fastify; url = started.mainUrl;
    if (selected.includes("deepseek")) await addKey(url.origin, "provider.deepseek.api-key", "sk-scripted-team-tools", "team-tools");
    if (selected.includes("native")) {
      await graphql("mutation($input:CustomProviderInputObject!){createCustomProvider(input:$input){provider{id}}}",
        { input: { name: "Team tools local", baseUrl: `${model.origin}/v1`, apiKey: "synthetic-native-key" } });
    }
    await graphql("mutation($input: McpServerInput!) { configureMcpServer(input: $input) { savedConfig { __typename } } }",
      { input: { serverId: "cmr", transportType: "STDIO", enabled: true, toolNamePrefix: "cmr",
        stdioConfig: { command: process.execPath, args: [FIXTURE], cwd: base, env: [] } } });
    const discovered = (await graphql("mutation($id: String!) { discoverAndRegisterMcpServerTools(serverId: $id) { success message } }", { id: "cmr" }))
      .discoverAndRegisterMcpServerTools;
    expect(discovered.success, discovered.message).toBe(true);

    const agents: Partial<Record<Runtime, string>> = {};
    for (const runtime of selected) {
      agents[runtime] = (await graphql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
        { input: { name: `Member ${runtime}`, role: "member", description: "Team tools runtime member", instructions: "Answer briefly.",
          category: "runtime-e2e", toolNames: OWN, skillNames: [] } })).createAgentDefinition.id;
    }
    teamId = (await graphql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}",
      { input: { name: "Runtime Crew", description: "One member per runtime", instructions: "Coordinate.", coordinatorMemberName: selected[0],
        handoffs: [], toolNames: [ECHO, "create_task", "request_user_action"], nodes: selected.map((runtime) => ({ memberName: runtime, ref: agents[runtime], refScope: "SHARED" })) } }))
      .createAgentTeamDefinition.id;
    const runConfig = async (runtime: Runtime) => ({ workspaceRootPath: workspace, llmModelIdentifier: await modelFor(runtime),
      llmConfig: null, autoExecuteTools: true, runtimeKind: RUNTIMES[runtime].kind });
    const memberConfigs: Rec[] = [];
    for (const runtime of selected) memberConfigs.push({ memberAddress: `/${runtime}`, agentDefinitionId: agents[runtime], ...await runConfig(runtime) });
    evidence.models = Object.fromEntries(memberConfigs.map((config) => [config.memberAddress, config.llmModelIdentifier]));
    const created = (await graphql("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}",
      { input: { teamDefinitionId: teamId, teamConfigs: [{ teamAddress: "/", ...await runConfig(selected[0]!) }], memberConfigs } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    teamRunId = created.teamRunId;
    const tree = (await graphql("query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}", { id: teamRunId }))
      .getTeamRunResumeConfig.executionTree;
    for (const member of flattenE2eConfiguredAgentExecutions(tree)) members.set(member.memberAddress.slice(1) as Runtime, member.agentRunId);
    view = new WebSocket(`ws://${url.host}/ws/agent-team/${teamRunId}`);
    let ready = false;
    view.on("message", (raw: unknown) => { if (String(raw).includes('"TEAM_EXECUTION_VIEW_SNAPSHOT"')) ready = true; });
    await new Promise<void>((resolve, reject) => { view.once("open", () => resolve()); view.once("error", reject); });
    await until(() => ready, "team view ready");
  }, 420_000);

  afterAll(async () => {
    view?.terminate();
    if (app && teamRunId) await graphql("mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}", { id: teamRunId }).catch(() => undefined);
    await app?.close();
    await closeVault?.();
    const dir = process.env.TEAM_TOOLS_E2E_EVIDENCE_DIR;
    if (dir && model) {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, "team-tools-real-runtimes.json"), `${JSON.stringify({ ...evidence, unhandled: [...new Set(model.unhandled)],
        requests: model.requests.map(({ body, ...request }) => request) }, null, 2)}\n`);
      // The full request bodies of a failing run are read from here; not kept as evidence.
      if (process.env.TEAM_TOOLS_REQUEST_DUMP) await fs.writeFile(process.env.TEAM_TOOLS_REQUEST_DUMP, JSON.stringify(model.requests));
    }
    await model?.close();
    vi.unstubAllEnvs();
    await fs.rm(scripted.agyWrapper, { force: true });
    if (base) await fs.rm(base, { recursive: true, force: true });
  }, 180_000);

  it.each(selected)("RTT-01 (AC-002): %s is offered the Team's tools and its own, each once, and runs the Team's MCP tool", async (runtime) => {
    const { tools, request } = await has(runtime);
    const after = (await turn(runtime, "echo")).last;
    const result = lastToolResult(after);
    evidence.steps[`${runtime}:start`] = { offeredInRequest: request.tools, has: tools, echoResult: result.slice(0, 300) };
    expect(result).toContain(`echo-${runtime}-${after.turn!.seq}`);
    for (const tool of [ECHO, ...OWN]) expect(count(tools, tool), `${tool} in ${tools.join(", ")}`).toBe(1);
    // autobyteus-1047 AC-012: selected by the Team, not the agent. Native lists it directly
    // (not in search); AGY offers it eagerly, not just in the MCP server instructions.
    const action = "request_user_action";
    if (runtime === "native") expect(count(request.tools, action)).toBe(1);
    else if (runtime === "antigravity") expect(count(request.tools, `mcp_${AGENT_TOOLS_SERVER}_${action}`)).toBe(1);
    else expect(count(tools, action)).toBe(1);
    expect(count(tools, "update_task")).toBe(0);
  }, 420_000);

  it.each(selected)("RTT-02 (AC-003): %s takes an added and a removed Team tool while running, and hears of it", async (runtime) => {
    if (runtime === selected[0]) await setTeamTools(["create_task", "update_task"]);
    let notices: string[] = [];
    const changed = await hasUntil(runtime, ({ tools, request }) => {
      notices = [...new Set([...notices, ...noticesIn(request)])];
      return count(tools, "update_task") === 1 && (runtime === "claude" || count(tools, ECHO) === 0) && notices.length > 0;
    }, "the changed Team tools");
    expect(notices.join(" ")).toContain("update_task");
    expect(notices.join(" ")).toContain(ECHO);
    const refused = runtime === "claude" ? await expectCallRefused(runtime, changed.tools) : null;
    evidence.steps[`${runtime}:changed`] = { has: changed.tools, notices, callOfRemovedTool: refused };
    for (const tool of OWN) expect(count(changed.tools, tool), `${tool} in ${changed.tools.join(", ")}`).toBe(1);
  }, 420_000);

  it.each(selected)("RTT-03 (AC-004): %s keeps its own tool and loses the other Team tools", async (runtime) => {
    if (runtime === selected[0]) await setTeamTools([]);
    const removed = await hasUntil(runtime, ({ tools, request }) => runtime === "claude"
      ? noticesIn(request).some((notice) => notice.includes("No longer available") && notice.includes("update_task"))
      : count(tools, "update_task") === 0, "the removal");
    const refused = runtime === "claude" ? await expectCallRefused(runtime, removed.tools) : null;
    evidence.steps[`${runtime}:removed`] = { has: removed.tools, notices: noticesIn(removed.request), callOfRemovedTool: refused };
    for (const tool of OWN) expect(count(removed.tools, tool), `${tool} in ${removed.tools.join(", ")}`).toBe(1);
    if (runtime !== "claude") expect(count(removed.tools, ECHO)).toBe(0);
  }, 420_000);
});
