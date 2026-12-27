/**
 * An application's agent conversation through the BUILT Studio server (autobyteus-789, framework contract 7, API-05).
 *
 * Purpose: what an application's backend and page do with an agent run, on the real node: the tool events of its event
 * stream, the page's conversation read (owner and paired phone), its pages, a failed turn, the idle shutdown, the
 * page's Stop, reopen with the run's memory, the refusals (another application's binding, an unknown one, a wrong page
 * token), and a restart of the node followed by reopen. The application is the configuration probe's single agent on
 * the native runtime (`buildConfigurationProbePackage({ agent: true })`) with its tool `search_with_key` (and `run_bash`); only inference
 * is scripted: an OpenAI-compatible endpoint announced as an LM Studio host.
 *
 *   CONV-01 tool events: TOOL_STARTED {invocationId, toolName, arguments} then TOOL_FINISHED {outcome, error}, failed
 *           (no key) and succeeded (key set); the declared tool name arrives as declared (UC-015)
 *   CONV-02 the conversation read: entries in order (USER_MESSAGE, AGENT_TEXT, TOOL_CALL), the same for the owner and a
 *           paired phone (REQ-006 deviation 1); refusals: another application's page (QR-002), an unknown binding, a
 *           wrong page token
 *   CONV-03 (run last) a turn the model fails ends with one ERROR and no TURN_COMPLETED (contract 7 "Turn ends"); a read at
 *           that ERROR already holds its TURN_FAILURE (Known Risk 6, three times); the binding FAILED (RUN_FAILED), not
 *           read as ended (autobyteus-98); an idle shutdown ends it, reopen continues the run (Lead Radar's path after a failed chat turn)
 *   CONV-04 the page's Stop (interrupt) ends the current turn, the binding stays ATTACHED; shutDownIfIdle while a turn
 *           runs answers shutDown false
 *   CONV-05 shutDownIfIdle when quiet: TERMINATED with RUN_TERMINATED reason "idle_shutdown"; the read says ended; sending
 *           without reopening is refused; the page's reopen attaches the same run, which continues with its memory
 *   CONV-06 paging: a long conversation (70 turns, more than one page of 100 rows) reads in pages back to its start, without gaps or repeats; a cursor that is not
 *           one is refused
 *   CONV-07 a restart of the node: the ended conversation reads back; reopen attaches it and it continues with its memory
 *   CONV-08 a turn that leaves a background task running (`run_bash` with `run_in_background`): shutDownIfIdle at its end
 *           leaves the run (false, still ATTACHED); once the task has ended, shutDownIfIdle stops it (idle_shutdown). Known
 *           Risk 1: whether a turn follows the task's end is printed, not asserted (on the native runtime an
 *           application-bound run got none, on this ticket and on its base; the Solution Designer decides)
 */
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer, type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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
const NATIVE_KEY = "conv789-native";
const OTHER_APPLICATION_ID = "conversation-probe-other";
const NOT_AVAILABLE = "The application agent target is not available.";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = 90_000, everyMs = 200): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) {
    last = await read();
    if (accept(last)) return last;
    await sleep(everyMs);
  }
  throw new Error(`Timed out waiting for ${label}; last: ${JSON.stringify(last)?.slice(0, 1500)}`);
};
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part: Json) => part?.text ?? "").join("") : JSON.stringify(content ?? "");

/** The probe's backend with the queries this file needs: a watch of the event stream, end, reopen, idle shutdown, a send. */
const WRAPPER = `import base from "./probe-entry-789.mjs";
const events = [];
export default {
  ...base,
  queries: {
    ...base.queries,
    watchProbe: async (input, context) => {
      await context.agentExecution.subscribeEventStream({ bindingId: input.bindingId, memberAddress: null }, {
        onEvent: async (event) => { events.push(event.event); },
        onError: async (error) => { events.push({ type: "SUBSCRIPTION_ERROR", message: String(error?.message ?? error) }); },
        onClosed: async (close) => { events.push({ type: "SUBSCRIPTION_CLOSED", reason: close.reason }); },
      });
      return { watching: true };
    },
    probeEvents: async () => ({ events }),
    trySendProbe: async (input, context) => {
      try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: null }, input: { text: input.text } }); return { error: null }; }
      catch (error) { return { error: String(error?.message ?? error), code: error?.code ?? null }; }
    },
    reopenProbe: async (input, context) => {
      try { const binding = await context.agentExecution.reopen(input.bindingId); return { status: binding.status, agentRunId: binding.runtime?.agentRunId ?? null, error: null }; }
      catch (error) { return { status: null, error: String(error?.message ?? error), code: error?.code ?? null }; }
    },
    idleProbe: async (input, context) => {
      const result = await context.agentExecution.shutDownIfIdle(input.bindingId);
      return { shutDown: result.shutDown, status: result.binding?.status ?? null };
    },
    getProbe: async (input, context) => {
      const binding = await context.agentExecution.get(input.bindingId);
      return { status: binding?.status ?? null, agentRunId: binding?.runtime?.agentRunId ?? null };
    },
  },
};
`;

const describeIf = ENABLED ? describe : describe.skip;
describeIf("An application's agent conversation on a built node (autobyteus-789)", () => {
  const requests: Json[] = [];
  const holds: Array<() => void> = [];
  const usedMarkers = new Set<string>();
  let lm: Server;
  let lmOrigin = "";
  let server: Awaited<ReturnType<typeof startBuiltTestServer>>;
  let runtimeRoot = "";
  let home = "";
  let applicationId = "";
  let otherApplicationId = "";
  let phoneCredential = "";
  let bindingId = "";
  let agentRunId = "";
  const folders: string[] = [];
  const folder = (label: string) => {
    const created = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `conv789-${label}-`)));
    folders.push(created);
    return created;
  };

  const gql = async (query: string, variables: Json = {}) => {
    const reply = await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await reply.json() as Json;
    if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
    return body.data as Json;
  };
  const rest = async (method: string, route: string, body?: unknown, credential?: string) => {
    const headers: Record<string, string> = body === undefined ? {} : { "content-type": "application/json" };
    if (credential) headers.authorization = `Bearer ${credential}`;
    const reply = await fetch(`${server.serverUrl}/rest${route}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await reply.text();
    return { status: reply.status, body: text ? JSON.parse(text) : null };
  };
  const pagePathOf = async (id: string): Promise<string> => (await rest("GET", `/applications/${encodeURIComponent(id)}/page`)).body.pagePath as string;
  const q = async (name: string, input: unknown, id = applicationId) => {
    const answer = await rest("POST", `${await pagePathOf(id)}/backend/queries/${name}`, { input });
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    return answer.body.result as Json;
  };
  const conversation = async (options: { before?: string; credential?: string; id?: string; binding?: string } = {}) => {
    const route = `${await pagePathOf(options.id ?? applicationId)}/agent-conversations/${encodeURIComponent(options.binding ?? bindingId)}${options.before ? `?before=${encodeURIComponent(options.before)}` : ""}`;
    return rest("GET", route, undefined, options.credential);
  };
  const pagePost = async (action: "reopen" | "interrupt", credential?: string) =>
    rest("POST", `${await pagePathOf(applicationId)}/agent-conversations/${encodeURIComponent(bindingId)}/${action}`, undefined, credential);
  const events = async (): Promise<Json[]> => (await q("probeEvents", {})).events as Json[];
  const turnsCompleted = async (): Promise<number> => (await events()).filter((event) => event.type === "TURN_COMPLETED").length;
  /** Sends a message through the backend and waits for its turn to end. */
  const say = async (text: string): Promise<void> => {
    const before = await turnsCompleted();
    await q("sendProbeInput", { bindingId, text });
    await waitUntil(`the turn of "${text.slice(0, 40)}"`, turnsCompleted, (count) => count > before);
  };
  const journal = (): Array<{ family: string; reason: string | null }> => {
    const databases: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name === "platform.sqlite") databases.push(full);
      }
    };
    walk(runtimeRoot);
    for (const database of databases) {
      const db = new DatabaseSync(database, { readOnly: true });
      try {
        // The live node can still be writing when we inspect the journal. Only this test reader waits.
        db.exec("PRAGMA busy_timeout = 5000");
        const tables = db.prepare("select name from sqlite_master where type = 'table' and name = '__autobyteus_execution_event_journal'").all();
        if (tables.length === 0) continue;
        const rows = db.prepare("select family, payload_json, binding_json from __autobyteus_execution_event_journal order by journal_sequence").all() as Json[];
        const mine = rows.filter((row) => String(row.binding_json).includes(bindingId));
        if (mine.length) return mine.map((row) => ({ family: String(row.family), reason: (JSON.parse(String(row.payload_json)) as Json).reason ?? null }));
      } finally {
        db.close();
      }
    }
    return [];
  };

  const startServer = async (port?: number) => {
    server = await startBuiltTestServer({
      runtimeRoot,
      port: port ?? await reserveLoopbackPort(),
      timeoutMs: 240_000,
      environment: { HOME: home, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: lmOrigin },
    });
  };

  beforeAll(async () => {
    lm = createServer(async (req, res) => {
      if (req.method === "GET") {
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
        return;
      }
      let raw = "";
      for await (const chunk of req) raw += chunk;
      const body = JSON.parse(raw) as Json;
      requests.push(body);
      const last = (body.messages as Json[]).at(-1) ?? {};
      const lastText = textOf(last.content);
      // FAIL_TURN#<id> and HOLD#<id> act once each: the native runtime carries a message whose turn failed into the next
      // user message, so a marker can come back in a later request.
      const marker = (kind: string) => last.role === "user" ? [...lastText.matchAll(new RegExp(`${kind}#(\\w+)`, "g"))].map((match) => match[0]).find((found) => !usedMarkers.has(found)) : undefined;
      const failMarker = marker("FAIL_TURN");
      const holdMarker = marker("HOLD");
      if (failMarker) usedMarkers.add(failMarker);
      if (holdMarker) usedMarkers.add(holdMarker);
      if (failMarker) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { message: "The scripted model refuses this turn." } }));
        return;
      }
      if (holdMarker) await new Promise<void>((resolve) => holds.push(resolve));
      const call = last.role === "user" ? /NATIVE_CALL:(\{.*\})/s.exec(lastText) : null;
      const base = { id: `c-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model };
      const choices = call
        ? [
          { index: 0, delta: { role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: "function", function: { name: JSON.parse(call[1]!).name, arguments: JSON.stringify(JSON.parse(call[1]!).arguments) } }] }, finish_reason: null },
          { index: 0, delta: {}, finish_reason: "tool_calls" },
        ]
        : [
          { index: 0, delta: { role: "assistant", content: last.role === "tool" ? `CALLED:${lastText.slice(0, 80)}` : `REPLY:${lastText.slice(0, 40)}` }, finish_reason: null },
          { index: 0, delta: {}, finish_reason: "stop" },
        ];
      if (res.destroyed) return;
      res.writeHead(200, { "content-type": "text/event-stream" });
      for (const choice of choices) res.write(`data: ${JSON.stringify({ ...base, choices: [choice] })}\n\n`);
      res.end("data: [DONE]\n\n");
    });
    await new Promise<void>((resolve) => lm.listen(0, "127.0.0.1", resolve));
    lmOrigin = `http://127.0.0.1:${(lm.address() as { port: number }).port}`;
    runtimeRoot = path.join(testRuntimeRoot, `conv789-${Date.now()}`);
    home = folder("home");
    await startServer();
    await gql("mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }", { p: "LMSTUDIO", r: "autobyteus" });
    const models = ((await gql("query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }", { r: "autobyteus" }))
      .providerModelCatalogSnapshots as Json[]).flatMap((snapshot) => (snapshot.llmModels as Json[]).map((model) => model.modelIdentifier as string));
    const model = models.find((id) => id.startsWith(`${NATIVE_KEY}:`))!;
    expect(model, JSON.stringify(models)).toBeTruthy();

    const importProbe = async (id: string): Promise<string> => {
      const built = buildConfigurationProbePackage({ destination: path.join(folder("pkg"), "package"), applicationId: id, agent: true, runtimeKind: "autobyteus", model });
      const dist = path.join(built.applicationRoot, "backend", "dist");
      fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "probe-entry-789.mjs"));
      fs.writeFileSync(path.join(dist, "entry.mjs"), WRAPPER);
      const soloConfig = path.join(built.applicationRoot, "agents", "probe-solo", "agent-config.json");
      const config = JSON.parse(fs.readFileSync(soloConfig, "utf8"));
      config.toolNames = ["search_with_key", "run_bash"];
      fs.writeFileSync(soloConfig, JSON.stringify(config));
      await gql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`, { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
      // The import answers with every package; each probe here has its own application ID.
      const found = ((await gql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
        .find((application) => application.localApplicationId === id)!.id as string;
      expect((await rest("POST", `/applications/${encodeURIComponent(found)}/backend/ensure-ready`)).status).toBe(200);
      return found;
    };
    applicationId = await importProbe(CONFIGURATION_PROBE_APPLICATION_ID);
    otherApplicationId = await importProbe(OTHER_APPLICATION_ID);

    // A paired phone, as the phone app pairs (node access NA-2).
    expect((await rest("PUT", "/remote-access/settings", { phoneAccessEnabled: true })).status).toBe(200);
    const session = (await rest("POST", "/remote-access/pairing-sessions", { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "Conversation" })).body as Json;
    const exchange = await rest("POST", "/remote-access/pairing-exchanges", { pairingCode: session.payload.pairingCode, serverBaseUrl: String(session.mobileUrl).split("?", 1)[0], deviceName: "Conversation Phone" });
    phoneCredential = exchange.body.credential as string;
    expect(phoneCredential).toMatch(/^mra_/);
  }, 420_000);

  afterAll(async () => {
    for (const release of holds.splice(0)) release();
    if (server?.child.exitCode === null) await server.stop().catch(() => server.child.kill("SIGKILL"));
    lm?.closeAllConnections();
    await new Promise<void>((resolve) => (lm ? lm.close(() => resolve()) : resolve()));
    if (runtimeRoot) await removeOwnedTestRuntime(runtimeRoot);
    for (const created of folders) fs.rmSync(created, { recursive: true, force: true });
  }, 120_000);

  it("CONV-01: tool events carry the call's ID, the declared tool name, its arguments, then its outcome and error", async () => {
    const started = await q("launchProbeAgentRun", { launchRequestId: `conv789-${randomBytes(4).toString("hex")}`, text: "FIRST hello" });
    ({ bindingId, agentRunId } = started as { bindingId: string; agentRunId: string });
    await waitUntil("the first turn", () => requests.length, (count) => count >= 1);
    await q("watchProbe", { bindingId });
    await waitUntil("the first turn to end", async () => (await q("getProbe", { bindingId })).status, (status) => status === "ATTACHED");
    await sleep(500);
    // No key: the tool fails.
    await say('NATIVE_CALL:{"name":"search_with_key","arguments":{}}');
    // The key set: the tool succeeds (its result is redacted by the platform, which is not this file's subject).
    expect((await rest("PUT", `/applications/${encodeURIComponent(applicationId)}/configuration`, { changes: [{ key: "apiKey", action: "SET_SECRET", secret: `conv-${randomBytes(6).toString("hex")}` }] })).status).toBe(200);
    await say('NATIVE_CALL:{"name":"search_with_key","arguments":{}}');
    const tools = (await events()).filter((event) => event.type === "TOOL_STARTED" || event.type === "TOOL_FINISHED");
    expect(tools.map((event) => [event.type, event.toolName])).toEqual([
      ["TOOL_STARTED", "search_with_key"], ["TOOL_FINISHED", "search_with_key"], ["TOOL_STARTED", "search_with_key"], ["TOOL_FINISHED", "search_with_key"],
    ]);
    expect(tools[0]).toMatchObject({ arguments: {} });
    expect(tools[0].invocationId).toEqual(expect.any(String));
    expect(tools[1].invocationId).toBe(tools[0].invocationId);
    expect(tools[1]).toMatchObject({ outcome: "FAILED", error: expect.any(String) });
    expect(tools[3]).toMatchObject({ outcome: "SUCCEEDED", error: null });
    expect(tools[3].invocationId).not.toBe(tools[0].invocationId);
  }, 300_000);

  it("CONV-02: the conversation reads the same for the owner and a paired phone; another application, an unknown binding and a wrong page token are refused", async () => {
    const owner = await conversation();
    expect(owner.status, JSON.stringify(owner.body)).toBe(200);
    expect(owner.body).toMatchObject({ address: { bindingId, memberAddress: null }, earlier: null, working: false, ended: false });
    const entries = owner.body.entries as Json[];
    expect(entries.map((entry) => entry.kind)).toEqual([
      "USER_MESSAGE", "AGENT_TEXT",
      "USER_MESSAGE", "TOOL_CALL", "AGENT_TEXT",
      "USER_MESSAGE", "TOOL_CALL", "AGENT_TEXT",
    ]);
    expect(entries[0]).toMatchObject({ text: "FIRST hello", turnId: expect.any(String), at: expect.any(String), entryId: expect.any(String) });
    expect(entries[1].text).toBe("REPLY:FIRST hello");
    expect(entries[3]).toMatchObject({ toolName: "search_with_key", arguments: {}, outcome: "FAILED", error: expect.any(String) });
    expect(entries[6]).toMatchObject({ toolName: "search_with_key", outcome: "SUCCEEDED", error: null });
    expect(new Set(entries.map((entry) => entry.entryId)).size).toBe(entries.length);

    const phone = await conversation({ credential: phoneCredential });
    expect(phone.status, JSON.stringify(phone.body)).toBe(200);
    expect(phone.body).toEqual(owner.body);

    const other = await conversation({ id: otherApplicationId });
    expect(other).toEqual({ status: 409, body: { code: "TARGET_NOT_AVAILABLE", message: NOT_AVAILABLE } });
    const unknown = await conversation({ binding: "no-such-binding" });
    expect(unknown).toEqual({ status: 409, body: { code: "TARGET_NOT_AVAILABLE", message: NOT_AVAILABLE } });
    const wrongToken = (await pagePathOf(applicationId)).replace(/[^/]+$/, "not-the-page-token");
    const refused = await rest("GET", `${wrongToken}/agent-conversations/${encodeURIComponent(bindingId)}`);
    expect(refused.status).toBeGreaterThanOrEqual(400);
    expect(refused.status).not.toBe(200);
    expect(JSON.stringify(refused.body ?? "")).not.toContain("FIRST hello");
    // Another application's reopen and interrupt reach nothing of this binding either.
    const otherPage = await pagePathOf(otherApplicationId);
    expect((await rest("POST", `${otherPage}/agent-conversations/${encodeURIComponent(bindingId)}/interrupt`)).body).toMatchObject({ code: "TARGET_NOT_AVAILABLE" });
    expect((await rest("POST", `${otherPage}/agent-conversations/${encodeURIComponent(bindingId)}/reopen`)).body).toMatchObject({ code: "TARGET_NOT_AVAILABLE" });
    // A team member address on an agent's conversation is refused as invalid.
    const member = await rest("GET", `${await pagePathOf(applicationId)}/agent-conversations/${encodeURIComponent(bindingId)}?member=someone`);
    expect(member.status).toBe(409);
    expect(member.body.code).toBe("INVALID_TARGET");
  }, 120_000);

  it("CONV-04: while a turn runs the read says working, shutDownIfIdle leaves it (false), and the page's Stop ends the turn with the binding still ATTACHED", async () => {
    const before = await turnsCompleted();
    await q("sendProbeInput", { bindingId, text: "HOLD#c04 this turn" });
    await waitUntil("the held request", () => holds.length, (count) => count > 0);
    const working = await conversation();
    expect(working.body).toMatchObject({ working: true, ended: false });
    expect((working.body.entries as Json[]).at(-1)).toMatchObject({ kind: "USER_MESSAGE", text: "HOLD#c04 this turn" });
    expect(await q("idleProbe", { bindingId })).toEqual({ shutDown: false, status: "ATTACHED" });
    const stopped = await pagePost("interrupt", phoneCredential);
    expect(stopped, "the phone's Stop").toEqual({ status: 200, body: {} });
    await waitUntil("the read to leave working", async () => (await conversation()).body, (body) => body.working === false, 60_000);
    for (const release of holds.splice(0)) release();
    await sleep(1_000);
    expect((await q("getProbe", { bindingId })).status).toBe("ATTACHED");
    const after = await conversation();
    expect(after.body.ended).toBe(false);
    expect((after.body.entries as Json[]).some((entry) => entry.kind === "AGENT_TEXT" && entry.text === "REPLY:HOLD#c04 this turn"), "the late reply is not taken").toBe(false);
    // The run still takes a message after the Stop.
    await say("after the stop");
    expect(await turnsCompleted()).toBeGreaterThan(before);
  }, 240_000);

  it("CONV-05: shutDownIfIdle when quiet ends the run idle; sending without reopening is refused; the page's reopen continues the same run with its memory", async () => {
    expect(await q("idleProbe", { bindingId })).toEqual({ shutDown: true, status: "TERMINATED" });
    expect((await q("getProbe", { bindingId })).status).toBe("TERMINATED");
    await waitUntil("RUN_TERMINATED in the journal", () => journal(), (rows) => rows.some((row) => row.family === "RUN_TERMINATED"), 30_000);
    expect(journal().filter((row) => row.family === "RUN_TERMINATED").map((row) => row.reason)).toEqual(["idle_shutdown"]);
    // The stream of the ended binding closed.
    expect((await events()).filter((event) => event.type === "SUBSCRIPTION_CLOSED").map((event) => event.reason)).toContain("BINDING_ENDED");
    const ended = await conversation();
    expect(ended.body).toMatchObject({ working: false, ended: true });
    expect((await q("trySendProbe", { bindingId, text: "not without reopening" })).error).toContain(NOT_AVAILABLE);
    // A second idle shutdown of an ended binding does nothing.
    expect(await q("idleProbe", { bindingId })).toEqual({ shutDown: false, status: "TERMINATED" });

    const reopened = await pagePost("reopen", phoneCredential);
    expect(reopened, "the phone's reopen").toEqual({ status: 200, body: { status: "ATTACHED" } });
    expect(await q("getProbe", { bindingId })).toEqual({ status: "ATTACHED", agentRunId });
    // Reopening an ATTACHED binding returns it as it is.
    expect(await q("reopenProbe", { bindingId })).toMatchObject({ status: "ATTACHED", agentRunId, error: null });
    expect(await q("reopenProbe", { bindingId: "no-such-binding" })).toMatchObject({ status: null, code: "TARGET_NOT_AVAILABLE" });
    await q("watchProbe", { bindingId });
    const from = requests.length;
    await say("SECOND after reopen");
    const seen = (requests.slice(from)[0]!.messages as Json[]).map((message) => textOf(message.content));
    expect(seen.some((text) => text.includes("FIRST hello")), "the run remembers its first message").toBe(true);
    expect(seen.some((text) => text.includes("after the stop"))).toBe(true);
    expect(journal().filter((row) => row.family === "RUN_STARTED").length, "a reopen is not a new start").toBeLessThanOrEqual(1);
    console.log("CONV-05 journal:", JSON.stringify(journal()));
  }, 240_000);

  it("CONV-06: a long conversation reads in pages back to its start without gaps or repeats; a cursor that is not one is refused", async () => {
    // More rows than one page holds (HISTORY_WINDOW_ROWS = 100).
    for (let index = 1; index <= 70; index += 1) await say(`page message ${index}`);
    // Read back to the start as the panel does: a cursor that expired (the stored trace was rewritten or compacted since,
    // HISTORY_PAGE_EXPIRED) is answered with a new first read. Each expiry is logged; three in a row fail.
    const expiries: string[] = [];
    let pages: Json[][] = [];
    for (let attempt = 0; attempt < 3 && pages.length === 0; attempt += 1) {
      const newest = await conversation();
      expect(newest.status).toBe(200);
      expect(newest.body.earlier, "a long conversation has an earlier page").toEqual(expect.any(String));
      const read: Json[][] = [newest.body.entries as Json[]];
      let earlier: string | null = newest.body.earlier;
      let expired = false;
      while (earlier) {
        const page = await conversation({ before: earlier });
        if (page.status === 409 && page.body?.code === "HISTORY_PAGE_EXPIRED") { expiries.push(`attempt ${attempt + 1}, page ${read.length + 1}`); expired = true; break; }
        expect(page.status, JSON.stringify(page.body)).toBe(200);
        read.unshift(page.body.entries as Json[]);
        earlier = page.body.earlier;
        expect(read.length).toBeLessThan(20);
      }
      if (!expired) pages = read;
    }
    console.log("CONV-06 expiries:", JSON.stringify(expiries));
    expect(pages.length, `read back to the start (expiries: ${JSON.stringify(expiries)})`).toBeGreaterThan(1);
    const all = pages.flat();
    expect(new Set(all.map((entry) => entry.entryId)).size, "no entry twice").toBe(all.length);
    const userTexts = all.filter((entry) => entry.kind === "USER_MESSAGE").map((entry) => entry.text as string);
    expect(userTexts[0]).toBe("FIRST hello");
    expect(userTexts.filter((text) => text.startsWith("page message "))).toEqual(Array.from({ length: 70 }, (_, index) => `page message ${index + 1}`));
    expect(userTexts.at(-1)).toBe("page message 70");
    const bad = await conversation({ before: "not-a-cursor" });
    expect(bad.status).toBe(409);
    expect(bad.body.code).toEqual(expect.any(String));
    console.log("CONV-06 pages:", pages.map((page) => page.length));
  }, 300_000);

  it("CONV-07: after a restart of the node the ended conversation reads back, and reopen continues it with its memory", async () => {
    expect(await q("idleProbe", { bindingId })).toEqual({ shutDown: true, status: "TERMINATED" });
    const before = await conversation();
    await server.stop();
    await startServer();
    expect((await rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`)).status).toBe(200);
    const after = await conversation();
    expect(after.status, JSON.stringify(after.body)).toBe(200);
    expect(after.body).toMatchObject({ ended: true, working: false });
    expect(after.body.entries).toEqual(before.body.entries);
    const reopened = await pagePost("reopen");
    expect(reopened).toEqual({ status: 200, body: { status: "ATTACHED" } });
    expect(await q("getProbe", { bindingId })).toEqual({ status: "ATTACHED", agentRunId });
    await q("watchProbe", { bindingId });
    const from = requests.length;
    await say("THIRD after the restart");
    const seen = (requests.slice(from)[0]!.messages as Json[]).map((message) => textOf(message.content));
    expect(seen.some((text) => text.includes("FIRST hello")), "the restored run remembers").toBe(true);
    expect(seen.some((text) => text.includes("SECOND after reopen"))).toBe(true);
    const last = await conversation();
    expect((last.body.entries as Json[]).slice(-2).map((entry) => [entry.kind, entry.text])).toEqual([
      ["USER_MESSAGE", "THIRD after the restart"], ["AGENT_TEXT", "REPLY:THIRD after the restart"],
    ]);
  }, 420_000);

  it("CONV-08: a background task outlives its turn: shutDownIfIdle at the turn end leaves the run; once the task has ended, shutDownIfIdle stops it", async () => {
    const before = (await events()).length;
    const sentBefore = requests.length;
    await say('NATIVE_CALL:{"name":"run_bash","arguments":{"command":"sleep 4; echo conv08-done","run_in_background":true}}');
    // Lead Radar's turn end: at once, while the task runs.
    const atTurnEnd = await q("idleProbe", { bindingId });
    expect(atTurnEnd, "a running background task keeps the run").toEqual({ shutDown: false, status: "ATTACHED" });
    // After the task's end (4 s; the platform's notice settles within a few seconds on a standalone run, BGT-01).
    await sleep(12_000);
    const fresh = (await events()).slice(before).map((event) => event.type).filter((type) => type.startsWith("TURN_") || type === "ERROR");
    // Known Risk 1, recorded, not asserted (its intended behavior is the Solution Designer's decision): whether a turn
    // followed the task's end on this application-bound native run.
    console.log("CONV-08 turn events after the call:", JSON.stringify(fresh), "| model requests after the call:", requests.length - sentBefore);
    // The next check after the task's end finds the run quiet and stops it.
    expect(await q("idleProbe", { bindingId })).toEqual({ shutDown: true, status: "TERMINATED" });
    const ended = await waitUntil("RUN_TERMINATED in the journal", () => { try { return journal(); } catch { return []; } }, (rows) => rows.at(-1)?.family === "RUN_TERMINATED", 30_000);
    expect(ended.at(-1)).toEqual({ family: "RUN_TERMINATED", reason: "idle_shutdown" });
    // Reopen for the next case, as the next message would.
    expect(await pagePost("reopen")).toEqual({ status: 200, body: { status: "ATTACHED" } });
    await q("watchProbe", { bindingId });
  }, 300_000);

  it("CONV-03: a failed turn ends with one ERROR (no TURN_COMPLETED after it) and shows as TURN_FAILURE in the read, at once; the binding is FAILED, an idle shutdown ends it, and reopen continues the run", async () => {
    // Last in this file: a failed turn leaves the binding FAILED (RUN_FAILED); it takes a message, so the read does not
    // call it ended (autobyteus-98).
    // Contract 7 "Turn ends" (SR-009): every turn has exactly one end, and a failed turn's is ERROR.
    // Known Risk 6: a page settles at the live ERROR and reads the newest page at once; the turn's TURN_FAILURE must be
    // there. Three failed turns, each read the moment its ERROR reaches the application.
    const before = (await events()).length;
    const immediate: Array<{ turn: string; failuresInRead: number; expected: number }> = [];
    for (const [index, marker] of ["c03a", "c03b", "c03c"].entries()) {
      const errorsBefore = (await events()).filter((event) => event.type === "ERROR").length;
      await q("sendProbeInput", { bindingId, text: `FAIL_TURN#${marker} please` });
      await waitUntil(`the ERROR of ${marker}`, async () => (await events()).filter((event) => event.type === "ERROR").length, (count) => count > errorsBefore, 120_000, 5);
      const read = (await conversation()).body;
      immediate.push({ turn: marker, failuresInRead: (read.entries as Json[]).filter((entry) => entry.kind === "TURN_FAILURE").length, expected: index + 1 });
    }
    await sleep(2_000);
    const fresh = (await events()).slice(before).map((event) => event.type);
    console.log("CONV-03 events:", JSON.stringify(fresh), "reads at the ERROR:", JSON.stringify(immediate));
    expect(fresh, "each failed turn: TURN_STARTED, then its one end ERROR").toEqual(["TURN_STARTED", "ERROR", "TURN_STARTED", "ERROR", "TURN_STARTED", "ERROR"]);
    expect(immediate.filter((sample) => sample.failuresInRead < sample.expected), "a read at the ERROR that lacks its TURN_FAILURE").toEqual([]);
    const errorEvent = (await events()).slice(before).find((event) => event.type === "ERROR")!;
    expect(errorEvent.message).toBe("400 The scripted model refuses this turn.");

    const page = (await conversation()).body;
    const entries = page.entries as Json[];
    const failures = entries.filter((entry) => entry.kind === "TURN_FAILURE");
    expect(failures.map((entry) => entry.message)).toEqual(Array(3).fill("400 The scripted model refuses this turn."));
    const asked = entries.findIndex((entry) => entry.kind === "USER_MESSAGE" && entry.text === "FAIL_TURN#c03a please");
    expect(asked).toBeGreaterThan(-1);
    expect(entries.indexOf(failures[0]!)).toBeGreaterThan(asked);
    expect((await q("getProbe", { bindingId })).status).toBe("FAILED");
    expect(journal().at(-1)?.family).toBe("RUN_FAILED");
    expect(page).toMatchObject({ working: false, ended: false });
    // The phone sees the same.
    expect((await conversation({ credential: phoneCredential })).body).toEqual((await conversation()).body);
    // Lead Radar's turn end: a FAILED binding shuts down idle; then the next message reopens it and the run goes on.
    expect(await q("idleProbe", { bindingId })).toEqual({ shutDown: true, status: "TERMINATED" });
    expect(journal().at(-1)).toEqual({ family: "RUN_TERMINATED", reason: "idle_shutdown" });
    expect(await pagePost("reopen")).toEqual({ status: 200, body: { status: "ATTACHED" } });
    await q("watchProbe", { bindingId });
    const from = requests.length;
    await say("FOURTH after the failure");
    const seen = (requests.slice(from)[0]!.messages as Json[]).map((message) => textOf(message.content));
    expect(seen.some((text) => text.includes("THIRD after the restart")), "the run remembers").toBe(true);
    expect(((await conversation()).body.entries as Json[]).slice(-2).map((entry) => [entry.kind, entry.text])).toEqual([
      ["USER_MESSAGE", "FOURTH after the failure"], ["AGENT_TEXT", expect.stringMatching(/^REPLY:/)],
    ]);
  }, 300_000);
});
