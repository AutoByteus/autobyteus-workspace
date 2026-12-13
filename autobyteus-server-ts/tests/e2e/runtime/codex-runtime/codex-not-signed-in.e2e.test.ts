import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import type { FastifyInstance } from "fastify";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { buildE2eClientCommandIds } from "../../helpers/websocket-command-helpers.js";

/**
 * A Codex agent on a node where Codex is not signed in (autobyteus-22 AC-B1, AC-B5, REQ-B3, QR-002).
 *
 * Purpose: the real `codex app-server` answers the turn with a 401 and retries ("Reconnecting… n/5"); the server reads
 * the account on the thread's own app server, interrupts the turn and shows one RUNTIME_NOT_SIGNED_IN error with
 * Codex's own 401 text as details, within seconds, and the user can send again. Runs through the real server, Codex
 * backend, run stream and agent WebSocket.
 * Prerequisites: the `codex` CLI on PATH and network access to api.openai.com. No login and no provider spend: the
 * server's Codex gets an empty temporary CODEX_HOME, so every request is refused with 401.
 * Gate: RUN_CODEX_E2E=1.
 * Command: RUN_CODEX_E2E=1 [CODEX_NOT_SIGNED_IN_E2E_EVIDENCE_DIR=<dir>] pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/codex-runtime/codex-not-signed-in.e2e.test.ts --no-watch
 * Case: two messages on one run, each ending in exactly one terminal RUNTIME_NOT_SIGNED_IN error and no
 * reconnect, turn-failed or thread-failed error.
 */
const codexBinaryReady = spawnSync("codex", ["--version"], { stdio: "ignore" }).status === 0;
const suite = codexBinaryReady && process.env.RUN_CODEX_E2E === "1" ? describe : describe.skip;
const evidenceDir = process.env.CODEX_NOT_SIGNED_IN_E2E_EVIDENCE_DIR?.trim() || null;
const NOT_SIGNED_IN_TEXT =
  "Codex App Server isn't signed in on the node this agent runs on. Sign in to Codex App Server in Settings → Agent Runtimes for that node.";
/** Codex's own retries end after about 19 s; the error must come well before that (QR-002). */
const PROMPT_ERROR_BOUND_MS = 12_000;
/** Time after the error in which a late Codex error or reconnect notice would have arrived. */
const QUIET_AFTER_ERROR_MS = 25_000;
type Wire = { at: number; type: string; payload: Record<string, unknown> };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

suite("Codex not signed in on the node: one clear error per turn (live app server, no login)", () => {
  let dataDir = "";
  let codexHome = "";
  let originalCodexHome: string | undefined;
  let app: FastifyInstance | null = null;
  let url: URL;
  let definitionId = "";
  const runIds: string[] = [];
  const sockets: WebSocket[] = [];
  const graphql = async <T>(query: string, variables?: Record<string, unknown>): Promise<T> => {
    const response = await fetch(new URL("/graphql", url), { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: Array<{ message: string }> };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };

  beforeAll(async () => {
    dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "codex-not-signed-in-e2e-"));
    // Outside /tmp's top level, so Codex can create its helper aliases there; empty, so Codex has no login.
    codexHome = path.join(dataDir, "codex-home");
    await fs.mkdir(codexHome);
    await fs.mkdir(path.join(dataDir, "workspace"));
    originalCodexHome = process.env.CODEX_HOME;
    process.env.CODEX_HOME = codexHome;
    await fs.writeFile(path.join(dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    const started = await startStudioE2eRuntimeServer();
    app = started.fastify;
    url = started.mainUrl;
    definitionId = (await graphql<{ createAgentDefinition: { id: string } }>(
      "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name: "codex-not-signed-in-" + randomUUID(), role: "assistant", description: "Codex not signed in probe",
        instructions: "Reply exactly as asked. Do not use tools.", category: "runtime-e2e", toolNames: [] } }))
      .createAgentDefinition.id;
  }, 120_000);

  afterAll(async () => {
    for (const socket of sockets) if (socket.readyState === WebSocket.OPEN) socket.close();
    if (app) {
      for (const runId of runIds) await graphql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }",
        { id: runId }).catch(() => undefined);
      if (definitionId) await graphql("mutation($id: String!) { deleteAgentDefinition(id: $id) { success } }",
        { id: definitionId }).catch(() => undefined);
      await app.close();
    }
    if (originalCodexHome === undefined) delete process.env.CODEX_HOME;
    else process.env.CODEX_HOME = originalCodexHome;
    if (dataDir) await fs.rm(dataDir, { recursive: true, force: true });
  }, 120_000);

  /** A model the signed-out app server lists, else the testing guideline's live Codex model. */
  const codexModel = async (): Promise<string> => {
    const snapshots = (await graphql<{ providerModelCatalogSnapshots: Array<{ llmModels: Array<{ modelIdentifier: string }> }> }>(
      "query($runtimeKind: String) { providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }",
      { runtimeKind: "codex_app_server" }).catch(() => ({ providerModelCatalogSnapshots: [] }))).providerModelCatalogSnapshots;
    const ids = snapshots.flatMap((snapshot) => snapshot.llmModels.map((model) => model.modelIdentifier));
    return ["gpt-6.1-terra", ...ids].find((candidate) => ids.length === 0 || ids.includes(candidate)) ?? "gpt-6.1-terra";
  };

  it("ends each turn with one RUNTIME_NOT_SIGNED_IN error, Codex's 401 text as details, and lets the user send again (AC-B1, AC-B5)", async () => {
    const evidence: Record<string, unknown> = { case: "API-04", codexVersion: spawnSync("codex", ["--version"], { encoding: "utf8" }).stdout.trim() };
    try {
      const model = await codexModel();
      evidence.model = model;
      const created = await graphql<{ createAgentRun: { success: boolean; message: string; runId: string | null } }>(
        "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
        { input: { agentDefinitionId: definitionId, workspaceRootPath: path.join(dataDir, "workspace"),
          llmModelIdentifier: model, llmConfig: { reasoning_effort: "low" }, autoExecuteTools: false,
          runtimeKind: "codex_app_server" } });
      expect(created.createAgentRun.success, created.createAgentRun.message).toBe(true);
      const runId = created.createAgentRun.runId!;
      runIds.push(runId);
      evidence.runId = runId;
      const socket = new WebSocket(`ws://${url.hostname}:${url.port}/ws/agent/${runId}`);
      sockets.push(socket);
      const t0 = Date.now();
      const frames: Wire[] = [];
      socket.on("message", (raw: unknown) => {
        try {
          const parsed = JSON.parse(String(raw)) as { type?: unknown; payload?: unknown };
          if (typeof parsed.type === "string") frames.push({ at: Date.now() - t0, type: parsed.type,
            payload: parsed.payload && typeof parsed.payload === "object" && !Array.isArray(parsed.payload)
              ? parsed.payload as Record<string, unknown> : {} });
        } catch { /* Ignore only malformed diagnostic transport rows. */ }
      });
      await new Promise<void>((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
      const until = async (predicate: () => boolean, ms: number) => {
        const deadline = Date.now() + ms;
        while (Date.now() < deadline && !predicate()) await wait(100);
        return predicate();
      };
      const send = (content: string) => {
        const ids = buildE2eClientCommandIds();
        const start = frames.length;
        const sentAt = Date.now() - t0;
        socket.send(JSON.stringify({ type: "SEND_MESSAGE",
          payload: { ...ids, context_file_paths: [], image_urls: [], agent_run_id: runId, content } }));
        return { messageId: ids.message_id, start, sentAt };
      };
      const ack = (messageId: string) => frames.find((f) => f.type === "AGENT_COMMAND_ACK" && f.payload["message_id"] === messageId)?.payload;
      const errorsFrom = (start: number, end = frames.length) => frames.slice(start, end).filter((f) => f.type === "ERROR");
      const notSignedIn = (start: number) => errorsFrom(start).find((f) => f.payload["code"] === "RUNTIME_NOT_SIGNED_IN");
      const statuses = (start: number, end = frames.length) => frames.slice(start, end)
        .filter((f) => f.type === "AGENT_STATUS").map((f) => String(f.payload["status"] ?? ""));

      const turns: Array<Record<string, unknown>> = [];
      let end = 0;
      for (const content of ["Say hi.", "Say hi again."]) {
        const sent = send(content);
        if (end) expect(sent.start).toBeGreaterThanOrEqual(end);
        expect(await until(() => Boolean(ack(sent.messageId)), 60_000), "command ack").toBe(true);
        expect(ack(sent.messageId), JSON.stringify(ack(sent.messageId))).toMatchObject({ accepted: true });
        expect(await until(() => Boolean(notSignedIn(sent.start)), 60_000),
          JSON.stringify(frames.slice(sent.start).map((f) => [f.type, f.payload["code"], f.payload["message"]]))).toBe(true);
        const error = notSignedIn(sent.start)!;
        const elapsedMs = error.at - sent.sentAt;
        // Codex would keep retrying for ~19 s and then send its own error; wait past that before checking none came.
        await wait(QUIET_AFTER_ERROR_MS);
        end = frames.length;
        const turnErrors = errorsFrom(sent.start, end);
        const turnText = JSON.stringify(frames.slice(sent.start, end));
        turns.push({ content, elapsedMs, error: error.payload,
          errors: turnErrors.map((f) => ({ at: f.at, code: f.payload["code"], message: f.payload["message"] })),
          frames: frames.slice(sent.start, end).map((f) => ({ at: f.at, type: f.type, code: f.payload["code"],
            status: f.payload["status"], message: f.payload["message"] })) });

        expect(error.payload).toMatchObject({ code: "RUNTIME_NOT_SIGNED_IN", message: NOT_SIGNED_IN_TEXT,
          error_scope: "turn", error_effect: "terminal" });
        expect(String(error.payload["details"])).toMatch(/401/);
        expect(elapsedMs, "error within a few seconds of the send (QR-002)").toBeLessThan(PROMPT_ERROR_BOUND_MS);
        expect(turnErrors.length, JSON.stringify(turnErrors.map((f) => f.payload))).toBe(1);
        expect(turnText).not.toMatch(/Reconnecting/i);
        expect(turnText).not.toContain("CODEX_TURN_FAILED");
        expect(turnText).not.toContain("CODEX_THREAD_STATUS_FAILED");
        // No sign-in URL or code reaches the user (privacy rule).
        expect(turnText).not.toMatch(/auth\.openai\.com|\/oauth|device[_ ]?code|user_code/i);
        expect(statuses(sent.start, end), "the run ends the turn in error, from which the user can send again")
          .toContain("error");
        expect(statuses(sent.start, end).at(-1)).not.toBe("running");
      }
      evidence.turns = turns;
      evidence.result = "Pass";
    } catch (error) {
      evidence.result = "Fail"; evidence.error = String(error); throw error;
    } finally {
      if (evidenceDir) {
        await fs.mkdir(evidenceDir, { recursive: true });
        await fs.writeFile(path.join(evidenceDir, "API-04-codex-not-signed-in.json"), JSON.stringify(evidence, null, 2));
      }
    }
  }, 300_000);
});
