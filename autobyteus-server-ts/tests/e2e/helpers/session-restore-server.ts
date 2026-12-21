import fs from "node:fs/promises";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import WebSocket from "ws";
import { expect } from "vitest";
import {
  executeGraphql,
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { sendE2eSendMessageCommand } from "./websocket-command-helpers.js";
import { agentStreamFramesOf } from "./agent-stream-frames.js";

type Json = Record<string, any>;
type Wire = { type: string; payload: Json };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const EVIDENCE_DIR = process.env.LOST_SESSION_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
export const readRaw = (file: string): Json[] => {
  try { return readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json); } catch { return []; }
};
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 180_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { if (await check()) return; await wait(200); }
  throw new Error(`Timed out: ${label}`);
};
const findDir = (base: string, name: string): string | null => {
  if (!existsSync(base)) return null;
  const hit = readdirSync(base, { withFileTypes: true, recursive: true }).find((entry) => entry.isDirectory() && entry.name === name);
  return hit ? path.join(hit.parentPath, hit.name) : null;
};
/** One built server per runtime: its data root, its runtime home, its recorder, and the run helpers the cases share. */
export const liveServer = (label: string, runtimeEnvironment: (root: string) => Promise<Record<string, string>>) => {
  const suffix = `lost-session-live-${label}-${process.pid}-${Date.now()}`;
  const runtimeRoot = path.join(testRuntimeRoot, suffix);
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | null = null;
  let environment: Record<string, string> = {};
  const sockets: WebSocket[] = [];
  const outputs: string[] = [];
  const memory = (...parts: string[]) => path.join(runtimeRoot, "memory", ...parts);
  const gql = async <T = any>(query: string, variables: Record<string, unknown> = {}): Promise<T> => executeGraphql<T>(server!.serverUrl, query, variables);
  const launch = async (overrides: Record<string, string> = {}) => {
    server = await startBuiltTestServer({ runtimeRoot,
      environment: { ...environment, ...overrides } });
  };
  const stop = async () => {
    for (const socket of sockets.splice(0)) if (socket.readyState === WebSocket.OPEN) socket.close();
    if (server) { outputs.push(server.output()); await server.stop(); server = null; }
  };
  const serverLog = () => [...outputs, server?.output() ?? ""].join("\n");
  const failed = (message: Wire) => message.type === "ERROR" || (message.type === "AGENT_COMMAND_ACK" && message.payload.state !== "accepted");
  const turnEnded = (message: Wire) => message.type === "TURN_COMPLETED" || message.type === "TURN_INTERRUPTED";
  /** Opens the agent socket, sends one message, resolves once `until` holds; the socket stays open for the caller. */
  const open = async (runId: string, content: string, label: string, stopWhen: (messages: Wire[]) => boolean, options: { send?: boolean } = {}) => {
    const messages: Wire[] = [];
    let closed = false;
    const socket = new WebSocket(`ws://127.0.0.1:${new URL(server!.serverUrl).port}/ws/agent/${runId}`);
    sockets.push(socket);
    socket.on("message", (raw: unknown) => {
      try {
        // A SEGMENT_CONTENT_BATCH is its items (each a SEGMENT_CONTENT), as the web applies it.
        for (const frame of agentStreamFramesOf(JSON.parse(String(raw)) as never) as unknown as Array<{ type?: string; payload?: Json }>) {
          if (typeof frame.type === "string") messages.push({ type: frame.type, payload: frame.payload && typeof frame.payload === "object" ? frame.payload : {} });
        }
      } catch { /* diagnostic rows only */ }
    });
    socket.on("close", () => { closed = true; });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => messages.some((m) => m.type === "CONNECTED" || m.type === "ERROR") || closed, `${label}: CONNECTED`, 120_000);
    if (options.send !== false) sendE2eSendMessageCommand(socket, { agent_run_id: runId, content });
    await until(() => stopWhen(messages) || messages.some(failed) || closed, `${label}: outcome`, 300_000);
    return { socket, messages };
  };
  const send = async (runId: string, content: string, label: string) => {
    const { socket, messages } = await open(runId, content, label, (all) => all.some(turnEnded));
    await wait(500);
    socket.close();
    const text = messages.filter((m) => m.type === "SEGMENT_CONTENT").map((m) => String(m.payload.delta ?? "")).join("");
    return { messages, completed: messages.some(turnEnded), failures: messages.filter(failed).map((m) => m.payload), text };
  };
  const talk = async (runId: string, content: string, label: string) => {
    const outcome = await send(runId, content, label);
    expect(outcome.failures, `${label}: errors`).toEqual([]);
    expect(outcome.completed, `${label}: the turn ended`).toBe(true);
    return outcome;
  };
  const createRun = async (runtimeKind: string, llmModelIdentifier: string, name: string, llmConfig: Json | null = null, autoExecuteTools = true) => {
    const workspace = path.join(runtimeRoot, `workspace-${name}`);
    await fs.mkdir(workspace, { recursive: true });
    const definitionId = (await gql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name: `${name} ${randomUUID().slice(0, 6)}`, role: "assistant", description: "lost session live E2E",
        instructions: "Do what the user asks. Keep replies short.", category: "runtime-e2e", toolNames: [] } })).createAgentDefinition.id as string;
    const created = (await gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId: definitionId, runtimeKind, llmModelIdentifier, llmConfig, autoExecuteTools, workspaceRootPath: workspace } })).createAgentRun as Json;
    expect(created.success, created.message).toBe(true);
    const runId = created.runId as string;
    return { runId, dir: () => findDir(memory("agents"), runId)! };
  };
  const terminate = async (runId: string) =>
    expect((await gql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: runId })).terminateAgentRun.success).toBe(true);
  const pickModel = async (runtimeKind: string, preferred: string[]) => {
    const snapshots = (await gql("query($runtimeKind: String) { providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }",
      { runtimeKind })).providerModelCatalogSnapshots as Json[];
    const available = snapshots.flatMap((snapshot) => (snapshot.llmModels as Json[]).map((model) => model.modelIdentifier as string));
    const chosen = preferred.map((fragment) => available.find((id) => id.includes(fragment))).find(Boolean) ?? available[0];
    expect(chosen, `${runtimeKind} models: ${available.join(", ")}`).toBeTruthy();
    return chosen!;
  };
  const metadata = async (dir: string): Promise<Json> => JSON.parse(await fs.readFile(path.join(dir, "run_metadata.json"), "utf8")) as Json;
  const active = (dir: string) => readRaw(path.join(dir, "raw_traces_active.jsonl"));
  const completeSegments = (dir: string): Json[] => existsSync(path.join(dir, "raw_traces_manifest.json"))
    ? (JSON.parse(readFileSync(path.join(dir, "raw_traces_manifest.json"), "utf8")) as { segments: Json[] }).segments.filter((segment) => segment.status === "complete") : [];
  const renewalMarkers = (dir: string) => active(dir).filter((record) => String(record.correlation_id ?? "").startsWith("session_renewal:"));
  const keep = async (name: string, value: unknown) => {
    if (!EVIDENCE_DIR) return;
    await fs.mkdir(EVIDENCE_DIR, { recursive: true });
    await fs.writeFile(path.join(EVIDENCE_DIR, name), JSON.stringify(value, null, 2).replaceAll(runtimeRoot, "<RUNTIME_ROOT>"));
  };
  return {
    runtimeRoot, memory, gql, launch, stop, serverLog, open, send, talk, createRun, terminate, pickModel, metadata, active,
    completeSegments, renewalMarkers, keep,
    setUp: async () => { await fs.mkdir(path.join(runtimeRoot, "bin"), { recursive: true }); environment = await runtimeEnvironment(runtimeRoot);
      // The server only uses a recorder that answers `--version` (else it falls back to the real CLI, unrecorded).
      for (const recorder of Object.entries(environment).filter(([key]) => key.endsWith("_PATH") || key.endsWith("_COMMAND")).map(([, value]) => value)) {
        expect(spawnSync(recorder, ["--version"], { stdio: "ignore", timeout: 3000, env: { PATH: process.env.PATH, HOME: environment.HOME } }).status, `${recorder} answers --version`).toBe(0);
      }
      await launch(); },
    tearDown: async () => { try { await stop(); } finally { await removeOwnedTestRuntime(runtimeRoot); } },
  };
};
