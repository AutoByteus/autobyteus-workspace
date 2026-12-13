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
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { agentStreamFramesOf, waitConnected } from "../../helpers/agent-stream-frames.js";

// What a person sees when a standalone AGY run's model is not offered by the installed `agy` (autobyteus-706 REQ-005; the
// delegated-copy path is delegated-launch-config-defaults' DLC-003/DLC-006). Scripted, no inference: the fixture CLI
// tests/fixtures/agy-failure-cli.mjs offers its own model plus AGY_FAKE_EXTRA_MODELS while that is set, so a test retires a
// model by unsetting it (the product reads `agy models` when it checks).
// - UV-1: creating a run on a model the CLI does not offer is refused, and the answer names the model.
// - UV-2: a run created on an offered model, stopped, then its model retired: a message to it is refused before its runtime
//   starts: its command ack is not accepted and its status is `error`, both with the text that says what to do
//   (RUN_MODEL_NOT_OFFERED's wording); it does not start on another runtime or model.
// Run: env -i PATH="$PATH" HOME="$HOME" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$PWD/tests/fixtures/agy-failure-cli.mjs \
//   pnpm exec vitest run tests/e2e/runtime/antigravity-runtime/agy-unoffered-model-user-view.e2e.test.ts --no-watch
// AGY_UNOFFERED_MODEL_E2E_EVIDENCE_DIR=<dir> keeps the answers and frames as JSON. About 10 seconds.
const fakeCommand = process.env["ANTIGRAVITY_CLI_COMMAND"] ?? "";
const enabled = process.env["RUN_AGY_FAILURE_E2E"] === "1" && spawnSync(fakeCommand, ["--version"], { stdio: "ignore" }).status === 0;
type Wire = { type: string; payload: Record<string, unknown> };
const RETIRING = "uv-retiring-model";
const NEVER_OFFERED = "uv-never-offered-model";
const until = async <T>(probe: () => T | undefined | Promise<T | undefined>, label: string, seen: () => unknown, ms = 30_000): Promise<T> => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const value = await probe();
    if (value !== undefined) return value;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out waiting for ${label}; seen: ${JSON.stringify(seen()).slice(0, 3000)}`);
};

(enabled ? describe : describe.skip)("What a person sees when an AGY run's model is not offered (scripted)", () => {
  let dataDir = "";
  let workspace = "";
  let app: FastifyInstance;
  let url: URL;
  let definitionId = "";
  const runIds: string[] = [];
  const sockets: WebSocket[] = [];
  const evidence: Record<string, unknown> = {};
  const priorExtra = process.env["AGY_FAKE_EXTRA_MODELS"];
  const priorCase = process.env["AGY_FAKE_CASE"];
  const graphql = async <T>(query: string, variables?: Record<string, unknown>): Promise<T> => {
    const response = await fetch(new URL("/graphql", url), { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: Array<{ message: string }> };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  const createRun = (model: string) => graphql<{ createAgentRun: { success: boolean; message: string; runId: string | null } }>(
    "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
    { input: { agentDefinitionId: definitionId, workspaceRootPath: workspace, llmModelIdentifier: model, llmConfig: null,
      autoExecuteTools: true, runtimeKind: "antigravity_cli" } });
  const openStream = async (runId: string) => {
    const socket = new WebSocket(`ws://${url.host}/ws/agent/${runId}`);
    sockets.push(socket);
    const frames: Wire[] = [];
    socket.on("message", (raw: unknown) => { try { frames.push(...agentStreamFramesOf(JSON.parse(String(raw)))); } catch { /* not a frame */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await waitConnected(frames);
    return { frames, send: (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: runId, content }) };
  };

  beforeAll(async () => {
    process.env["AGY_FAKE_CASE"] = "linked_skills";
    process.env["AGY_FAKE_EXTRA_MODELS"] = RETIRING;
    dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "agy-unoffered-model-e2e-"));
    workspace = path.join(dataDir, "workspace");
    await fs.mkdir(workspace);
    await fs.writeFile(path.join(dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    const started = await startStudioE2eRuntimeServer();
    app = started.fastify;
    url = started.mainUrl;
    definitionId = (await graphql<{ createAgentDefinition: { id: string } }>(
      "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name: `uv-agent-${randomUUID().slice(0, 6)}`, role: "assistant", description: "Unoffered model user view",
        instructions: "Reply OK.", toolNames: [], category: "runtime-e2e" } })).createAgentDefinition.id;
  }, 120_000);

  afterAll(async () => {
    for (const socket of sockets) if (socket.readyState === WebSocket.OPEN) socket.close();
    if (url) {
      for (const runId of runIds) await graphql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: runId }).catch(() => undefined);
      if (definitionId) await graphql("mutation($id: String!) { deleteAgentDefinition(id: $id) { success } }", { id: definitionId }).catch(() => undefined);
    }
    if (app) await app.close();
    const dir = process.env["AGY_UNOFFERED_MODEL_E2E_EVIDENCE_DIR"];
    if (dir) { await fs.mkdir(dir, { recursive: true }); await fs.writeFile(path.join(dir, "agy-unoffered-model-user-view.json"), `${JSON.stringify(evidence, null, 2)}\n`); }
    if (dataDir) await fs.rm(dataDir, { recursive: true, force: true });
    if (priorExtra === undefined) delete process.env["AGY_FAKE_EXTRA_MODELS"]; else process.env["AGY_FAKE_EXTRA_MODELS"] = priorExtra;
    if (priorCase === undefined) delete process.env["AGY_FAKE_CASE"]; else process.env["AGY_FAKE_CASE"] = priorCase;
  }, 120_000);

  it("UV-1: a new run on a model the installed agy does not offer is refused, naming the model", async () => {
    const created = (await createRun(NEVER_OFFERED)).createAgentRun;
    evidence.uv1 = created;
    expect(created.success, JSON.stringify(created)).toBe(false);
    expect(created.runId).toBeNull();
    expect(created.message).toContain(NEVER_OFFERED);
  });

  it("UV-2: a stopped run whose model was retired is refused on its next message, saying what to do; nothing starts", async () => {
    const created = (await createRun(RETIRING)).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const runId = created.runId!;
    runIds.push(runId);
    const first = await openStream(runId);
    first.send("Hello. Marker UV-STARTED.");
    await until(() => first.frames.find((frame) => frame.type === "AGENT_STATUS" && frame.payload.status === "idle"
      && first.frames.some((busy) => busy.type === "AGENT_STATUS" && busy.payload.status === "running")), "the first turn finished",
      () => first.frames.map((frame) => frame.type));
    expect((await graphql<{ terminateAgentRun: { success: boolean } }>(
      "mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: runId })).terminateAgentRun.success).toBe(true);
    // The provider retires the model.
    process.env["AGY_FAKE_EXTRA_MODELS"] = "";
    const resume = await graphql<{ getAgentRunResumeConfig: { isActive: boolean; metadataConfig: { runtimeKind: string; llmModelIdentifier: string } } }>(
      "query($id: String!) { getAgentRunResumeConfig(runId: $id) { isActive metadataConfig { runtimeKind llmModelIdentifier } } }", { id: runId });
    const from = first.frames.length;
    first.send("Are you there? Marker UV-RESUME.");
    const refusal = await until(() => first.frames.slice(from).find((frame) => frame.type === "AGENT_COMMAND_ACK" && frame.payload.accepted === false),
      "the refusal of the resume", () => first.frames.slice(from));
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    const after = first.frames.slice(from);
    const resumeAfter = await graphql<{ getAgentRunResumeConfig: { isActive: boolean; metadataConfig: { runtimeKind: string; llmModelIdentifier: string } } }>(
      "query($id: String!) { getAgentRunResumeConfig(runId: $id) { isActive metadataConfig { runtimeKind llmModelIdentifier } } }", { id: runId });
    evidence.uv2 = { runId, resumeBefore: resume.getAgentRunResumeConfig, refusal, framesAfterTheMessage: after, resumeAfter: resumeAfter.getAgentRunResumeConfig };
    // The message is refused (its command ack) and the run shows an error status with the same text: what to do next.
    const text = `its saved model '${RETIRING}' is not offered by Antigravity CLI now. Stop it, then choose a runtime and model for`;
    expect(String(refusal.payload.message), JSON.stringify(refusal.payload)).toContain(text);
    expect(after.find((frame) => frame.type === "AGENT_STATUS" && frame.payload.status === "error")?.payload.error_message).toEqual(refusal.payload.message);
    // Nothing started: no running status, and the run keeps its own saved launch.
    expect(after.filter((frame) => frame.type === "AGENT_STATUS" && frame.payload.status === "running")).toEqual([]);
    expect(resumeAfter.getAgentRunResumeConfig).toMatchObject({ isActive: false, metadataConfig: { runtimeKind: "antigravity_cli", llmModelIdentifier: RETIRING } });
  }, 120_000);
});
