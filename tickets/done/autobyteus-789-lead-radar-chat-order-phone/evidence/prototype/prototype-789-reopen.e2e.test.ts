/**
 * PROTOTYPE autobyteus-789 (design-phase contract validation; removed after the run, copy kept in the ticket).
 * Walks the chat contract through a BUILT node with the probe application's single agent on the native runtime and a
 * scripted LM Studio stand-in:
 * P1 tool activity reaches the app backend's stream (TOOL_STARTED / TOOL_FINISHED, app tool name, arguments);
 * P2 the app ends its binding (terminate), then reopens it: same binding and run, ATTACHED again;
 * P3 a message after reopening continues the same conversation (the model receives the earlier turns);
 * P4 the run's stored history (the desktop's history read) holds the user messages, agent text and tool calls of all turns;
 * P5 refusals: reopening an unknown binding; sending to an ended binding without reopening.
 */
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer, type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  builtServerEntry,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../fixtures/application-configuration/build-package.mjs";

type Json = Record<string, any>;
const ENABLED = fs.existsSync(builtServerEntry) && process.platform !== "win32";
const NATIVE_KEY = "p789-native";
const receipt: Json = {};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = 90_000): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) { last = await read(); if (accept(last)) return last; await sleep(300); }
  throw new Error(`Timed out waiting for ${label}; last: ${JSON.stringify(last)?.slice(0, 1500)}`);
};
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part: Json) => part?.text ?? "").join("") : JSON.stringify(content ?? "");

const EXTRA_WRAPPER = `import base from "./probe-entry-789.mjs";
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
    terminateProbe: async (input, context) => ({ binding: await context.agentExecution.terminate(input.bindingId) }),
    reopenProbe: async (input, context) => {
      try { return { binding: await context.agentExecution.reopen(input.bindingId), error: null }; }
      catch (error) { return { binding: null, error: String(error?.message ?? error) }; }
    },
    trySendProbe: async (input, context) => {
      try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: null }, input: { text: input.text } }); return { error: null }; }
      catch (error) { return { error: String(error?.message ?? error) }; }
    },
    getProbe: async (input, context) => ({ binding: await context.agentExecution.get(input.bindingId) }),
  },
};
`;

const describeIf = ENABLED ? describe : describe.skip;
describeIf("PROTOTYPE autobyteus-789 chat contract", () => {
  const requests: Json[] = [];
  let lm: Server; let lmOrigin = ""; let server: Awaited<ReturnType<typeof startBuiltTestServer>>;
  let runtimeRoot = ""; let applicationId = ""; let pagePath = "";
  const folders: string[] = [];
  const folder = (label: string) => { const f = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `p789-${label}-`))); folders.push(f); return f; };
  const gql = async (query: string, variables: Json = {}) => {
    const r = await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const b = await r.json() as Json; if (b.errors?.length) throw new Error(JSON.stringify(b.errors)); return b.data as Json;
  };
  const rest = async (method: string, route: string, body?: unknown) => {
    const r = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const t = await r.text(); return { status: r.status, body: t ? JSON.parse(t) : null };
  };
  const q = async (name: string, input: unknown) => {
    const a = await rest("POST", `${pagePath}/backend/queries/${name}`, { input });
    expect(a.status, JSON.stringify(a.body)).toBe(200); return a.body.result as Json;
  };

  beforeAll(async () => {
    lm = createServer(async (req, res) => {
      if (req.method === "GET") { res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] })); return; }
      let raw = ""; for await (const c of req) raw += c; const body = JSON.parse(raw) as Json; requests.push(body);
      const last = (body.messages as Json[]).at(-1) ?? {}; const lastText = textOf(last.content);
      const call = last.role === "user" ? /NATIVE_CALL:(\{.*\})/s.exec(lastText) : null;
      res.writeHead(200, { "content-type": "text/event-stream" });
      const base = { id: `p-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model };
      const choices = call
        ? [{ index: 0, delta: { role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: "function", function: { name: JSON.parse(call[1]!).name, arguments: JSON.stringify(JSON.parse(call[1]!).arguments) } }] }, finish_reason: null }, { index: 0, delta: {}, finish_reason: "tool_calls" }]
        : [{ index: 0, delta: { role: "assistant", content: last.role === "tool" ? `CALLED:${lastText.slice(0, 200)}` : `REPLY:${lastText.slice(0, 40)}` }, finish_reason: null }, { index: 0, delta: {}, finish_reason: "stop" }];
      for (const ch of choices) res.write(`data: ${JSON.stringify({ ...base, choices: [ch] })}\n\n`);
      res.end("data: [DONE]\n\n");
    });
    await new Promise<void>((r) => lm.listen(0, "127.0.0.1", r));
    lmOrigin = `http://127.0.0.1:${(lm.address() as { port: number }).port}`;
    runtimeRoot = path.join(testRuntimeRoot, `p789-${Date.now()}`);
    server = await startBuiltTestServer({ runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 240_000,
      environment: { HOME: folder("home"), OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: lmOrigin } });
    await gql("mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }", { p: "LMSTUDIO", r: "autobyteus" });
    const models = ((await gql("query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }", { r: "autobyteus" }))
      .providerModelCatalogSnapshots as Json[]).flatMap((s) => (s.llmModels as Json[]).map((m) => m.modelIdentifier as string));
    const model = models.find((id) => id.startsWith(`${NATIVE_KEY}:`))!;
    const built = buildConfigurationProbePackage({ destination: path.join(folder("pkg"), "package"), agent: true, runtimeKind: "autobyteus", model });
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "probe-entry-789.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), EXTRA_WRAPPER);
    const soloConfig = path.join(built.applicationRoot, "agents", "probe-solo", "agent-config.json");
    const config = JSON.parse(fs.readFileSync(soloConfig, "utf8")); config.toolNames = ["search_with_key"]; fs.writeFileSync(soloConfig, JSON.stringify(config));
    const imported = await gql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`, { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    const packageId = (imported.importApplicationPackage as Json[]).find((e) => e.applicationCount > 0)?.packageId;
    applicationId = ((await gql("{ listApplications { id localApplicationId packageId } }")).listApplications as Json[])
      .find((a) => a.packageId === packageId && a.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id;
    expect((await rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`)).status).toBe(200);
    pagePath = (await rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`)).body.pagePath;
  }, 300_000);

  afterAll(async () => {
    const out = process.env.P789_RECEIPT; if (out) fs.writeFileSync(out, JSON.stringify(receipt, null, 2));
    if (server?.child.exitCode === null) await server.stop().catch(() => server.child.kill("SIGKILL"));
    lm?.closeAllConnections(); await new Promise<void>((r) => lm ? lm.close(() => r()) : r());
    if (runtimeRoot) removeOwnedTestRuntime(runtimeRoot);
    for (const f of folders) fs.rmSync(f, { recursive: true, force: true });
  }, 120_000);

  it("walks start, activity, end, reopen, continue, history and refusals", async () => {
    const started = await q("launchProbeAgentRun", { launchRequestId: `p789-${randomBytes(4).toString("hex")}`, text: "FIRST hello" });
    const { bindingId, agentRunId } = started as { bindingId: string; agentRunId: string };
    await waitUntil("turn 1 answered", () => requests.length, (n) => n >= 1);
    await q("watchProbe", { bindingId });
    await q("sendProbeInput", { bindingId, text: 'NATIVE_CALL:{"name":"search_with_key","arguments":{}}' });
    const events1 = await waitUntil("tool activity and turn end", async () => (await q("probeEvents", {})).events as Json[],
      (events) => events.some((e) => e.type === "TOOL_FINISHED") && events.some((e) => e.type === "TURN_COMPLETED"));
    receipt.P1_events = events1;
    expect(events1.find((e) => e.type === "TOOL_STARTED")).toMatchObject({ toolName: expect.stringContaining("search_with_key") });

    // P5a: send to an ended binding without reopening is refused; P2: reopen.
    const ended = await q("terminateProbe", { bindingId });
    receipt.P2_terminated = ended.binding?.status;
    await waitUntil("binding TERMINATED", async () => (await q("getProbe", { bindingId })).binding?.status, (s) => s === "TERMINATED");
    receipt.P5_sendToEnded = (await q("trySendProbe", { bindingId, text: "should be refused" })).error;
    receipt.P5_reopenUnknown = (await q("reopenProbe", { bindingId: "no-such-binding" })).error;
    const reopened = await q("reopenProbe", { bindingId });
    receipt.P2_reopened = { status: reopened.binding?.status, runId: reopened.binding?.runtime?.agentRunId, error: reopened.error };
    receipt.P2_statusAfterWait = await waitUntil("binding ATTACHED after reopen", async () => (await q("getProbe", { bindingId })).binding?.status, (s) => s === "ATTACHED", 30_000).catch((e) => String(e));
    expect(reopened.binding?.runtime?.agentRunId).toBe(agentRunId);

    // P3: continue with context.
    const before = requests.length;
    await q("watchProbe", { bindingId });
    await q("sendProbeInput", { bindingId, text: "SECOND after reopen" });
    await waitUntil("turn after reopen", () => requests.length, (n) => n > before);
    const continued = requests.at(-1)!.messages as Json[];
    receipt.P3_modelSawEarlierTurns = continued.map((m) => `${m.role}:${textOf(m.content).slice(0, 60)}`);
    expect(continued.some((m) => textOf(m.content).includes("FIRST hello"))).toBe(true);
    await sleep(1500);

    // P4: stored history of the app run.
    const page = (await gql(`query($id: String!) { agentRunHistoryPage(agentRunId: $id) { frames earlier } }`, { id: agentRunId })).agentRunHistoryPage as Json;
    receipt.P4_historyFrames = (page.frames as Json[]).map((f) => ({ type: f.type, keys: Object.keys(f.payload ?? f).slice(0, 12), sample: JSON.stringify(f).slice(0, 300) }));
    receipt.P4_earlier = page.earlier;
    receipt.P2_eventsAfterReopen = ((await q("probeEvents", {})).events as Json[]).slice(events1.length);
  }, 300_000);
});
