/**
 * An application's tools on the native AutoByteus runtime, through a real application host (autobyteus-54: AC-001, AC-003,
 * AC-006, QR-001, QR-002; SCN-001, SCN-002, DEC-002). The host is the built standalone host (`dist/index.js`) running a fixture
 * application that declares two tools in `application.json` (`agentTools`) and answers each in its backend
 * (`agentToolHandlers`); two agents of the application each list one of them. Only inference is scripted: an OpenAI-compatible
 * endpoint announced as an LM Studio host answers every chat request from a script and records the request bodies exactly as the
 * native runtime built them, so the cases assert what the model was sent and what each tool result told it.
 *
 *   NAT-1  finder agent, a model that calls before it searches (API-27: qwen did):
 *          (a) `call_tool lookup_record {}` is answered with the validation problem and that one tool's definition;
 *          (b) a wrong type is answered the same way, with the definition equal to the one `search_tools` returns;
 *          (c) `search_tools` for the sibling agent's tool never returns it, and a search by its argument name finds nothing
 *              and lists this agent's tool among the searchable ones (DEC-002);
 *          (d) `search_tools lookup_record` returns the application tool with the declared argument schema;
 *          (e) a listed tool called directly with missing arguments gets the tool's own refusal alone (autobyteus-88: "<tool> was not
 *              run…", no prefix), no schema line (AC-003 alternate);
 *          (f) the corrected `call_tool` call runs the application's handler and its result reaches the model.
 *   NAT-2  desk agent of the same application: `search_tools` by a word finds its own tool and not the finder's, and the
 *          fitting call runs.
 *   NAT-3  every request of a run carries the same tools (the four base tools, `search_tools`, `call_tool`) byte for byte
 *          from the first request to the last, the application tools are not among them, and `search_tools`' description
 *          names this agent's application tool only (QR-001, AC-006).
 *   NAT-4  the host's console holds no "has no definition" warning: every tool the agents had was describable.
 *
 * The tool messages are what the model received: a failed tool result reaches it as `Error: <the tool phase's error text>`.
 *
 * Prerequisite: a current build, `pnpm -C autobyteus-server-ts build`. Local scripted inference only; no credentials, no
 * network. Linux and macOS.
 * Gate and command (from the repository root, clean environment):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_NATIVE_APP_TOOL_SEARCH_E2E=1 \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/autobyteus-runtime/native-application-tool-search.e2e.test.ts --no-watch
 */
import fsp from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createServer, type Server } from "node:http";
import { spawn, type ChildProcess } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

type Rec = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const serverRoot = path.resolve(import.meta.dirname, "../../../..");
const enabled = process.env.RUN_NATIVE_APP_TOOL_SEARCH_E2E === "1" && existsSync(path.join(serverRoot, "dist", "index.js"));
const MODEL_KEY = "nat-fixture";
const BASE_TOOLS = ["run_bash", "read_file", "edit_file", "write_file"];
const REQUEST_TOOLS = [...BASE_TOOLS, "search_tools", "call_tool"];

const RECORD_SCHEMA = {
  type: "object",
  properties: {
    recordId: { type: "string", description: "The id of the record." },
    limit: { type: "integer", description: "How many entries to return.", minimum: 1, maximum: 10 },
  },
  required: ["recordId"],
};
const TICKET_SCHEMA = {
  type: "object",
  properties: { ticketNumber: { type: "integer", description: "The number of the ticket." } },
  required: ["ticketNumber"],
};

type Step = { tool: string; arguments: Rec } | { text: string };
/** The scripted model: what each agent does after `done` tool results. The first user message names the agent (`NAT:<agent>`). */
const SCRIPTS: Record<string, Step[]> = {
  finder: [
    { tool: "call_tool", arguments: { name: "lookup_record", arguments: {} } },
    { tool: "call_tool", arguments: { name: "lookup_record", arguments: { recordId: 5 } } },
    { tool: "search_tools", arguments: { query: "lookup_ticket" } },
    { tool: "search_tools", arguments: { query: "ticketNumber" } },
    { tool: "search_tools", arguments: { query: "lookup_record" } },
    { tool: "write_file", arguments: { path: "note.txt" } },
    { tool: "call_tool", arguments: { name: "lookup_record", arguments: { recordId: "r-42" } } },
    { text: "NAT finder done." },
  ],
  desk: [
    { tool: "search_tools", arguments: { query: "lookup" } },
    { tool: "call_tool", arguments: { name: "lookup_ticket", arguments: { ticketNumber: 9 } } },
    { text: "NAT desk done." },
  ],
};

type Exchange = { agent: string; body: Rec };

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const until = async <T>(check: () => T | Promise<T>, label: string, ms = 120_000): Promise<NonNullable<T>> => {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await check();
    if (value) return value as NonNullable<T>;
    if (Date.now() > deadline) throw new Error(`Timed out: ${label}`);
    await wait(100);
  }
};

const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part) => typeof part === "string" ? part : String((part as Rec)?.text ?? "")).join("") : "";

/** The platform gives every run this tool (autobyteus-496), so a word search finds it beside the agent's own tool. */
const PLATFORM_TOOL = "search_memory";
/** The tools a `search_tools` answer lists, best match first. */
const foundTools = (answer: string): string[] =>
  answer.split("\n").filter((line) => line.startsWith("{")).map((line) => (JSON.parse(line) as Rec).name as string);

/** The scripted OpenAI-compatible endpoint: LM Studio's model list, and streamed chat completions from `SCRIPTS`. */
const startScriptedModel = async () => {
  const exchanges: Exchange[] = [];
  const finished = new Set<string>();
  const server: Server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: MODEL_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Rec;
    const messages = (body.messages ?? []) as Rec[];
    const firstUser = textOf(messages.find((message) => message.role === "user")?.content);
    const agent = /NAT:(\w+)/.exec(firstUser)?.[1] ?? "";
    const script = SCRIPTS[agent];
    const toolResults = messages.filter((message) => message.role === "tool").length;
    const step: Step = script?.[toolResults] ?? { text: "NAT: nothing scripted." };
    if (script) exchanges.push({ agent, body });
    const chunk = (delta: Rec, finish: string | null) => ({ id: `nat-${exchanges.length}`, object: "chat.completion.chunk", created: 1,
      model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
    const delta = "tool" in step
      ? { role: "assistant", tool_calls: [{ index: 0, id: `call-${agent}-${toolResults}`, type: "function",
        function: { name: step.tool, arguments: JSON.stringify(step.arguments) } }] }
      : { role: "assistant", content: step.text };
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk(delta, null))}\n\ndata: ${JSON.stringify(chunk({}, "tool" in step ? "tool_calls" : "stop"))}\n\ndata: [DONE]\n\n`);
    if (!("tool" in step) && script) finished.add(agent);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { origin, exchanges, finished, close: () => { server.closeAllConnections(); return new Promise<void>((resolve) => server.close(() => resolve())); } };
};

/** The fixture application: two declared tools, two agents (each lists one), a backend that answers both. */
const writeFixtureApplication = async (packageRoot: string): Promise<void> => {
  const app = path.join(packageRoot, "applications", "nat");
  for (const dir of ["ui", "backend", "agents/finder", "agents/desk"]) await fsp.mkdir(path.join(app, dir), { recursive: true });
  await fsp.writeFile(path.join(app, "ui/index.html"), "<!doctype html><title>NAT</title>");
  await fsp.writeFile(path.join(app, "application.json"), JSON.stringify({ manifestVersion: "5", id: "nat", name: "NAT",
    ui: { entryHtml: "ui/index.html", frontendSdkContractVersion: "7" }, backend: { bundleManifest: "backend/bundle.json" }, executionResourceSlots: [],
    agentTools: [
      { name: "lookup_record", description: "Look up one record of the NAT application by its id.", inputSchema: RECORD_SCHEMA },
      { name: "lookup_ticket", description: "Look up one support ticket of the NAT application by its number.", inputSchema: TICKET_SCHEMA },
    ] }));
  for (const [agent, tool] of [["finder", "lookup_record"], ["desk", "lookup_ticket"]] as const) {
    await fsp.writeFile(path.join(app, `agents/${agent}/agent.md`), `---\nname: ${agent}\ndescription: NAT ${agent}\nrole: Assistant\n---\n\nFollow the request.\n`);
    await fsp.writeFile(path.join(app, `agents/${agent}/agent-config.json`), JSON.stringify({ toolNames: [tool], skillNames: [],
      inputProcessorNames: [], llmResponseProcessorNames: [], toolExecutionResultProcessorNames: [], toolInvocationPreprocessorNames: [],
      lifecycleProcessorNames: [], defaultLaunchConfig: null }));
  }
  await fsp.writeFile(path.join(app, "backend/bundle.json"), JSON.stringify({ contractVersion: "1", entryModule: "backend/entry.mjs", moduleFormat: "esm",
    distribution: "self-contained", targetRuntime: { engine: "node", semver: ">=22 <27" },
    sdkCompatibility: { backendDefinitionContractVersion: "7", frontendSdkContractVersion: "7" },
    supportedExposures: { queries: true, commands: true, routes: false, graphql: false, notifications: false, eventHandlers: false, webSockets: false } }));
  await fsp.writeFile(path.join(app, "backend/entry.mjs"), `const subscriptions = [];
const answer = (text) => ({ content: [{ type: 'text', text }] });
export default { definitionContractVersion: '7',
  agentToolHandlers: {
    lookup_record: async (input) => answer('NAT record ' + input.recordId + ' found'),
    lookup_ticket: async (input) => answer('NAT ticket ' + input.ticketNumber + ' found'),
  },
  commands: {
    start: async (input, context) => { const binding = await context.agentExecution.startAgent({ launchRequestId: input.id,
      executionResourceRef: { source: 'bundle', kind: 'AGENT', localId: input.agent }, launch: { kind: 'AGENT', runtimeKind: 'autobyteus',
      workspaceRootPath: input.workspace, llmModelIdentifier: input.model, autoExecuteTools: true } });
      subscriptions.push(await context.agentExecution.subscribeEventStream({ bindingId: binding.bindingId, memberAddress: null }, { onEvent: () => {} }));
      return binding; },
    say: async (input, context) => { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: null }, input: { text: input.text } }); return true; },
  } };`);
};

describe.runIf(enabled)("an application's tools on the native runtime, through a real application host", () => {
  const roots: string[] = [];
  let model: Awaited<ReturnType<typeof startScriptedModel>>;
  let child: ChildProcess | null = null;
  let logs = "";

  /** The tool results of one agent's run, in order, as the model received them (the `tool` messages of its last request). */
  const toolResultsOf = (agent: string): string[] => {
    const requests = model.exchanges.filter((exchange) => exchange.agent === agent);
    const last = requests.at(-1)!.body.messages as Rec[];
    return last.filter((message) => message.role === "tool").map((message) => textOf(message.content));
  };

  beforeAll(async () => {
    model = await startScriptedModel();
    const own = await fsp.realpath(await fsp.mkdtemp(path.join(os.tmpdir(), "nat-host-")));
    roots.push(own);
    const [data, home, workspace, packageRoot] = ["data", "home", "workspace", "package"].map((dir) => path.join(own, dir));
    for (const dir of [data, home, workspace]) await fsp.mkdir(dir, { recursive: true });
    await fsp.writeFile(path.join(data, ".env"), `APP_ENV=test\nLMSTUDIO_HOSTS=${model.origin}\n`);
    await writeFixtureApplication(packageRoot);
    const imported = (relative: string) => JSON.stringify(pathToFileURL(path.join(serverRoot, relative)).href);
    const entry = path.join(own, "host.mjs");
    await fsp.writeFile(entry, `import { startStandaloneApplicationHost } from ${imported("dist/index.js")};
import { getModelCatalogService } from ${imported("dist/llm-management/services/model-catalog-service.js")};
let host; try { host = await startStandaloneApplicationHost(${JSON.stringify({ packageRoot, localApplicationId: "nat", appDataDir: data, host: "127.0.0.1", port: 0 })});
  const catalog = await getModelCatalogService().reloadProviderModelCatalog('LMSTUDIO', 'autobyteus');
  process.send({ kind: 'ready', url: host.url, model: catalog.llmModels.find((m) => m.model_identifier.startsWith('${MODEL_KEY}'))?.model_identifier });
  process.on('message', async (m) => { if (m === 'close') { await host.close().catch(console.error); process.exit(0); } });
} catch (e) { console.error(e); await host?.close().catch(console.error); process.exit(92); }`);
    child = spawn(process.execPath, [entry], { cwd: serverRoot, stdio: ["ignore", "pipe", "pipe", "ipc"],
      env: { PATH: process.env.PATH, HOME: home, TMPDIR: own, LMSTUDIO_HOSTS: model.origin, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", APP_ENV: "test" } });
    let ready: Rec | null = null;
    child.stdout!.on("data", (b) => { logs += String(b); });
    child.stderr!.on("data", (b) => { logs += String(b); });
    child.on("message", (m: Rec) => { if (m.kind === "ready") ready = m; });
    const host = await until(() => { if (child!.exitCode !== null) throw new Error(`host exited ${child!.exitCode}: ${logs.slice(-3000)}`); return ready; }, "host ready");
    expect(host.model, "the fixture model is in the LM Studio catalog").toBeTruthy();
    const call = async (name: string, input: Rec): Promise<Rec> => {
      const response = await fetch(`${host.url}/_autobyteus/backend/commands/${name}`, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ input }), signal: AbortSignal.timeout(60_000) });
      const body = await response.json() as Rec;
      expect(response.ok, JSON.stringify(body)).toBe(true);
      return body.result as Rec;
    };
    // The two agents run one after the other (one scripted model, one run at a time); each run ends with its scripted text.
    for (const agent of ["finder", "desk"]) {
      const binding = await call("start", { id: `nat-${agent}`, agent, model: host.model, workspace });
      await call("say", { bindingId: binding.bindingId, text: `NAT:${agent} start` });
      await until(() => model.finished.has(agent), `the ${agent} run ends`, 180_000)
        .catch((error) => { throw new Error(`${error}; logs: ${logs.slice(-3000)}`); });
    }
  }, 600_000);

  afterAll(async () => {
    if (child && child.exitCode === null) {
      if (child.connected) child.send("close");
      await until(() => child!.exitCode !== null, "host closes", 30_000).catch(() => { child!.kill("SIGKILL"); });
    }
    await model?.close();
    for (const root of roots) await fsp.rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }, 120_000);

  it("NAT-1 finder: a call before a search is answered with the problem and the one tool's definition; a search finds only its own tool; the corrected call runs", () => {
    const results = toolResultsOf("finder");
    expect(results, "one result per scripted tool call").toHaveLength(7);

    // (a) arguments missing: the validation problem, then the definition of that tool only.
    const missing = results[0]!;
    expect(missing).toMatch(/^Error: Error executing tool 'lookup_record' \(ID: [^)]+\): Error: Invalid arguments for tool 'lookup_record': /);
    expect(missing).toContain("recordId");
    const help = /\nThe argument schema of 'lookup_record': (\{.*\})\. Call it again through call_tool with arguments that match it\.$/s.exec(missing);
    expect(help, missing).not.toBeNull();
    const definition = JSON.parse(help![1]!) as Rec;
    expect(definition).toMatchObject({ name: "lookup_record", description: "Look up one record of the NAT application by its id." });
    expect(definition.parameters.required).toEqual(["recordId"]);
    expect(Object.keys(definition.parameters.properties).sort()).toEqual(["limit", "recordId"]);
    expect(definition.parameters.properties.recordId.type).toBe("string");
    expect(definition.parameters.properties.limit.type).toBe("integer");
    expect(missing.match(/"name":"/g), "only this tool's definition, never the whole tool set").toHaveLength(1);

    // (b) a wrong type: the problem names the property; the same definition.
    const wrongType = results[1]!;
    expect(wrongType).toMatch(/Invalid arguments for tool 'lookup_record': .*recordId must be string/s);
    expect(/The argument schema of 'lookup_record': (\{.*\})\. Call it again/s.exec(wrongType)?.[1]).toBe(help![1]);

    // (c) the sibling agent's tool is not found: its exact name only word-matches this agent's own tool (the ranking is unchanged),
    //     and a query by the sibling's argument name finds nothing and lists this agent's tool among the searchable ones.
    expect(foundTools(results[2]!)).toEqual(["lookup_record", PLATFORM_TOOL]);
    expect(results[2]).not.toContain("lookup_ticket");
    expect(results[3]).toMatch(/^No searchable tool matches "ticketNumber"\. Searchable tools: /);
    const searchable = results[3]!.split("Searchable tools: ")[1]!.replace(/\.$/, "").split(", ");
    expect(searchable).toContain("lookup_record");
    expect(searchable).not.toContain("lookup_ticket");

    // (d) the search returns the application tool with the declared argument schema, in the form the mismatch answer carried.
    const found = results[4]!.split("\n");
    expect(found[0]).toMatch(/^Found 1 tool\. Call one with call_tool: /);
    expect(JSON.parse(found[1]!)).toEqual(definition);

    // (e) a listed tool called directly is answered with the tool's own refusal (autobyteus-88): no schema line.
    expect(results[5]).toMatch(/^Error: write_file was not run: its arguments do not fit\.\n- /);
    expect(results[5]).not.toContain("The argument schema");

    // (f) the corrected call ran the application's handler.
    expect(results[6]).toContain("NAT record r-42 found");
    expect(results[6]).not.toContain("Error");
  });

  it("NAT-2 desk: a search by a word finds the agent's own tool and not the sibling's; the fitting call runs", () => {
    const results = toolResultsOf("desk");
    expect(results).toHaveLength(2);
    expect(foundTools(results[0]!)).toEqual(["lookup_ticket", PLATFORM_TOOL]);
    expect(results[0]).toContain('"ticketNumber"');
    expect(results[0]).not.toContain("lookup_record");
    expect(results[1]).toContain("NAT ticket 9 found");
  });

  it("NAT-3 every request of a run carries the same tools, byte for byte, and not the application's tools (QR-001)", () => {
    for (const agent of ["finder", "desk"]) {
      const requests = model.exchanges.filter((exchange) => exchange.agent === agent);
      expect(requests.length, `${agent} requests`).toBeGreaterThan(2);
      const first = JSON.stringify(requests[0]!.body.tools);
      for (const { body } of requests) expect(JSON.stringify(body.tools)).toBe(first);
      const tools = requests[0]!.body.tools as Rec[];
      expect(tools.map((tool) => tool.function.name)).toEqual(REQUEST_TOOLS);
      const search = tools.find((tool) => tool.function.name === "search_tools")!.function.description as string;
      expect(search).toContain(agent === "finder" ? "lookup_record" : "lookup_ticket");
      expect(search).not.toContain(agent === "finder" ? "lookup_ticket" : "lookup_record");
    }
  });

  it("NAT-4 the host's console holds no warning about a tool without a definition", () => {
    expect(logs).not.toContain("has no definition");
  });
});
