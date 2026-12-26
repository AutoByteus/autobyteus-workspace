/**
 * An application's tools after an error, on a real node (autobyteus-97: AC-001 to AC-005, AC-010, AC-011), for a single agent and a team
 * on the native AutoByteus runtime. The host is the built standalone host (`dist/index.js`) running a fixture application
 * that declares one tool and answers it in its backend. Only inference is scripted: an OpenAI-compatible endpoint announced
 * as an LM Studio host. It produces an error the runtime mends by naming a tool that does not exist, a failed turn by
 * refusing the model call, and a paused compaction by refusing the summary requests. A turn that cannot save its memory is
 * made by taking write access from the agent's memory folder while its model call is held.
 *
 *   TAE-1  single agent: a mended error, then the application's tool; the binding stays ATTACHED, no RUN_FAILED
 *   TAE-2  single agent: a refused turn (FAILED, one RUN_FAILED); the next turn calls the tool and the binding is ATTACHED
 *          again, last error cleared, no second RUN_STARTED; it fails again (second RUN_FAILED) and recovers again
 *   TAE-3  team coordinator: as TAE-1
 *   TAE-4  team coordinator: as TAE-2
 *   TAE-5  team: one member fails while the other is in its turn; the other's tool call runs, the binding counts as
 *          ATTACHED again, one more RUN_FAILED
 *   TAE-6  team member: a turn cannot save its memory, with a message written meanwhile; each failed turn told once, with
 *          its card; the next message is answered, ATTACHED
 *   TAE-7  single agent: as TAE-6, without the message written meanwhile
 *   TAE-8  team member: compaction pauses (FAILED, one RUN_FAILED), is retried and pauses again (a second), then succeeds
 *
 * Prerequisite: a current build, `pnpm -C autobyteus-server-ts build`; without one the suite is skipped. No credentials, no
 * network. Linux and macOS; TAE-6 and TAE-7 are skipped for root, whom folder permissions do not stop.
 * Command (from the repository root, clean environment):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-runtime/application-tools-after-error.e2e.test.ts --no-watch
 */
import { spawn, type ChildProcess } from "node:child_process";
import { chmodSync, existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import fsp from "node:fs/promises";
import { createServer, type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { COMPACTION_SUMMARY_HEADINGS } from "autobyteus-ts/memory/compaction/compaction-summary-parser.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { isCompactionSummaryRequest } from "../../../helpers/compaction-summary-request.js";

type Rec = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const serverRoot = path.resolve(import.meta.dirname, "../../../..");
const enabled = process.platform !== "win32" && existsSync(path.join(serverRoot, "dist", "index.js"));
const MODEL_KEY = "tae-fixture";
const TOOL = "record_result";
const REFUSAL = "The scripted model refuses this turn.";
const PAUSED = "Compaction failed — send a message to retry";
const permissionsApply = process.getuid?.() !== 0;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const until = async <T>(check: () => T | Promise<T>, label: () => string, ms = 90_000): Promise<NonNullable<T>> => {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await check();
    if (value) return value as NonNullable<T>;
    if (Date.now() > deadline) throw new Error(`Timed out: ${label()}`);
    await wait(100);
  }
};
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part) => typeof part === "string" ? part : String((part as Rec)?.text ?? "")).join("") : "";

/**
 * The scripted model. The last `AFT:<what>#<id>` of the newest user message says what this turn does:
 * `mend` names a tool that does not exist, then calls the application's tool; `record` calls it; `hold` calls it once the
 * test releases the request; `refuse` is answered with HTTP 400, once (the runtime carries a failed turn's message into
 * the next one).
 */
const startScriptedModel = async () => {
  const requests: Rec[] = [];
  const refused = new Set<string>();
  const holding = new Map<string, () => void>();
  /** Compaction summary requests are answered with a summary, or refused while `down`. */
  const compaction = { down: false };
  const server: Server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: MODEL_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Rec;
    requests.push(body);
    const messages = (body.messages ?? []) as Rec[];
    const chunk = (part: Rec, finish: string | null) => ({ id: `tae-${requests.length}`, object: "chat.completion.chunk", created: 1,
      model: body.model, choices: [{ index: 0, delta: part, finish_reason: finish }] });
    const answer = (delta: Rec, finish: string) => {
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.end(`data: ${JSON.stringify(chunk(delta, null))}\n\ndata: ${JSON.stringify(chunk({}, finish))}\n\ndata: [DONE]\n\n`);
    };
    if (isCompactionSummaryRequest(messages.map((message) => ({ content: textOf(message.content) })))) {
      if (compaction.down) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { message: "The scripted compaction model is down." } }));
        return;
      }
      const summary = COMPACTION_SUMMARY_HEADINGS.map((heading) => `## ${heading}\n- Keep the run's requests.`).join("\n\n");
      answer({ role: "assistant", content: `<compaction_summary>\n${summary}\n</compaction_summary>` }, "stop");
      return;
    }
    const userAt = messages.map((message) => message.role).lastIndexOf("user");
    const directives = [...textOf(messages[userAt]?.content).matchAll(/AFT:(\w+)#([\w-]+)/g)]
      .filter((match) => !(match[1] === "refuse" && refused.has(match[2]!)));
    const [, what, id] = directives.at(-1) ?? [];
    const results = messages.slice(userAt + 1).filter((message) => message.role === "tool").length;
    if (what === "refuse") {
      refused.add(id!);
      res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: REFUSAL } }));
      return;
    }
    if (what === "hold" && results === 0) await new Promise<void>((resolve) => holding.set(id!, resolve));
    const record = { name: "call_tool", arguments: { name: TOOL, arguments: { note: id } } };
    const steps = what === "mend" ? [{ name: "no_such_tool", arguments: {} }, record] : what === "record" || what === "hold" ? [record] : [];
    const step = steps[results];
    const delta = step
      ? { role: "assistant", tool_calls: [{ index: 0, id: `call-${requests.length}`, type: "function",
        function: { name: step.name, arguments: JSON.stringify(step.arguments) } }] }
      : { role: "assistant", content: `done ${id}` };
    answer(delta, step ? "tool_calls" : "stop");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    origin: `http://127.0.0.1:${(server.address() as { port: number }).port}`,
    requests,
    holding,
    compaction,
    /** The tool messages the model was sent for the turn of `id`, from the newest request that holds them. */
    toolResultsOf(id: string): string[] {
      for (const body of [...requests].reverse()) {
        const messages = body.messages as Rec[];
        const userAt = messages.map((message) => message.role).lastIndexOf("user");
        if (!textOf(messages[userAt]?.content).includes(`#${id}`)) continue;
        return messages.slice(userAt + 1).filter((message) => message.role === "tool").map((message) => textOf(message.content));
      }
      return [];
    },
    close: () => { server.closeAllConnections(); return new Promise<void>((resolve) => server.close(() => resolve())); },
  };
};

/** The fixture application: one declared tool its backend answers, a single agent and a team of two that list it. */
const writeFixtureApplication = async (packageRoot: string): Promise<void> => {
  const app = path.join(packageRoot, "applications", "tae");
  const write = async (relative: string, content: string) => {
    await fsp.mkdir(path.dirname(path.join(app, relative)), { recursive: true });
    await fsp.writeFile(path.join(app, relative), content);
  };
  const agent = async (root: string, name: string) => {
    await write(`${root}/${name}/agent.md`, `---\nname: ${name}\ndescription: TAE ${name}\nrole: Assistant\n---\n\nFollow the request.\n`);
    await write(`${root}/${name}/agent-config.json`, JSON.stringify({ toolNames: [TOOL], skillNames: [], inputProcessorNames: [],
      llmResponseProcessorNames: [], toolExecutionResultProcessorNames: [], toolInvocationPreprocessorNames: [],
      lifecycleProcessorNames: [], defaultLaunchConfig: null }));
  };
  await write("ui/index.html", "<!doctype html><title>TAE</title>");
  await write("application.json", JSON.stringify({ manifestVersion: "5", id: "tae", name: "TAE",
    ui: { entryHtml: "ui/index.html", frontendSdkContractVersion: "7" }, backend: { bundleManifest: "backend/bundle.json" }, executionResourceSlots: [],
    agentTools: [{ name: TOOL, description: "Hand a result to the TAE application.",
      inputSchema: { type: "object", properties: { note: { type: "string", description: "The result." } }, required: ["note"] } }] }));
  await agent("agents", "solo");
  await write("agent-teams/pair/team.md", "---\nname: pair\ndescription: Two agents of the TAE application.\n---\nBoth hand results to the application.\n");
  await write("agent-teams/pair/team-config.json", JSON.stringify({ coordinatorMemberName: "lead",
    members: [{ memberName: "lead", ref: "lead", refScope: "team_local" }, { memberName: "helper", ref: "helper", refScope: "team_local" }],
    handoffs: [], avatarUrl: null, defaultLaunchConfig: null }));
  await agent("agent-teams/pair/agents", "lead");
  await agent("agent-teams/pair/agents", "helper");
  await write("backend/bundle.json", JSON.stringify({ contractVersion: "1", entryModule: "backend/entry.mjs", moduleFormat: "esm",
    distribution: "self-contained", targetRuntime: { engine: "node", semver: ">=22 <27" },
    sdkCompatibility: { backendDefinitionContractVersion: "7", frontendSdkContractVersion: "7" },
    supportedExposures: { queries: false, commands: true, routes: false, graphql: false, notifications: false, eventHandlers: false, webSockets: false } }));
  await write("backend/entry.mjs", `export default { definitionContractVersion: '7',
  agentToolHandlers: { ${TOOL}: async (input) => ({ content: [{ type: 'text', text: 'TAE result ' + input.note + ' stored' }] }) },
  commands: {
    startSolo: async (input, context) => context.agentExecution.startAgent({ launchRequestId: 'tae-solo',
      executionResourceRef: { source: 'bundle', kind: 'AGENT', localId: 'solo' }, launch: { kind: 'AGENT', runtimeKind: 'autobyteus',
      workspaceRootPath: input.workspace, llmModelIdentifier: input.model, autoExecuteTools: true } }),
    startPair: async (input, context) => context.agentExecution.startAgentTeam({ launchRequestId: 'tae-pair',
      executionResourceRef: { source: 'bundle', kind: 'AGENT_TEAM', localId: 'pair' }, launch: { kind: 'AGENT_TEAM', mode: 'preset',
      launchPreset: { runtimeKind: 'autobyteus', workspaceRootPath: input.workspace, llmModelIdentifier: input.model, autoExecuteTools: true } } }),
    say: async (input, context) => { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId,
      memberAddress: input.memberAddress }, input: { text: input.text } }); return true; },
    get: async (input, context) => context.agentExecution.get(input.bindingId),
  } };`);
};

describe.runIf(enabled)("an application's tools after an error, on a real node (autobyteus-97)", () => {
  const roots: string[] = [];
  let model: Awaited<ReturnType<typeof startScriptedModel>>;
  let child: ChildProcess | null = null;
  let logs = "";
  let data = "";
  let call: (name: string, input: Rec) => Promise<Rec>;
  let host = "";
  const bindingIds = { solo: "", pair: "" };

  /** The families the platform journalled for one binding, oldest first, from the application's platform database. */
  const journalOf = (bindingId: string): string[] => {
    const databases = (readdirSync(data, { recursive: true }) as string[]).filter((file) => path.basename(file) === "platform.sqlite");
    return databases.flatMap((file) => {
      const db = new DatabaseSync(path.join(data, file), { readOnly: true });
      try {
        db.exec("PRAGMA busy_timeout = 5000");
        const rows = db.prepare("select family, binding_json from __autobyteus_execution_event_journal order by journal_sequence").all() as Rec[];
        return rows.filter((row) => String(row.binding_json).includes(bindingId)).map((row) => String(row.family));
      } finally {
        db.close();
      }
    });
  };
  const bindingOf = async (bindingId: string) => {
    const binding = await call("get", { bindingId });
    return { status: binding.status as string, lastErrorMessage: binding.lastErrorMessage as string | null };
  };
  const bindingReads = async (bindingId: string, status: string) => {
    let last: Rec = {};
    return until(async () => { last = await bindingOf(bindingId); return last.status === status ? last : null; },
      () => `binding ${status}; last ${JSON.stringify(last)}; logs: ${logs.slice(-3000)}`);
  };
  const say = (bindingId: string, text: string, memberAddress: string | null = null) => call("say", { bindingId, memberAddress, text });
  /** The turn of `id` ran the application's handler, and its answer reached the model. */
  const stored = async (id: string) => {
    await until(() => model.toolResultsOf(id).some((result) => result.includes(`TAE result ${id} stored`)),
      () => `the tool result of ${id}; got ${JSON.stringify(model.toolResultsOf(id))}; logs: ${logs.slice(-3000)}`);
  };

  const attached = { status: "ATTACHED", lastErrorMessage: null };

  const mendedErrorThenTool = async (bindingId: string, id: string) => {
    await say(bindingId, `AFT:mend#${id}`);
    await stored(id);
    expect(model.toolResultsOf(id)[0], "the first call named no tool").toMatch(/^Error:.*no_such_tool/s);
    expect(await bindingOf(bindingId)).toEqual(attached);
    expect(journalOf(bindingId)).toEqual(["RUN_STARTED"]);
  };

  const failedTurnsThenTool = async (bindingId: string, id: string) => {
    for (const [round, families] of [[1, ["RUN_STARTED", "RUN_FAILED"]], [2, ["RUN_STARTED", "RUN_FAILED", "RUN_FAILED"]]] as const) {
      await say(bindingId, `AFT:refuse#${id}-${round}`);
      const failed = await bindingReads(bindingId, "FAILED");
      expect(journalOf(bindingId)).toEqual(families);
      console.log(`${id} round ${round}: after the refused turn ${JSON.stringify(failed)}; journal ${families.join(", ")}`);

      await say(bindingId, `AFT:record#${id}-ok${round}`);
      await stored(`${id}-ok${round}`);
      expect(await bindingReads(bindingId, "ATTACHED")).toEqual(attached);
      expect(journalOf(bindingId), "told the failure once, and no second RUN_STARTED").toEqual(families);
      console.log(`${id} round ${round}: after the next turn ATTACHED, the same journal`);
    }
  };

  const agentRunIdOf = async (bindingId: string, memberAddress: string | null): Promise<string> => {
    const { runtime } = await call("get", { bindingId });
    return memberAddress === null ? runtime.agentRunId : runtime.members.find((member: Rec) => member.memberAddress === memberAddress).agentRunId;
  };
  /** The application page's conversation of one agent. */
  const conversationOf = async (bindingId: string, memberAddress: string | null) => {
    const query = memberAddress === null ? "" : `?member=${encodeURIComponent(memberAddress)}`;
    const response = await fetch(`${host}/_autobyteus/agent-conversations/${encodeURIComponent(bindingId)}${query}`, { signal: AbortSignal.timeout(60_000) });
    const page = await response.json() as Rec;
    if (!response.ok) throw new Error(`conversation: ${JSON.stringify(page)}`);
    return page;
  };
  const failureCards = async (bindingId: string, memberAddress: string | null): Promise<string[]> =>
    ((await conversationOf(bindingId, memberAddress)).entries as Rec[]).filter((entry) => entry.kind === "TURN_FAILURE").map((entry) => String(entry.message));
  /** Makes the memory folder of one agent run refuse new and replaced files; returns what restores it. */
  const makeMemoryUnwritable = (agentRunId: string): (() => void) => {
    const folders = (readdirSync(data, { recursive: true }) as string[]).filter((file) => path.basename(file) === agentRunId)
      .map((file) => path.join(data, file)).filter((file) => statSync(file).isDirectory());
    expect(folders, `the memory folder of ${agentRunId}`).toHaveLength(1);
    const all = [folders[0]!, ...(readdirSync(folders[0]!, { recursive: true }) as string[]).map((file) => path.join(folders[0]!, file))
      .filter((file) => statSync(file).isDirectory())];
    const modes = all.map((folder) => [folder, statSync(folder).mode] as const);
    const restore = () => { for (const [folder, mode] of modes) chmodSync(folder, mode); };
    for (const folder of all) chmodSync(folder, 0o555);
    try {
      expect(() => writeFileSync(path.join(folders[0]!, "tae-probe"), ""), "the folder refuses a new file").toThrow(/EACCES|EPERM/);
    } catch (error) {
      restore();
      throw error;
    }
    return restore;
  };
  /**
   * A turn that cannot save what the model answered (the disk or folder refuses the write). A message written meanwhile
   * runs as its own turn while the folder still refuses, so it fails too. Each failed turn is told once; the next message
   * after the folder accepts writes again is answered.
   */
  const unwritableMemoryThenTool = async (bindingId: string, memberAddress: string | null, id: string, writtenMeanwhile: boolean) => {
    const before = journalOf(bindingId);
    const cards = (await failureCards(bindingId, memberAddress)).length;
    const failed = writtenMeanwhile ? ["RUN_FAILED", "RUN_FAILED"] : ["RUN_FAILED"];
    await say(bindingId, `AFT:hold#${id}`, memberAddress);
    const release = await until(() => model.holding.get(id), () => `the model call of ${id} is held`);
    const restore = makeMemoryUnwritable(await agentRunIdOf(bindingId, memberAddress));
    try {
      if (writtenMeanwhile) await say(bindingId, `AFT:record#${id}-meanwhile`, memberAddress);
      release();
      await until(() => journalOf(bindingId).length >= before.length + failed.length, () => `the RUN_FAILED of ${id}; logs: ${logs.slice(-3000)}`);
      await wait(1_000);
      expect(journalOf(bindingId), "one RUN_FAILED for each turn that failed").toEqual([...before, ...failed]);
      expect(await bindingOf(bindingId)).toEqual({ status: "FAILED", lastErrorMessage: expect.stringMatching(/EACCES|EPERM/) });
      const shown = (await failureCards(bindingId, memberAddress)).slice(cards);
      expect(shown, "one failure card for each turn that failed").toEqual(failed.map(() => expect.stringMatching(/EACCES|EPERM/)));
    } finally {
      restore();
    }
    await say(bindingId, `AFT:record#${id}-next`, memberAddress);
    await stored(`${id}-next`);
    expect(await bindingReads(bindingId, "ATTACHED")).toEqual(attached);
    expect(journalOf(bindingId), "nothing more is told").toEqual([...before, ...failed]);
    expect(await conversationOf(bindingId, memberAddress)).toMatchObject({ ended: false, working: false });
  };

  beforeAll(async () => {
    model = await startScriptedModel();
    const own = await fsp.realpath(await fsp.mkdtemp(path.join(os.tmpdir(), "tae-host-")));
    roots.push(own);
    const [dataDir, home, workspace, packageRoot] = ["data", "home", "workspace", "package"].map((dir) => path.join(own, dir));
    data = dataDir!;
    for (const dir of [data, home!, workspace!]) await fsp.mkdir(dir, { recursive: true });
    await fsp.writeFile(path.join(data, ".env"), `APP_ENV=test\nLMSTUDIO_HOSTS=${model.origin}\n`);
    await writeFixtureApplication(packageRoot!);
    const imported = (relative: string) => JSON.stringify(pathToFileURL(path.join(serverRoot, relative)).href);
    const entry = path.join(own, "host.mjs");
    await fsp.writeFile(entry, `import { startStandaloneApplicationHost } from ${imported("dist/index.js")};
import { getModelCatalogService } from ${imported("dist/llm-management/services/model-catalog-service.js")};
let host; try { host = await startStandaloneApplicationHost(${JSON.stringify({ packageRoot, localApplicationId: "tae", appDataDir: data, host: "127.0.0.1", port: 0 })});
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
    const started = await until(() => { if (child!.exitCode !== null) throw new Error(`host exited ${child!.exitCode}: ${logs.slice(-3000)}`); return ready; },
      () => `host ready; logs: ${logs.slice(-3000)}`, 120_000);
    expect(started.model, "the fixture model is in the LM Studio catalog").toBeTruthy();
    host = started.url;
    call = async (name, input) => {
      const response = await fetch(`${host}/_autobyteus/backend/commands/${name}`, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ input }), signal: AbortSignal.timeout(60_000) });
      const body = await response.json() as Rec;
      if (!response.ok) throw new Error(`${name}: ${JSON.stringify(body)}`);
      return body.result as Rec;
    };
    for (const [key, command] of [["solo", "startSolo"], ["pair", "startPair"]] as const) {
      bindingIds[key] = (await call(command, { model: started.model, workspace })).bindingId as string;
    }
  }, 300_000);

  afterAll(async () => {
    for (const release of model?.holding.values() ?? []) release();
    if (child && child.exitCode === null) {
      if (child.connected) child.send("close");
      await until(() => child!.exitCode !== null, () => "host closes", 30_000).catch(() => { child!.kill("SIGKILL"); });
    }
    await model?.close();
    for (const root of roots) await fsp.rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }, 120_000);

  it("TAE-1 single agent: after an error the runtime mends, the application's tool runs; ATTACHED, no RUN_FAILED (AC-002)", async () => {
    await mendedErrorThenTool(bindingIds.solo, "solo-mend");
  }, 180_000);

  it("TAE-2 single agent: after failed turns the application's tool runs and the binding is ATTACHED again (AC-004)", async () => {
    await failedTurnsThenTool(bindingIds.solo, "solo");
  }, 300_000);

  it("TAE-3 team: after an error the runtime mends, the application's tool runs; ATTACHED, no RUN_FAILED (AC-001)", async () => {
    await mendedErrorThenTool(bindingIds.pair, "pair-mend");
  }, 180_000);

  it("TAE-4 team: after failed turns the application's tool runs and the binding is ATTACHED again (AC-003)", async () => {
    await failedTurnsThenTool(bindingIds.pair, "pair");
  }, 300_000);

  it("TAE-5 team: one member fails while the other is in its turn; the other's tool runs and the run is attached again (AC-005)", async () => {
    const before = journalOf(bindingIds.pair);
    await say(bindingIds.pair, "AFT:hold#helper", "/helper");
    const release = await until(() => model.holding.get("helper"), () => "the helper's model call is held");
    await say(bindingIds.pair, "AFT:refuse#lead-alone");
    // `FAILED` lasts only until the next status event of the run, so the failure is read from the journal.
    await until(() => journalOf(bindingIds.pair).length > before.length, () => `the lead's RUN_FAILED; logs: ${logs.slice(-3000)}`);
    console.log(`TAE-5: RUN_FAILED journalled; while the helper's model call is held the binding reads ${JSON.stringify(await bindingOf(bindingIds.pair))}`);

    release();
    await stored("helper");

    expect(await bindingReads(bindingIds.pair, "ATTACHED")).toEqual(attached);
    expect(journalOf(bindingIds.pair), "one more RUN_FAILED and nothing else").toEqual([...before, "RUN_FAILED"]);
  }, 180_000);

  it.runIf(permissionsApply)("TAE-6 team: a member's turn cannot save its memory; told once, the next message is answered and the run is attached (AC-011)", async () => {
    await unwritableMemoryThenTool(bindingIds.pair, "/lead", "pair-disk", true);
  }, 240_000);

  it.runIf(permissionsApply)("TAE-7 single agent: a turn cannot save its memory; told once, the next message is answered and the run is attached (AC-011)", async () => {
    await unwritableMemoryThenTool(bindingIds.solo, null, "solo-disk", false);
  }, 240_000);

  it("TAE-8 team: a member's compaction pauses, is retried and pauses again, then succeeds; told for each pause, attached after (AC-010)", async () => {
    // History the compaction can summarize, then a message so large that its request no longer fits the model's window.
    for (const round of [1, 2, 3]) {
      await say(bindingIds.pair, `AFT:record#cmp-history${round} ${"context ".repeat(3_000)}`, "/helper");
      await stored(`cmp-history${round}`);
    }
    const before = journalOf(bindingIds.pair);
    const paused = async (pauses: number) => {
      await until(() => journalOf(bindingIds.pair).length >= before.length + pauses, () => `pause ${pauses}; journal ${journalOf(bindingIds.pair).join(", ")}; logs: ${logs.slice(-3000)}`);
      await wait(1_000);
      expect(journalOf(bindingIds.pair), "one RUN_FAILED for each pause").toEqual([...before, ...Array<string>(pauses).fill("RUN_FAILED")]);
      expect(await bindingOf(bindingIds.pair)).toEqual({ status: "FAILED", lastErrorMessage: PAUSED });
    };

    model.compaction.down = true;
    try {
      await say(bindingIds.pair, `AFT:record#cmp-big ${"z".repeat(80_000)}`, "/helper");
      await paused(1);
      await say(bindingIds.pair, "AFT:record#cmp-retry1", "/helper");
      await paused(2);
    } finally {
      model.compaction.down = false;
    }
    await say(bindingIds.pair, "AFT:record#cmp-retry2", "/helper");
    await stored("cmp-retry2");
    expect(await bindingReads(bindingIds.pair, "ATTACHED")).toEqual(attached);
    expect(journalOf(bindingIds.pair), "nothing more is told").toEqual([...before, "RUN_FAILED", "RUN_FAILED"]);
  }, 240_000);
});
