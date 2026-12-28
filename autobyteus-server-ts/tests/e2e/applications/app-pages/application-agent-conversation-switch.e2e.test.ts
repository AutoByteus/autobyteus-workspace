/**
 * Switching an app chat's runtime and model, and continuing its failed turn, through the BUILT Studio server
 * (autobyteus-844). The application is the configuration probe (its single agent, and its Team with a second member added
 * for SV-07) on Codex; only inference is scripted: Codex is the usage-limit app-server fake, and AutoByteus is a scripted OpenAI-compatible endpoint
 * announced as an LM Studio host with two models. The page routes and the backend's `switchModel`/`continueTurn` are both
 * used, as a page and an app backend use them.
 *
 *   SW-01 a usage limit fails the first turn: version 1 is today's page; version 2 adds the failure's facts (usage limit,
 *         reset time, continuable) and the conversation's model (the read's cost with the reset time is printed)
 *   SW-02 the picker's options: what can run now, without the failed model; refusals change nothing
 *   SW-03 the switch starts the new runtime under the same binding (autobyteus-98); a second pick before any message
 *         switches again
 *   SW-04 reopen, watch, continue: the agent gets the hand-over and the continue sentence once; the rows and facts after
 *   SW-05 WORKING: a switch while a turn runs changes nothing
 *   SW-06 a header switch taken back before any message switches back with a hand-over; one that stays reaches the next
 *         message
 *   SW-07 a new thinking level on the same model is a switch with no model change row
 *   SW-08 a stopped conversation: a pick taken back before the next message leaves no trace
 *   TM-01 a Team member: the switch posts nothing and the Team runs on; a second pick; continue; its events still arrive
 *   TM-01b a Team member: a pick taken back before the next message leaves no trace
 *   TM-02 an ended Team is restored for a member switch
 *   PH-01 a paired phone's application page reads the options, changes the model, reopens and continues (autobyteus-782)
 *   SV-01 a Save in Configure while the agent works stops it, switches it and tells it to go on (autobyteus-98)
 *   SV-02 a Save on a failed agent: it answers on the new model, the binding attached again, its open chat told
 *   SV-03 a Save on a Team with a failed member: the same for the member
 *   SV-05 two Saves before any message (A, B, C): C answers, with the hand-over
 *   SV-06 with the model server of a Team's shared default off, a member's pick is still saved, and the other
 *         conversation follows
 *   SV-07 a Save for one Team member switches only that member; a Save for the Team switches the other; a folder alone
 *         switches nothing; a working member is stopped, switched and told to go on; Reset switches both back
 *   SV-08 a Save stops a member that only has a Codex command in the background, and one in a turn, and tells each
 *         what happened
 *   SV-09 a conversation nobody has spoken in takes another model or runtime with no hand-over and no chat line
 *   SV-10 a Save onto a runtime that does not start ends a failed conversation, which says why when reopened and
 *         answers once a usable model is saved
 *   SV-11 a Team member saved onto a runtime that does not start refuses a message with the reason
 *   SV-12 a Save for one Team member leaves another member's turn running
 *   SV-13 a conversation whose program never answers the interrupt is not switched and is named; the other is switched,
 *         and a pick in that chat switches it later
 *
 * Run (in autobyteus-server-ts, after `pnpm build`):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" \
 *     pnpm exec vitest run tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { APPLICATION_AGENT_COMMUNICATION_PROTOCOL, encodeApplicationAgentTargetUrl } from "@autobyteus/application-sdk-contracts";
import {
  builtServerEntry,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../../fixtures/application-configuration/build-package.mjs";

type Json = Record<string, any>;
const ENABLED = fs.existsSync(builtServerEntry) && process.platform !== "win32";
const SERVER_DIR = path.resolve(__dirname, "../../../..");
const CODEX_FAKE = path.join(SERVER_DIR, "tests", "fixtures", "codex-usage-limit-app-server.mjs");
const CODEX_MODEL = "gpt-e2e";
const MODEL_KEYS = ["switch-first", "switch-second"] as const;
const RESET_AT = new Date(Math.ceil((Date.now() + 3 * 3_600_000) / 60_000) * 60_000).toISOString();
const CONTINUE = "Continue the task where it was left off.";
const HAND_OVER = /\[System: runtime hand-over\]/;
const GO_ON = "You were stopped because your agent runtime or model was being changed";
const TURN_CUT_OFF = "Your previous turn did not finish";
const TASKS_STOPPED = "If you started any background tasks, they were stopped.";
const CODEX = { runtimeKind: "codex_app_server", llmModelIdentifier: CODEX_MODEL };
const MEMBER = "/probe";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = 120_000): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) {
    try { last = await read(); if (accept(last)) return last; } catch { /* not yet */ }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${label}; last: ${JSON.stringify(last)?.slice(0, 1500)}`);
};
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part) => typeof part?.text === "string" ? part.text : "").join("\n") : JSON.stringify(content ?? "");

/** The scripted AutoByteus models: every chat request is kept; "SLOW" in the last user text answers after 8 s. */
class ScriptedModel {
  readonly requests: Array<{ model: string; all: string; lastUser: string }> = [];
  private server: Server | null = null;
  origin = "";
  async listen(): Promise<void> {
    this.server = createServer((req, res) => void this.handle(req, res));
    await new Promise<void>((resolve) => this.server!.listen(0, "127.0.0.1", resolve));
    const address = this.server.address();
    this.origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
  }
  async close(): Promise<void> { this.server?.closeAllConnections(); await new Promise<void>((resolve) => this.server ? this.server.close(() => resolve()) : resolve()); }
  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: MODEL_KEYS.map((key) => ({ key, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] })) }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Json;
    const messages = (body.messages ?? []) as Json[];
    const request = { model: String(body.model), all: messages.map((message) => textOf(message.content)).join("\n"),
      lastUser: textOf([...messages].reverse().find((message) => message.role === "user")?.content ?? "") };
    this.requests.push(request);
    if (request.lastUser.includes("SLOW")) await sleep(8_000);
    const chunk = (value: Json, finish: string | null) => ({ id: `s-${this.requests.length}`, object: "chat.completion.chunk", created: 1,
      model: request.model, choices: [{ index: 0, delta: value, finish_reason: finish }] });
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk({ role: "assistant", content: "OK from AutoByteus." }, null))}\n\ndata: ${JSON.stringify(chunk({}, "stop"))}\n\ndata: [DONE]\n\n`);
  }
}

/** The probe's backend with a watch of a conversation's events and the conversation's switch and continue. */
const WRAPPER = `import base from "./probe-entry-844.mjs";
const events = new Map();
const seen = (bindingId) => events.get(bindingId) ?? events.set(bindingId, []).get(bindingId);
export default {
  ...base,
  queries: {
    ...base.queries,
    watchProbe: async (input, context) => {
      const list = seen(input.bindingId);
      await context.agentExecution.subscribeEventStream({ bindingId: input.bindingId, memberAddress: input.memberAddress ?? null }, {
        onEvent: async (event) => { list.push(event.event); },
        onError: async (error) => { list.push({ type: "SUBSCRIPTION_ERROR", message: String(error?.message ?? error) }); },
        onClosed: async (close) => { list.push({ type: "SUBSCRIPTION_CLOSED", reason: close.reason }); },
      });
      return { watching: true };
    },
    probeEvents: async (input) => ({ events: seen(input.bindingId) }),
    getProbe: async (input, context) => ({ status: (await context.agentExecution.get(input.bindingId))?.status ?? null }),
    reopenProbe: async (input, context) => ({ status: (await context.agentExecution.reopen(input.bindingId)).status }),
    idleProbe: async (input, context) => ({ shutDown: (await context.agentExecution.shutDownIfIdle(input.bindingId)).shutDown }),
    sayProbe: async (input, context) => { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId,
      memberAddress: input.memberAddress }, input: { text: input.text } }); return { sent: true }; },
    switchProbe: async (input, context) => context.agentExecution.switchModel(input),
    continueProbe: async (input, context) => context.agentExecution.continueTurn(input),
  },
};
`;

const describeIf = ENABLED ? describe : describe.skip;
describeIf("An app chat switches runtime and model and continues its failed turn (built server, autobyteus-844)", () => {
  let server: Awaited<ReturnType<typeof startBuiltTestServer>>;
  let runtimeRoot = "";
  let applicationId = "";
  let first = "";
  let second = "";
  const model = new ScriptedModel();
  const folders: string[] = [];
  const folder = (label: string) => {
    const created = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `sw844-${label}-`)));
    folders.push(created);
    return created;
  };
  let codexState = "";
  let codexLog = "";
  const setCodex = (mode: "ok" | "limit", more: Json = {}) => fs.writeFileSync(codexState, JSON.stringify({ mode, ...more }));
  const gql = async (query: string, variables: Json = {}) => {
    const reply = await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await reply.json() as Json;
    if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
    return body.data as Json;
  };
  const rest = async (method: string, route: string, body?: unknown) => {
    const reply = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await reply.text();
    return { status: reply.status, body: text ? JSON.parse(text) : null };
  };
  const pagePath = async (): Promise<string> => (await rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`)).body.pagePath as string;
  const q = async (name: string, input: unknown) => {
    const answer = await rest("POST", `${await pagePath()}/backend/queries/${name}`, { input });
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    return answer.body.result as Json;
  };
  /** A page's conversation request: the read, its options, a switch or a Continue. */
  const page = async (bindingId: string, suffix: string, member: string | null, query: Record<string, string> = {}, body?: unknown) => {
    const search = new URLSearchParams({ ...(member ? { member } : {}), ...query }).toString();
    const answer = await rest(body === undefined ? "GET" : "POST",
      `${await pagePath()}/agent-conversations/${encodeURIComponent(bindingId)}${suffix}${search ? `?${search}` : ""}`, body);
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    return answer.body as Json;
  };
  const read = (bindingId: string, version: 1 | 2, member: string | null = null) =>
    page(bindingId, "", member, version === 2 ? { version: "2" } : {});
  const status = async (bindingId: string) => (await q("getProbe", { bindingId })).status as string;
  const events = async (bindingId: string): Promise<Json[]> => (await q("probeEvents", { bindingId })).events as Json[];
  const turnEnds = async (bindingId: string) => (await events(bindingId)).filter((event) => event.type === "TURN_COMPLETED").length;
  /** The stored record of an agent run, or of a Team run's one member (its launch and pending switch). */
  const storedLaunch = (runId: string): Json => {
    const found: string[] = [];
    const walk = (dir: string) => { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full); else if (entry.name === "run_metadata.json" && full.includes(runId)) found.push(full);
    } };
    walk(runtimeRoot);
    return JSON.parse(fs.readFileSync(found[0]!, "utf8")) as Json;
  };
  const codexTurns = (): Json[] => (fs.existsSync(codexLog) ? fs.readFileSync(codexLog, "utf8") : "").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json);
  const autobyteus = (llmModelIdentifier: string) => ({ runtimeKind: "autobyteus", llmModelIdentifier });
  const to = (llmModelIdentifier: string) => ({ ...autobyteus(llmModelIdentifier), llmConfig: null });
  const toCodex = { ...CODEX, llmConfig: null };
  const kinds = (entries: Json[]) => entries.map((entry) => entry.kind === "NOTICE" ? `NOTICE:${entry.notice}` : entry.kind);

  let home = "";
  /** Starts, or starts again, the server on this test's own data. */
  const startServer = async () => startBuiltTestServer({
    runtimeRoot,
    port: await reserveLoopbackPort(),
    timeoutMs: 240_000,
    environment: { HOME: home, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: model.origin,
      CODEX_APP_SERVER_COMMAND: CODEX_FAKE, CODEX_FAKE_STATE: codexState, CODEX_FAKE_LOG: codexLog, CODEX_FAKE_MODEL: CODEX_MODEL, CODEX_FAKE_RESET_AT: RESET_AT },
  });
  const ensureReady = async () => expect((await rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`)).status).toBe(200);
  /** Saves (`null`: resets) a slot's launch in Configure; answers what happened to the existing conversations. */
  const configure = async (slot: "probeAgent" | "probeTeam", launchOverride: Json | null): Promise<Json> => {
    const answer = await rest(launchOverride ? "PUT" : "DELETE",
      `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations/${slot}`, launchOverride ? { launchOverride } : undefined);
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    return answer.body.conversationSwitches as Json;
  };

  const chats: WebSocket[] = [];
  /** A conversation's chat as a page holds it: its own socket. Only a page is told that its conversation was switched. */
  const openChat = async (bindingId: string, member: string | null = null) => {
    const target = encodeApplicationAgentTargetUrl({ bindingId, memberAddress: member as never });
    const socket = new WebSocket(`${server.serverUrl.replace("http", "ws")}/ws${await pagePath()}/agent-communication${target}`);
    chats.push(socket);
    const frames: Json[] = [];
    socket.on("message", (data) => frames.push(JSON.parse(String(data)) as Json));
    socket.on("error", () => undefined);
    await waitUntil("the chat to be ready", () => frames, (all) => all.some((frame) => frame.type === "READY"), 30_000);
    return {
      turnEnds: () => frames.filter((frame) => frame.type === "EVENT" && frame.event.event.type === "TURN_COMPLETED").length,
      /** Sends a message as the page does; answers the node's acceptance or refusal of it. */
      send: async (text: string) => {
        const requestId = `input-${randomBytes(6).toString("hex")}`;
        socket.send(JSON.stringify({ protocol: APPLICATION_AGENT_COMMUNICATION_PROTOCOL, type: "INPUT", requestId, input: { text } }));
        return (await waitUntil(`the answer to '${text}'`, () => frames.find((frame) => frame.requestId === requestId),
          (found) => found !== undefined, 90_000))!;
      },
    };
  };

  beforeAll(async () => {
    await model.listen();
    home = folder("home");
    const state = folder("codex");
    codexState = path.join(state, "codex-state.json");
    codexLog = path.join(state, "codex-turns.jsonl");
    setCodex("limit");
    runtimeRoot = path.join(testRuntimeRoot, `sw844-${Date.now()}`);
    server = await startServer();
    const models = (await gql(`mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`))
      .reloadProviderModelCatalog.llmModels.map((entry: Json) => entry.modelIdentifier as string);
    [first, second] = MODEL_KEYS.map((key) => models.find((id: string) => id.startsWith(key)) ?? "");
    expect([first, second], models.join(", ")).toEqual([expect.stringContaining(MODEL_KEYS[0]), expect.stringContaining(MODEL_KEYS[1])]);
    const built = buildConfigurationProbePackage({ destination: path.join(folder("pkg"), "package"), applicationId: CONFIGURATION_PROBE_APPLICATION_ID, agent: true, runtimeKind: "codex_app_server", model: CODEX_MODEL });
    // A second member, after the first, so that the member the other cases use stays first.
    const teamRoot = path.join(built.applicationRoot, "agent-teams", "probe-team");
    const teamConfig = JSON.parse(fs.readFileSync(path.join(teamRoot, "team-config.json"), "utf8")) as Json;
    teamConfig.members.push({ memberName: "helper", ref: "helper", refScope: "team_local" });
    fs.writeFileSync(path.join(teamRoot, "team-config.json"), JSON.stringify(teamConfig));
    fs.cpSync(path.join(teamRoot, "agents", "probe"), path.join(teamRoot, "agents", "helper"), { recursive: true });
    const helper = path.join(teamRoot, "agents", "helper", "agent.md");
    fs.writeFileSync(helper, fs.readFileSync(helper, "utf8").replace(/^name: .*$/m, "name: Helper Agent"));
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "probe-entry-844.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), WRAPPER);
    await gql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`, { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    applicationId = ((await gql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
      .find((application) => application.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id as string;
    await ensureReady();
  }, 420_000);

  afterAll(async () => {
    for (const chat of chats.splice(0)) chat.terminate();
    if (server?.child.exitCode === null) await server.stop().catch(() => server.child.kill("SIGKILL"));
    await model.close();
    if (runtimeRoot) await removeOwnedTestRuntime(runtimeRoot);
    for (const created of folders) fs.rmSync(created, { recursive: true, force: true });
  }, 120_000);

  describe("an agent conversation", () => {
    let bindingId = "";
    let agentRunId = "";
    let failedTurnId = "";

    it("SW-01: the usage limit fails the first turn; version 1 is today's page, version 2 carries the switching facts", async () => {
      ({ bindingId, agentRunId } = await q("launchProbeAgentRun", { launchRequestId: `sw844-${randomBytes(4).toString("hex")}`, text: "FIRST find leads" }) as { bindingId: string; agentRunId: string });
      await waitUntil("the first turn to fail", () => status(bindingId), (value) => value === "FAILED");
      const timed = async (version: 1 | 2) => { const at = performance.now(); const answer = await read(bindingId, version); return { answer, ms: Math.round(performance.now() - at) }; };
      const [v1, v2, v1Again, v2Again] = [await timed(1), await timed(2), await timed(1), await timed(2)];
      console.info(`SW-01 page read with an open usage-limit failure: version 1 ${v1.ms} ms then ${v1Again.ms} ms, version 2 ${v2.ms} ms then ${v2Again.ms} ms`);
      expect(v1.answer.version).toBeUndefined();
      expect(v1.answer.model).toBeUndefined();
      expect(kinds(v1.answer.entries)).toEqual(["USER_MESSAGE", "TURN_FAILURE"]);
      expect(Object.keys(v1.answer.entries[1]).sort()).toEqual(["at", "entryId", "kind", "message", "turnId"]);
      expect(v2.answer.version).toBe(2);
      expect(v2.answer.model).toEqual({ ...CODEX, llmConfig: v2.answer.model.llmConfig, runtimeName: "Codex App Server", modelName: "GPT E2E (default reasoning: medium)" });
      const failure = (v2.answer.entries as Json[]).find((entry) => entry.kind === "TURN_FAILURE")!;
      expect(failure.failure).toEqual({ ...CODEX, runtimeName: "Codex App Server", usageLimit: true, resetsAt: RESET_AT, continuable: true });
      failedTurnId = failure.turnId as string;
    }, 300_000);

    it("SW-02: the options leave out what cannot run and the failed model; a refused switch changes nothing", async () => {
      const options = await page(bindingId, "/switch-options", null, { turn: failedTurnId });
      const offered = (options.models as Json[]).map((entry) => entry.llmModelIdentifier);
      expect(offered).toEqual(expect.arrayContaining([first, second]));
      expect(offered).not.toContain(CODEX_MODEL);
      expect((options.models as Json[]).find((entry) => entry.llmModelIdentifier === first))
        .toEqual(expect.objectContaining({ runtimeKind: "autobyteus", runtimeName: "AutoByteus", providerName: expect.any(String), modelName: expect.any(String) }));
      if (options.suggested) expect(offered).toContain(options.suggested.llmModelIdentifier);
      console.info(`SW-02 suggested for the failure: ${JSON.stringify(options.suggested)}`);

      await expect(q("switchProbe", { address: { bindingId, memberAddress: null }, from: { ...CODEX, llmModelIdentifier: "not-this-model" }, to: to(first), turnId: failedTurnId }))
        .resolves.toEqual({ outcome: "ALREADY_SWITCHED", reason: null });
      const refused = await page(bindingId, "/model", null, {}, { from: CODEX, to: to("no-such-model"), turnId: failedTurnId });
      expect(refused).toEqual({ outcome: "REFUSED", reason: expect.stringContaining("no-such-model") });
      expect(await status(bindingId)).toBe("FAILED");
      expect(storedLaunch(agentRunId).runtimeKind).toBe("codex_app_server");
    }, 120_000);

    it("SW-03: the switch starts the new runtime under the same binding (autobyteus-98); a second pick before any message switches again", async () => {
      const address = { bindingId, memberAddress: null };
      await expect(q("switchProbe", { address, from: CODEX, to: to(first), turnId: failedTurnId })).resolves.toEqual({ outcome: "SWITCHED", reason: null });
      // The FAILED binding is observed again with the new runtime; the app is told of no end.
      await waitUntil("the binding to be attached again", () => status(bindingId), (value) => value === "ATTACHED", 30_000);
      expect(storedLaunch(agentRunId)).toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: first });
      expect(storedLaunch(agentRunId).pendingRuntimeSwitch ?? null).toBeNull();
      // Another device that still shows Codex is told so.
      await expect(q("switchProbe", { address, from: CODEX, to: to(second), turnId: null })).resolves.toEqual({ outcome: "ALREADY_SWITCHED", reason: null });
      await expect(page(bindingId, "/model", null, {}, { from: autobyteus(first), to: to(second), turnId: null }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });
      expect(storedLaunch(agentRunId)).toMatchObject({ llmModelIdentifier: second });
      expect((await read(bindingId, 2)).model).toMatchObject(autobyteus(second));
    }, 120_000);

    it("SW-04: reopen, watch, continue: the agent gets the hand-over and the continue sentence once, on the second pick", async () => {
      await expect(q("reopenProbe", { bindingId })).resolves.toEqual({ status: "ATTACHED" });
      await q("watchProbe", { bindingId });
      await expect(page(bindingId, "/continue", null, {}, { turnId: failedTurnId })).resolves.toEqual({ outcome: "ACCEPTED", reason: null });
      await waitUntil("the continue turn's end", () => turnEnds(bindingId), (ended) => ended === 1);
      await expect(q("continueProbe", { address: { bindingId, memberAddress: null }, turnId: failedTurnId }))
        .resolves.toEqual({ outcome: "ALREADY_CONTINUED", reason: null });
      await expect(q("switchProbe", { address: { bindingId, memberAddress: null }, from: autobyteus(second), to: to(first), turnId: failedTurnId }))
        .resolves.toEqual({ outcome: "ALREADY_CONTINUED", reason: null });
      const continued = model.requests.filter((request) => request.lastUser.includes(CONTINUE));
      expect(continued).toHaveLength(1);
      expect(second.startsWith(continued[0]!.model)).toBe(true);
      expect(continued[0]!.all).toMatch(HAND_OVER);
      expect(model.requests.filter((request) => request.lastUser.includes("FIRST find leads")), "the question is not resent").toHaveLength(0);
      expect(kinds((await read(bindingId, 1)).entries)).toEqual(["USER_MESSAGE", "TURN_FAILURE", "AGENT_TEXT"]);
      const after = await read(bindingId, 2);
      // Each of SW-03's two switches took effect at once, so each left its row (autobyteus-98).
      expect(kinds(after.entries)).toEqual(["USER_MESSAGE", "TURN_FAILURE", "NOTICE:MODEL_CHANGED", "NOTICE:MODEL_CHANGED", "NOTICE:CONTINUED", "AGENT_TEXT"]);
      expect(after.entries[1].failure).toMatchObject({ continuable: false, resetsAt: null });
      expect(after.entries[2].text).toBe(`Agent runtime changed from Codex App Server (${CODEX_MODEL}) to AutoByteus (${first}).`);
      expect(after.entries[3].text).toContain(second);
      expect(after.entries[4].text).toBe("");
      expect(after.model).toMatchObject({ ...autobyteus(second), runtimeName: "AutoByteus", modelName: expect.any(String) });
    }, 300_000);

    it("SW-05: a switch while a turn runs is WORKING and changes nothing", async () => {
      await q("sendProbeInput", { bindingId, text: "SLOW please" });
      await waitUntil("the slow turn to run", async () => (await read(bindingId, 1)).working, (working) => working === true, 30_000);
      await expect(page(bindingId, "/model", null, {}, { from: autobyteus(second), to: toCodex, turnId: null }))
        .resolves.toEqual({ outcome: "WORKING", reason: null });
      expect(await status(bindingId)).toBe("ATTACHED");
      expect(storedLaunch(agentRunId).llmModelIdentifier).toBe(second);
      await waitUntil("the slow turn to end", () => turnEnds(bindingId), (ended) => ended === 2, 60_000);
    }, 120_000);

    it("SW-06: a header switch taken back before any message switches back with a hand-over; one that stays reaches the next message", async () => {
      setCodex("ok");
      const address = { bindingId, memberAddress: null };
      const offered = (await page(bindingId, "/switch-options", null)).models.map((entry: Json) => entry.llmModelIdentifier);
      expect(offered).toEqual(expect.arrayContaining([CODEX_MODEL, first, second]));

      await expect(q("switchProbe", { address, from: autobyteus(second), to: toCodex, turnId: null })).resolves.toEqual({ outcome: "SWITCHED", reason: null });
      expect(await status(bindingId)).toBe("ATTACHED");
      await expect(q("switchProbe", { address, from: CODEX, to: to(second), turnId: null })).resolves.toEqual({ outcome: "SWITCHED", reason: null });
      expect(storedLaunch(agentRunId).pendingRuntimeSwitch ?? null).toBeNull();
      await q("reopenProbe", { bindingId });
      await q("watchProbe", { bindingId });
      const seen = await turnEnds(bindingId);
      await q("sendProbeInput", { bindingId, text: "BACK after taking it back" });
      await waitUntil("the message on the model taken back to", () => turnEnds(bindingId), (ended) => ended > seen);
      expect(model.requests.at(-1)!.lastUser).toMatch(HAND_OVER);
      const rows = async () => kinds((await read(bindingId, 2)).entries).filter((kind) => kind === "NOTICE:MODEL_CHANGED").length;
      expect(await rows()).toBe(4);

      await expect(page(bindingId, "/model", null, {}, { from: autobyteus(second), to: toCodex, turnId: null }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });
      await q("reopenProbe", { bindingId });
      const before = codexTurns().length;
      await q("sendProbeInput", { bindingId, text: "AFTER the header switch" });
      const turns = await waitUntil("the message on Codex", codexTurns, (all) => all.length > before);
      expect(turns.at(-1)!.text).toMatch(/runtime hand-over/);
      expect(turns.at(-1)!.text).toContain("AFTER the header switch");
      const after = await waitUntil("the fifth model change row", () => read(bindingId, 2),
        (answer) => kinds(answer.entries).filter((kind) => kind === "NOTICE:MODEL_CHANGED").length === 5);
      expect(after.model).toMatchObject(CODEX);
    }, 300_000);

    it("SW-07: a new thinking level on the same model is a switch too, with no model change row", async () => {
      await waitUntil("the Codex turn to end", async () => (await read(bindingId, 1)).working, (working) => working === false, 30_000);
      const options = (await page(bindingId, "/switch-options", null)).models as Json[];
      expect(options.find((entry) => entry.llmModelIdentifier === CODEX_MODEL)!.settings.map((setting: Json) => setting.name)).toContain("reasoning_effort");
      await expect(page(bindingId, "/model", null, {}, { from: CODEX, to: { ...CODEX, llmConfig: { reasoning_effort: "high" } }, turnId: null }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });
      const after = await read(bindingId, 2);
      expect(after.model).toMatchObject({ ...CODEX, llmConfig: { reasoning_effort: "high" } });
      expect(kinds(after.entries).filter((kind) => kind === "NOTICE:MODEL_CHANGED")).toHaveLength(5);
    }, 300_000);

    it("SW-08: a stopped conversation's pick waits for the next message: taken back before it, it leaves no trace", async () => {
      await waitUntil("the Codex turn to end", async () => (await read(bindingId, 1)).working, (working) => working === false, 30_000);
      const rows = async () => kinds((await read(bindingId, 2)).entries).filter((kind) => kind === "NOTICE:MODEL_CHANGED").length;
      const before = await rows();
      const onCodex = { ...CODEX, llmConfig: { reasoning_effort: "high" } };
      await expect(q("idleProbe", { bindingId })).resolves.toEqual({ shutDown: true });
      expect(await status(bindingId)).toBe("TERMINATED");
      const address = { bindingId, memberAddress: null };
      await expect(q("switchProbe", { address, from: CODEX, to: to(first), turnId: null })).resolves.toEqual({ outcome: "SWITCHED", reason: null });
      await expect(q("switchProbe", { address, from: autobyteus(first), to: onCodex, turnId: null })).resolves.toEqual({ outcome: "SWITCHED", reason: null });
      expect(storedLaunch(agentRunId).pendingRuntimeSwitch ?? null).toBeNull();
      await q("reopenProbe", { bindingId });
      await q("watchProbe", { bindingId });
      const turns = codexTurns().length;
      await q("sendProbeInput", { bindingId, text: "STILL on Codex" });
      const all = await waitUntil("the message on Codex", codexTurns, (entries) => entries.length > turns);
      expect(all.at(-1)!.text).toContain("STILL on Codex");
      expect(all.at(-1)!.text).not.toMatch(/runtime hand-over/);
      expect(await rows()).toBe(before);
    }, 300_000);
  });

  describe("a Team member's conversation", () => {
    let bindingId = "";
    let teamRunId = "";
    let failedTurnId = "";

    it("TM-01: the member switches without a notice while the Team runs on, then continues; its events still arrive", async () => {
      setCodex("limit");
      ({ bindingId, teamRunId } = await q("launchProbeRun", { launchRequestId: `sw844-team-${randomBytes(4).toString("hex")}`, text: "TEAM find leads" }) as { bindingId: string; teamRunId: string });
      // Watched before any switch, as an open chat is.
      await q("watchProbe", { bindingId, memberAddress: MEMBER });
      const failed = await waitUntil("the member's turn to fail", () => read(bindingId, 2, MEMBER),
        (answer) => (answer.entries as Json[]).some((entry) => entry.kind === "TURN_FAILURE" && entry.failure.continuable));
      const failure = (failed.entries as Json[]).find((entry) => entry.kind === "TURN_FAILURE")!;
      expect(failure.failure).toMatchObject({ ...CODEX, usageLimit: true, resetsAt: RESET_AT });
      expect(failed.model).toMatchObject(CODEX);
      failedTurnId = failure.turnId as string;

      const requests = model.requests.length;
      await expect(page(bindingId, "/model", MEMBER, {}, { from: CODEX, to: to(first), turnId: failedTurnId }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });
      await expect(page(bindingId, "/model", MEMBER, {}, { from: CODEX, to: to(second), turnId: null }))
        .resolves.toEqual({ outcome: "ALREADY_SWITCHED", reason: null });
      await expect(page(bindingId, "/model", MEMBER, {}, { from: autobyteus(first), to: to(second), turnId: null }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });
      expect((await read(bindingId, 2, MEMBER)).model).toMatchObject(autobyteus(second));
      expect(model.requests.length, "nothing is posted by a switch").toBe(requests);
      // The end state of a Team: it runs on.
      expect(await status(bindingId)).not.toBe("TERMINATED");

      const seen = await turnEnds(bindingId);
      await expect(page(bindingId, "/continue", MEMBER, {}, { turnId: failedTurnId })).resolves.toEqual({ outcome: "ACCEPTED", reason: null });
      await waitUntil("the continue turn's events to reach the app", () => turnEnds(bindingId), (ended) => ended > seen);
      const continued = model.requests.slice(requests);
      expect(continued).toHaveLength(1);
      expect(second.startsWith(continued[0]!.model)).toBe(true);
      expect(continued[0]!.all).toMatch(HAND_OVER);
      expect(continued[0]!.lastUser).toContain(CONTINUE);
      const after = await read(bindingId, 2, MEMBER);
      expect(kinds(after.entries)).toEqual(["USER_MESSAGE", "TURN_FAILURE", "NOTICE:MODEL_CHANGED", "NOTICE:CONTINUED", "AGENT_TEXT"]);
      expect(after.entries[1].failure.continuable).toBe(false);
    }, 300_000);

    it("TM-01b: a member's pick waits for its next message: taken back before it, it leaves no trace", async () => {
      setCodex("ok");
      const say = async (text: string) => {
        const requests = model.requests.length;
        const seen = await turnEnds(bindingId);
        await q("sendProbeInput", { bindingId, text });
        await waitUntil(`the answer to '${text}'`, () => turnEnds(bindingId), (ended) => ended > seen);
        return model.requests.slice(requests).map((request) => request.lastUser);
      };
      const rows = async () => kinds((await read(bindingId, 2, MEMBER)).entries).filter((kind) => kind === "NOTICE:MODEL_CHANGED").length;
      const before = await rows();
      await expect(page(bindingId, "/model", MEMBER, {}, { from: autobyteus(second), to: toCodex, turnId: null }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });
      await expect(page(bindingId, "/model", MEMBER, {}, { from: CODEX, to: to(second), turnId: null }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });
      const sent = await say("MEMBER after taking it back");
      expect(sent).toEqual([expect.stringContaining("MEMBER after taking it back")]);
      expect(sent[0]).not.toMatch(HAND_OVER);
      expect(await rows()).toBe(before);
    }, 300_000);

    it("TM-02: an ended Team is restored for a member switch, and ends by the app's usual idle shutdown", async () => {
      setCodex("ok");
      await waitUntil("the Team to be quiet", async () => (await q("idleProbe", { bindingId })).shutDown, (shutDown) => shutDown === true);
      expect(await status(bindingId)).toBe("TERMINATED");
      await expect(page(bindingId, "/model", MEMBER, {}, { from: autobyteus(second), to: toCodex, turnId: null }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });
      expect(await status(bindingId)).toBe("ATTACHED");
      expect((await read(bindingId, 2, MEMBER)).model).toMatchObject(CODEX);
      expect(teamRunId).toBeTruthy();
      await waitUntil("the Team to end again", async () => (await q("idleProbe", { bindingId })).shutDown, (shutDown) => shutDown === true);
    }, 300_000);
  });

  describe("a paired phone's application page", () => {
    it("PH-01: it reads what it can switch to, changes the model, reopens and continues the failed turn", async () => {
      setCodex("limit");
      // The picks above are saved in Configure (autobyteus-98): back to the application's own runtime for a new conversation.
      const reset = await rest("DELETE", `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations/probeAgent`);
      expect(reset.status, JSON.stringify(reset.body)).toBe(200);
      expect(reset.body.conversationSwitches.notSwitched).toEqual([]);
      const { bindingId, agentRunId } = await q("launchProbeAgentRun", { launchRequestId: `sw844-${randomBytes(4).toString("hex")}`, text: "PHONE find leads" }) as { bindingId: string; agentRunId: string };
      await waitUntil("the first turn to fail", () => status(bindingId), (value) => value === "FAILED");

      // A paired phone, as the phone app pairs (node access NA-2).
      expect((await rest("PUT", "/remote-access/settings", { phoneAccessEnabled: true })).status).toBe(200);
      const session = (await rest("POST", "/remote-access/pairing-sessions", { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "Switch" })).body as Json;
      const exchange = await rest("POST", "/remote-access/pairing-exchanges", { pairingCode: session.payload.pairingCode, serverBaseUrl: String(session.mobileUrl).split("?", 1)[0], deviceName: "Switch Phone" });
      const credential = exchange.body.credential as string;
      expect(credential).toMatch(/^mra_/);

      // As the phone opens an application: it asks for the page with its credential and gets a page path carrying its own
      // pass; the page's requests have no other credential (the test attaches none to such a path).
      const descriptor = await fetch(`${server.serverUrl}/rest/applications/${encodeURIComponent(applicationId)}/page`, { headers: { authorization: `Bearer ${credential}` } });
      const phonePath = ((await descriptor.json()) as Json).pagePath as string;
      expect(phonePath).toContain("/pp.");
      const phonePage = async (suffix: string, query: Record<string, string> = {}, body?: unknown, method = body === undefined ? "GET" : "POST") => {
        const search = new URLSearchParams(query).toString();
        const answer = await rest(method, `${phonePath}/agent-conversations/${encodeURIComponent(bindingId)}${suffix}${search ? `?${search}` : ""}`, body);
        expect(answer.status, `${suffix} ${JSON.stringify(answer.body)}`).toBe(200);
        return answer.body as Json;
      };

      const failure = ((await phonePage("", { version: "2" })).entries as Json[]).find((entry) => entry.kind === "TURN_FAILURE")!;
      const turnId = failure.turnId as string;
      const offered = ((await phonePage("/switch-options", { turn: turnId })).models as Json[]).map((entry) => entry.llmModelIdentifier);
      expect(offered).toEqual(expect.arrayContaining([first, second]));

      await expect(phonePage("/model", {}, { from: CODEX, to: to(first), turnId })).resolves.toEqual({ outcome: "SWITCHED", reason: null });
      expect(storedLaunch(agentRunId)).toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: first });
      expect((await phonePage("", { version: "2" })).model).toMatchObject(autobyteus(first));

      await expect(phonePage("/reopen", {}, undefined, "POST")).resolves.toEqual({ status: "ATTACHED" });
      await q("watchProbe", { bindingId });
      const requests = model.requests.length;
      await expect(phonePage("/continue", {}, { turnId })).resolves.toEqual({ outcome: "ACCEPTED", reason: null });
      await waitUntil("the continue turn's end", () => turnEnds(bindingId), (ended) => ended === 1);
      const continued = model.requests.slice(requests);
      expect(continued).toHaveLength(1);
      expect(first.startsWith(continued[0]!.model)).toBe(true);
      expect(continued[0]!.lastUser).toContain(CONTINUE);
    }, 300_000);
  });

  describe("a Save in Configure reaches the conversations already there (autobyteus-98)", () => {
    const agentLaunch = (llmModelIdentifier: string) => ({ kind: "AGENT", ...to(llmModelIdentifier) });
    const teamLaunch = (llmModelIdentifier: string) => ({ kind: "AGENT_TEAM", defaults: to(llmModelIdentifier), memberProfiles: [] });
    const launchAgent = async (text: string) => await q("launchProbeAgentRun",
      { launchRequestId: `sv98-${randomBytes(4).toString("hex")}`, text }) as { bindingId: string; agentRunId: string };
    const modelChanges = async (bindingId: string, member: string | null = null) =>
      kinds((await read(bindingId, 2, member)).entries).filter((kind) => kind === "NOTICE:MODEL_CHANGED").length;
    /** Sends a message and returns the request that answered it: its model and everything the agent was given. */
    const answer = async (bindingId: string, text: string) => {
      await q("sendProbeInput", { bindingId, text });
      return (await waitUntil(`the request for '${text}'`, () => model.requests.find((entry) => entry.lastUser.includes(text)),
        (found) => found !== undefined, 60_000))!;
    };
    /** A new agent conversation on `first` that is in the middle of a turn, its chat open. */
    const workingAgent = async (label: string) => {
      await configure("probeAgent", agentLaunch(first));
      const run = await launchAgent(`${label} find leads`);
      await waitUntil("the first answer", () => model.requests.some((entry) => entry.lastUser.includes(`${label} find leads`)), Boolean, 60_000);
      await waitUntil("the first turn to end", async () => (await read(run.bindingId, 1)).working, (working) => working === false, 30_000);
      const chat = await openChat(run.bindingId);
      await q("sendProbeInput", { bindingId: run.bindingId, text: `${label} SLOW please` });
      await waitUntil("the slow turn to run", async () => (await read(run.bindingId, 1)).working, (working) => working === true, 30_000);
      return { ...run, chat };
    };

    /** The requests in which an agent that a Save stopped was told to go on. */
    const toldToGoOn = () => model.requests.filter((entry) => entry.lastUser.includes(GO_ON));

    it("SV-01: a Save while the agent works stops it, switches it and tells it to go on (AC-001, AC-002)", async () => {
      const { bindingId, agentRunId, chat } = await workingAgent("SV01");
      const before = toldToGoOn().length;

      const saved = await configure("probeAgent", agentLaunch(second));

      expect(saved.notStarted).toEqual([]);
      expect(saved.notSwitched).toEqual([]);
      expect(saved.switched).toBeGreaterThanOrEqual(1);
      expect(storedLaunch(agentRunId).llmModelIdentifier).toBe(second);
      const goOn = (await waitUntil("the stopped agent to be told to go on", () => toldToGoOn()[before], (found) => found !== undefined, 60_000))!;
      expect(second.startsWith(goOn.model)).toBe(true);
      expect(goOn.all).toMatch(HAND_OVER);
      expect(goOn.lastUser).toContain(TURN_CUT_OFF);
      // The open chat is told: that the conversation changed, then the end of the turn that goes on.
      await waitUntil("the open chat to be told", () => chat.turnEnds(), (ends) => ends >= 2, 60_000);
      expect(await status(bindingId)).toBe("ATTACHED");
      expect((await read(bindingId, 2)).model).toMatchObject(autobyteus(second));
      expect(await modelChanges(bindingId)).toBe(1);
    }, 300_000);

    it("SV-02: a Save on a failed agent: it answers on the new model, its binding attached again and its open chat told", async () => {
      setCodex("ok");
      await configure("probeAgent", null);
      const { bindingId, agentRunId } = await launchAgent("SV02 find leads");
      await waitUntil("the first turn to run", () => codexTurns().some((turn) => String(turn.text).includes("SV02 find leads")), Boolean, 60_000);
      await waitUntil("the first turn to end", async () => (await read(bindingId, 1)).working, (working) => working === false, 30_000);
      const before = await openChat(bindingId);
      setCodex("limit");
      await q("sendProbeInput", { bindingId, text: "SV02 once more" });
      await waitUntil("the turn to fail", () => status(bindingId), (value) => value === "FAILED");
      const after = await openChat(bindingId);
      await sleep(1_000); // whatever the failed turn still sends arrives before the Save
      const ends = [before.turnEnds(), after.turnEnds()];

      const saved = await configure("probeAgent", agentLaunch(first));

      expect(saved.notSwitched).toEqual([]);
      expect(saved.switched).toBeGreaterThanOrEqual(1);
      expect(storedLaunch(agentRunId)).toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: first });
      // Attached again, and not ended on the way: a run the app was told had ended would read TERMINATED.
      expect(await status(bindingId)).toBe("ATTACHED");
      await waitUntil("both open chats to be told", () => [before.turnEnds(), after.turnEnds()],
        (now) => now[0]! > ends[0]! && now[1]! > ends[1]!, 30_000);
      expect((await read(bindingId, 2)).model).toMatchObject(autobyteus(first));
      expect(await modelChanges(bindingId)).toBe(1);
      expect(first.startsWith((await answer(bindingId, "SV02 after the Save")).model)).toBe(true);
    }, 300_000);

    it("SV-03: a Save on a Team with a failed member: the member answers on the new model, the binding attached again", async () => {
      setCodex("limit");
      await configure("probeTeam", null);
      const { bindingId } = await q("launchProbeRun", { launchRequestId: `sv98-team-${randomBytes(4).toString("hex")}`, text: "SV03 find leads" }) as { bindingId: string };
      await waitUntil("the member's turn to fail", () => status(bindingId), (value) => value === "FAILED");
      const chat = await openChat(bindingId, MEMBER);
      const ends = chat.turnEnds();

      const saved = await configure("probeTeam", teamLaunch(first));

      expect(saved.notSwitched).toEqual([]);
      expect(saved.switched).toBeGreaterThanOrEqual(1);
      expect(await status(bindingId)).toBe("ATTACHED");
      await waitUntil("the member's open chat to be told", () => chat.turnEnds(), (now) => now > ends, 30_000);
      expect((await read(bindingId, 2, MEMBER)).model).toMatchObject(autobyteus(first));
      expect(first.startsWith((await answer(bindingId, "SV03 after the Save")).model)).toBe(true);
    }, 300_000);

    it("SV-05: two Saves before any message: only the last model answers, with the hand-over", async () => {
      setCodex("ok");
      await configure("probeAgent", null);
      const { bindingId, agentRunId } = await launchAgent("SV05 find leads");
      await waitUntil("the first turn to run", () => codexTurns().some((turn) => String(turn.text).includes("SV05 find leads")), Boolean, 60_000);
      await waitUntil("the first turn to end", async () => (await read(bindingId, 1)).working, (working) => working === false, 30_000);

      expect((await configure("probeAgent", agentLaunch(first))).notSwitched).toEqual([]);
      expect((await configure("probeAgent", agentLaunch(second))).notSwitched).toEqual([]);
      expect(storedLaunch(agentRunId).llmModelIdentifier).toBe(second);

      const next = await answer(bindingId, "SV05 after two Saves");
      expect(second.startsWith(next.model)).toBe(true);
      expect(next.all).toMatch(HAND_OVER);
      // The hand-over names the journal with the first runtime's work, not the empty one of the pick in between.
      const [, folder, journal] = /The journals are in (.+)\/\. The previous agent's most recent work is in (work_journal_\d+\.md)\./.exec(next.all)!;
      expect(fs.readFileSync(path.join(folder!, journal!), "utf8")).toContain("SV05 find leads");
      expect(await modelChanges(bindingId)).toBe(2);
    }, 300_000);

    it("SV-07: a Save for one Team member switches only that member, and a Reset switches both back (AC-002, 005, 011)", async () => {
      setCodex("ok");
      const HELPER = "/helper";
      await configure("probeTeam", teamLaunch(first));
      const { bindingId } = await q("launchProbeRun", { launchRequestId: `sv98-two-${randomBytes(4).toString("hex")}`, text: "SV07 lead starts" }) as { bindingId: string };
      /** Sends to one member and returns the AutoByteus request that answered it. */
      const tell = async (member: string, text: string) => {
        await q("sayProbe", { bindingId, memberAddress: member, text });
        return (await waitUntil(`the request for '${text}'`, () => model.requests.find((entry) => entry.lastUser.includes(text)),
          (found) => found !== undefined, 60_000))!;
      };
      const atRest = async (member: string) =>
        waitUntil(`${member} to be at rest`, async () => (await read(bindingId, 1, member)).working, (working) => working === false, 30_000);
      const modelOf = async (member: string) => (await read(bindingId, 2, member)).model as Json;
      await waitUntil("the lead's first turn", () => model.requests.some((entry) => entry.lastUser.includes("SV07 lead starts")), Boolean, 60_000);
      await atRest(MEMBER);
      await tell(HELPER, "SV07 helper starts");
      await atRest(HELPER);
      const view = (await rest("GET", `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations`)).body as Json;
      const leaf = (view.slots as Json[]).find((entry) => entry.slot.slotKey === "probeTeam")!
        .effectiveConfiguration.leaves.find((entry: Json) => entry.memberAddress === HELPER) as Json;
      const helperOnly = { memberAddress: HELPER, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId, ...to(second) };

      const one = await configure("probeTeam", { ...teamLaunch(first), memberProfiles: [helperOnly] });
      expect(one.notSwitched).toEqual([]);
      await waitUntil("the helper to be on the second model", () => modelOf(HELPER), (now) => now.llmModelIdentifier === second, 30_000);
      expect(await modelOf(MEMBER)).toMatchObject(autobyteus(first));
      const helperAfter = await tell(HELPER, "SV07 helper after its own Save");
      expect(second.startsWith(helperAfter.model)).toBe(true);
      expect(helperAfter.all).toMatch(HAND_OVER);
      await atRest(HELPER);
      const leadAfter = await tell(MEMBER, "SV07 lead after the helper's Save");
      expect(first.startsWith(leadAfter.model)).toBe(true);
      expect(leadAfter.all).not.toMatch(HAND_OVER);
      expect([await modelChanges(bindingId, HELPER), await modelChanges(bindingId, MEMBER)]).toEqual([1, 0]);
      await atRest(MEMBER);

      expect((await configure("probeTeam", teamLaunch(second))).notSwitched).toEqual([]);
      await waitUntil("the lead to be on the second model", () => modelOf(MEMBER), (now) => now.llmModelIdentifier === second, 30_000);
      expect(second.startsWith((await tell(MEMBER, "SV07 lead after the Team's Save")).model)).toBe(true);
      expect([await modelChanges(bindingId, HELPER), await modelChanges(bindingId, MEMBER)]).toEqual([1, 1]);
      await atRest(MEMBER);

      // Only the folder: nothing to switch.
      expect(await configure("probeTeam", { kind: "AGENT_TEAM", defaults: { ...to(second), workspaceRootPath: folder("other-ws") }, memberProfiles: [] }))
        .toEqual({ switched: 0, notStarted: [], notSwitched: [] });

      // One member works: the Save stops it, switches it and tells it to go on; the other, at rest, just switches.
      await q("sayProbe", { bindingId, memberAddress: MEMBER, text: "SV07 SLOW lead" });
      await waitUntil("the lead to be working", async () => (await read(bindingId, 1, MEMBER)).working, (working) => working === true, 30_000);
      const told = toldToGoOn().length;
      const busy = await configure("probeTeam", teamLaunch(first));
      expect([busy.notStarted, busy.notSwitched]).toEqual([[], []]);
      for (const member of [MEMBER, HELPER]) {
        await waitUntil(`${member} to be on the first model`, () => modelOf(member), (now) => now.llmModelIdentifier === first, 30_000);
      }
      const goOn = (await waitUntil("the lead to be told to go on", () => toldToGoOn()[told], (found) => found !== undefined, 60_000))!;
      expect(first.startsWith(goOn.model)).toBe(true);
      expect(goOn.lastUser).toContain(TURN_CUT_OFF);
      await atRest(MEMBER);
      expect(toldToGoOn()).toHaveLength(told + 1);

      // Reset to defaults: the application's own model, for both.
      expect((await configure("probeTeam", null)).notSwitched).toEqual([]);
      for (const member of [MEMBER, HELPER]) {
        await waitUntil(`${member} to be on the application's model`, () => modelOf(member), (now) => now.runtimeKind === CODEX.runtimeKind, 60_000);
        const text = `SV07 ${member.slice(1)} after the Reset`;
        await q("sayProbe", { bindingId, memberAddress: member, text });
        await waitUntil(`the answer to '${text}'`, () => codexTurns().some((turn) => String(turn.text).includes(text)), Boolean, 90_000);
        await atRest(member);
      }
      expect(await status(bindingId)).toBe("ATTACHED");
    }, 600_000);

    it("SV-08: a Save stops a member with only a command in the background, and one in a turn, and tells each (AC-003)", async () => {
      setCodex("ok");
      const HELPER = "/helper";
      await configure("probeTeam", null);
      const { bindingId } = await q("launchProbeRun", { launchRequestId: `sv98-bg-${randomBytes(4).toString("hex")}`, text: "SV08 START_BACKGROUND build" }) as { bindingId: string };
      const working = async (member: string) => (await read(bindingId, 1, member)).working as boolean;
      const runtimeOf = async (member: string) => (await read(bindingId, 2, member)).model.runtimeKind as string;
      await waitUntil("the lead's turn to run", () => codexTurns().some((turn) => String(turn.text).includes("SV08 START_BACKGROUND")), Boolean, 90_000);
      await waitUntil("the lead to be at rest", () => working(MEMBER), (now) => now === false, 30_000);
      await q("sayProbe", { bindingId, memberAddress: HELPER, text: "SV08 helper HOLD_TURN:45000" });
      await waitUntil("the helper to be working", () => working(HELPER), (now) => now === true, 60_000);
      const told = toldToGoOn().length;

      const saved = await configure("probeTeam", teamLaunch(second));

      expect([saved.notStarted, saved.notSwitched]).toEqual([[], []]);
      const notices = await waitUntil("both members to be told to go on", () => toldToGoOn().slice(told), (all) => all.length === 2, 90_000);
      for (const notice of notices) {
        expect(second.startsWith(notice.model)).toBe(true);
        expect(notice.all).toMatch(HAND_OVER);
        expect(notice.lastUser).toContain(TASKS_STOPPED);
      }
      // Only the helper was in a turn; the lead had nothing but its command.
      expect(notices.map((notice) => notice.lastUser.includes(TURN_CUT_OFF)).sort()).toEqual([false, true]);
      expect([await runtimeOf(MEMBER), await runtimeOf(HELPER)]).toEqual(["autobyteus", "autobyteus"]);
    }, 600_000);

    it("SV-09: a conversation nobody has spoken in takes another model, or another runtime, as a new one does (AC-008, AC-016)", async () => {
      setCodex("ok");
      const unspoken = async (label: string) => {
        await configure("probeAgent", agentLaunch(first));
        return await q("launchProbeAgentRun", { launchRequestId: `sv98-${label}-${randomBytes(4).toString("hex")}`, deferInput: true }) as { bindingId: string };
      };
      const notices = async (bindingId: string) => kinds((await read(bindingId, 2)).entries).filter((kind: string) => kind.startsWith("NOTICE"));

      const sameRuntime = await unspoken("model");
      expect((await configure("probeAgent", agentLaunch(second))).notSwitched).toEqual([]);
      const next = await answer(sameRuntime.bindingId, "SV09 first message on the other model");
      expect(second.startsWith(next.model)).toBe(true);
      expect(next.all).not.toMatch(HAND_OVER);
      expect(await notices(sameRuntime.bindingId)).toEqual([]);

      const otherRuntime = await unspoken("runtime");
      expect((await configure("probeAgent", { kind: "AGENT", ...toCodex })).notSwitched).toEqual([]);
      await q("sendProbeInput", { bindingId: otherRuntime.bindingId, text: "SV09 first message on Codex" });
      const turn = (await waitUntil("the message on Codex", () => codexTurns().find((entry) => String(entry.text).includes("SV09 first message on Codex")),
        (found) => found !== undefined, 60_000))!;
      expect(String(turn.text)).not.toMatch(HAND_OVER);
      expect(await notices(otherRuntime.bindingId)).toEqual([]);
    }, 300_000);

    it("SV-10: a Save onto a runtime that does not start ends the failed conversation, which says why and answers again (AC-023)", async () => {
      setCodex("ok");
      await configure("probeAgent", null);
      const { bindingId, agentRunId } = await launchAgent("SV10 find leads");
      await waitUntil("the first turn to run", () => codexTurns().some((turn) => String(turn.text).includes("SV10 find leads")), Boolean, 60_000);
      await waitUntil("the first turn to end", async () => (await read(bindingId, 1)).working, (working) => working === false, 30_000);
      setCodex("limit");
      await q("sendProbeInput", { bindingId, text: "SV10 once more" });
      await waitUntil("the turn to fail", () => status(bindingId), (value) => value === "FAILED");

      setCodex("ok", { refuseThreads: true });
      const saved = await configure("probeAgent", { kind: "AGENT", ...CODEX, llmConfig: { reasoning_effort: "high" } });

      expect(saved.notSwitched).toEqual([]);
      expect(saved.notStarted).toEqual([{ count: expect.any(Number), reason: expect.stringContaining("threads are refused") }]);
      expect(storedLaunch(agentRunId).llmConfig).toEqual({ reasoning_effort: "high" });
      expect(await status(bindingId)).toBe("TERMINATED");
      expect((await read(bindingId, 1)).ended).toBe(true);
      const reopen = async () => rest("POST", `${await pagePath()}/agent-conversations/${encodeURIComponent(bindingId)}/reopen`, {});
      const refused = await reopen();
      expect(refused.status, JSON.stringify(refused.body)).toBe(409);
      expect(refused.body).toMatchObject({ code: "RUN_NOT_RESTORED", message: expect.stringContaining("threads are refused") });

      expect((await configure("probeAgent", agentLaunch(first))).notStarted).toEqual([]);
      expect((await reopen()).status).toBe(200);
      expect(await status(bindingId)).toBe("ATTACHED");
      expect(first.startsWith((await answer(bindingId, "SV10 on the saved model")).model)).toBe(true);
    }, 300_000);

    it("SV-11: a Team member saved onto a runtime that does not start refuses a message with the reason (AC-023)", async () => {
      setCodex("ok");
      await configure("probeTeam", teamLaunch(first));
      const { bindingId } = await q("launchProbeRun", { launchRequestId: `sv98-member-${randomBytes(4).toString("hex")}`, text: "SV11 find leads" }) as { bindingId: string };
      await waitUntil("the first turn to run", () => model.requests.some((entry) => entry.lastUser.includes("SV11 find leads")), Boolean, 60_000);
      await waitUntil("the first turn to end", async () => (await read(bindingId, 1, MEMBER)).working, (working) => working === false, 30_000);
      const chat = await openChat(bindingId, MEMBER);

      setCodex("ok", { refuseThreads: true });
      expect((await configure("probeTeam", { kind: "AGENT_TEAM", defaults: toCodex, memberProfiles: [] })).notSwitched).toEqual([]);
      await expect(chat.send("SV11 after the Save")).resolves.toMatchObject(
        { type: "INPUT_REJECTED", error: { code: "INPUT_REJECTED", message: expect.stringContaining("threads are refused") } });
      // A Team is not ended when a member does not start.
      expect(await status(bindingId)).not.toBe("TERMINATED");

      setCodex("ok");
      await expect(chat.send("SV11 once it can start")).resolves.toMatchObject({ type: "INPUT_ACCEPTED" });
      await waitUntil("the member's answer on Codex", () => codexTurns().some((turn) => String(turn.text).includes("SV11 once it can start")), Boolean, 90_000);
    }, 300_000);

    it("SV-12: a Save for one Team member leaves another member's turn running (AC-020)", async () => {
      setCodex("ok");
      const HELPER = "/helper";
      await configure("probeTeam", null);
      const { bindingId } = await q("launchProbeRun", { launchRequestId: `sv98-untouched-${randomBytes(4).toString("hex")}`, text: "SV12 lead starts" }) as { bindingId: string };
      const working = async (member: string) => (await read(bindingId, 1, member)).working as boolean;
      const say = (memberAddress: string, text: string) => q("sayProbe", { bindingId, memberAddress, text });
      const turnWith = async (text: string) => (await waitUntil(`the turn '${text}'`, () => codexTurns().find((turn) => String(turn.text).includes(text)),
        (found) => found !== undefined, 90_000))!;
      const interruptedThreads = () => (fs.existsSync(`${codexLog}.interrupts.jsonl`) ? fs.readFileSync(`${codexLog}.interrupts.jsonl`, "utf8") : "")
        .split("\n").filter(Boolean).map((line) => (JSON.parse(line) as Json).threadId);
      await turnWith("SV12 lead starts");
      await waitUntil("the lead to be at rest", () => working(MEMBER), (now) => now === false, 30_000);
      await say(HELPER, "SV12 helper starts");
      await turnWith("SV12 helper starts");
      await waitUntil("the helper to be at rest", () => working(HELPER), (now) => now === false, 30_000);
      await say(MEMBER, "SV12 lead HOLD_TURN:45000");
      await say(HELPER, "SV12 helper HOLD_TURN:60000");
      const lead = (await turnWith("SV12 lead HOLD_TURN")).threadId;
      const helper = (await turnWith("SV12 helper HOLD_TURN")).threadId;
      await waitUntil("both to be working", async () => [await working(MEMBER), await working(HELPER)], (now) => now[0]! && now[1]!, 30_000);
      const view = (await rest("GET", `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations`)).body as Json;
      const leaf = (view.slots as Json[]).find((entry) => entry.slot.slotKey === "probeTeam")!
        .effectiveConfiguration.leaves.find((entry: Json) => entry.memberAddress === HELPER) as Json;
      const told = toldToGoOn().length;

      const saved = await configure("probeTeam", { kind: "AGENT_TEAM", defaults: toCodex,
        memberProfiles: [{ memberAddress: HELPER, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId, ...to(first) }] });

      expect([saved.notStarted, saved.notSwitched]).toEqual([[], []]);
      // The lead, which the Save did not change, is still in its turn and was never interrupted.
      expect(await working(MEMBER)).toBe(true);
      const goOn = (await waitUntil("the helper to be told to go on", () => toldToGoOn()[told], (found) => found !== undefined, 60_000))!;
      expect(first.startsWith(goOn.model)).toBe(true);
      expect(goOn.lastUser).toContain(TURN_CUT_OFF);
      await waitUntil("the lead's own turn to end", () => working(MEMBER), (now) => now === false, 90_000);
      expect(interruptedThreads()).toContain(helper);
      expect(interruptedThreads()).not.toContain(lead);
      expect(toldToGoOn()).toHaveLength(told + 1);
      expect((await read(bindingId, 2, MEMBER)).model.runtimeKind).toBe(CODEX.runtimeKind);
      expect(await modelChanges(bindingId, MEMBER)).toBe(0);
    }, 600_000);

    it("SV-13: a conversation whose program never answers the interrupt is not switched and is named; the other is (AC-006)", async () => {
      setCodex("ok");
      await configure("probeAgent", null);
      const atRest = (bindingId: string) => waitUntil("the turn to end", async () => (await read(bindingId, 1)).working, (working) => working === false, 90_000);
      const stuck = await launchAgent("SV13 stuck starts");
      const other = await launchAgent("SV13 other starts");
      for (const [run, text] of [[stuck, "SV13 stuck starts"], [other, "SV13 other starts"]] as const) {
        await waitUntil(`the turn '${text}'`, () => codexTurns().some((turn) => String(turn.text).includes(text)), Boolean, 60_000);
        await atRest(run.bindingId);
      }
      await q("sendProbeInput", { bindingId: stuck.bindingId, text: "SV13 HOLD_TURN:60000 IGNORE_INTERRUPT" });
      await waitUntil("the stuck agent to be working", async () => (await read(stuck.bindingId, 1)).working, (working) => working === true, 30_000);

      const at = Date.now();
      const saved = await configure("probeAgent", agentLaunch(first));
      console.info(`SV-13 the Save answered after ${Math.round((Date.now() - at) / 1000)} s: ${JSON.stringify(saved)}`);

      expect(Date.now() - at).toBeLessThan(45_000); // the stop has a limit: the Save does not wait for the turn
      expect(saved.notSwitched).toEqual([{ count: 1, reason: expect.any(String) }]);
      expect(saved.notStarted).toEqual([]);
      expect(storedLaunch(stuck.agentRunId).runtimeKind).toBe(CODEX.runtimeKind);
      expect(storedLaunch(other.agentRunId)).toMatchObject(autobyteus(first));
      expect(first.startsWith((await answer(other.bindingId, "SV13 the other after the Save")).model)).toBe(true);

      // The program answers in the end; the person then chooses the model in that chat.
      await atRest(stuck.bindingId);
      await expect(q("switchProbe", { address: { bindingId: stuck.bindingId, memberAddress: null }, from: CODEX, to: to(first), turnId: null }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });
      expect(storedLaunch(stuck.agentRunId)).toMatchObject(autobyteus(first));
      expect(first.startsWith((await answer(stuck.bindingId, "SV13 the stuck one after the pick")).model)).toBe(true);
    }, 600_000);

    it("SV-06: with the model server of the Team's shared default off, a member's pick is saved and followed (AC-012)", async () => {
      setCodex("ok");
      await configure("probeTeam", teamLaunch(first));
      const launchTeam = async (text: string) => {
        const run = await q("launchProbeRun", { launchRequestId: `sv98-off-${randomBytes(4).toString("hex")}`, text }) as { bindingId: string };
        await waitUntil("the first turn to run", () => model.requests.some((entry) => entry.lastUser.includes(text)), Boolean, 60_000);
        await waitUntil("the first turn to end", async () => (await read(run.bindingId, 1, MEMBER)).working, (working) => working === false, 30_000);
        return run;
      };
      const picked = await launchTeam("SV06 picked");
      const other = await launchTeam("SV06 other");

      // The model server goes off, and AutoByteus is started without it (a running one keeps the models it has read).
      await server.stop();
      await model.close();
      server = await startServer();
      await ensureReady();
      // Configure's own Save checks every model, the shared default included.
      const refused = await rest("PUT", `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations/probeTeam`, { launchOverride: teamLaunch(first) });
      expect(refused.status, JSON.stringify(refused.body)).toBe(409);

      await expect(page(picked.bindingId, "/model", MEMBER, {}, { from: autobyteus(first), to: toCodex, turnId: null }))
        .resolves.toEqual({ outcome: "SWITCHED", reason: null });

      // Configure holds the pick for the member; the Team's shared default stays as it was.
      const view = (await rest("GET", `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations`)).body as Json;
      const slot = (view.slots as Json[]).find((entry) => entry.slot.slotKey === "probeTeam")!;
      // By address: the leaves are ordered by member address. The other member, whose model can't be used now, keeps it.
      const leafOf = (memberAddress: string) => (slot.effectiveConfiguration.leaves as Json[]).find((leaf) => leaf.memberAddress === memberAddress);
      expect(leafOf(MEMBER)).toMatchObject(CODEX);
      expect(leafOf("/helper")).toMatchObject(autobyteus(first));
      expect(slot.effectiveConfiguration.teamScopes[0]).toMatchObject(autobyteus(first));
      // The other conversation follows, and answers on the pick.
      await waitUntil("the other conversation to switch", async () => (await read(other.bindingId, 2, MEMBER)).model.runtimeKind as string,
        (runtime) => runtime === CODEX.runtimeKind, 60_000);
      await q("sendProbeInput", { bindingId: other.bindingId, text: "SV06 after the pick" });
      await waitUntil("the other conversation's answer", () => codexTurns().some((turn) => String(turn.text).includes("SV06 after the pick")), Boolean, 90_000);
    }, 600_000);
  });
});
