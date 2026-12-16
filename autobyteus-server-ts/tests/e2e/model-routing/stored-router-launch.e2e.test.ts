/**
 * AC-018 / ASM-001: exercise the save itself, not just the next router request.
 * Built Studio, real owner Stop/switch, scripted persistent AGY and Codex processes.
 * env -i PATH="$PATH" HOME=<private-temp> TMPDIR="$TMPDIR" RUN_STORED_ROUTER_E2E=1 \
 *   pnpm -C autobyteus-server-ts exec vitest run tests/e2e/model-routing/stored-router-launch.e2e.test.ts --no-watch
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import WebSocket from "ws";
import { describe, expect, it } from "vitest";
import { executeGraphql, removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";

const fixtures = path.resolve(__dirname, "../../fixtures");
const agy = { runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-3.8-flash-low" };
const codex = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-e2e" };
type Json = Record<string, any>;
const read = async (file: string): Promise<Json> => JSON.parse(await fs.readFile(file, "utf8"));
const lines = async (file: string): Promise<Json[]> =>
  (await fs.readFile(file, "utf8")).trim().split("\n").map(line => JSON.parse(line));
const alive = (pid: number) => {
  try { process.kill(pid, 0); return true; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === "ESRCH") return false; throw e; }
};

const talk = async (base: string, agentRunId: string, content: string) => {
  const ws = new WebSocket(base.replace(/^http/, "ws") + "/ws/agent/" + agentRunId);
  const frames: Json[] = [];
  ws.on("message", data => frames.push(JSON.parse(data.toString())));
  try {
    await expect.poll(() => frames.some(f => f.type === "CONNECTED"), { timeout: 30_000 }).toBe(true);
    sendE2eSendMessageCommand(ws, { agent_run_id: agentRunId, content });
    await expect.poll(() => frames.find(f => ["TURN_FAILED","TURN_COMPLETED"].includes(f.type))?.type, {
      timeout: 30_000,
    }).toBe("TURN_COMPLETED");
  } finally { ws.terminate(); }
};

describe.skipIf(process.env.RUN_STORED_ROUTER_E2E !== "1" || process.platform === "win32")("Stored Model Router", () => {
  it.each([true, false])("AC-018 save stops the old process and Talk restores the same run (routing=%s)", async enabled => {
    const runtimeRoot = path.join(testRuntimeRoot, "router-owner-" + randomUUID());
    const home = path.join(runtimeRoot, "home");
    await fs.mkdir(home, { recursive: true });
    const processes = path.join(home, "processes.jsonl");
    const inputs = path.join(home, "inputs.jsonl");
    const selection = path.join(runtimeRoot, "model-routing/model-router-agent.json");
    let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
    try {
      server = await startBuiltTestServer({ runtimeRoot, environment: {
        HOME: home, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        ANTIGRAVITY_CLI_COMMAND: path.join(fixtures, "agy-failure-cli.mjs"),
        AGY_FAKE_CASE: "linked_skills", AGY_FAKE_PROCESS_LOG: processes,
        CODEX_APP_SERVER_COMMAND: path.join(fixtures, "codex-usage-limit-app-server.mjs"),
        CODEX_FAKE_MODEL: codex.llmModelIdentifier, CODEX_FAKE_LOG: inputs,
      } });
      const base = server.serverUrl;
      const gql = (query: string, variables = {}) => executeGraphql<Json>(base, query, variables);
      const save = async (launch: typeof agy, effort?: string) => (await gql(
        "mutation($r:String!,$m:String!,$c:JSON){setModelRouterLaunch(runtimeKind:$r,llmModelIdentifier:$m,llmConfig:$c)}",
        { r: launch.runtimeKind, m: launch.llmModelIdentifier, c: effort ? { reasoning_effort: effort } : null },
      )).setModelRouterLaunch;
      const open = async (): Promise<string> => (await gql("mutation{openModelRouterAgent}")).openModelRouterAgent;
      await save(agy);
      const id = await open();
      const meta = () => read(path.join(runtimeRoot, "memory/agents", id, "run_metadata.json"));
      const seed = "Keep the Marigold preference " + randomUUID();
      await talk(base, id, seed);
      expect((await meta()).startedAt).toBeTruthy();
      if (!enabled) await gql("mutation{setModelRoutingEnabled(enabled:false)}");
      const launches = (await lines(processes)).filter(row => row.event === "launch");
      expect(launches).toHaveLength(1);
      const pid = launches[0]!.pid;
      expect(alive(pid)).toBe(true);

      const saved = await save(codex, "low");
      await expect.poll(() => alive(pid), { timeout: 10_000 }).toBe(false);
      const stored = await read(selection);
      const pending = await meta();
      console.log("314: save", JSON.stringify({ enabled, id, pid, alive: alive(pid), stored, pending: pending.pendingRuntimeSwitch }));
      expect(saved).toMatchObject({ enabled, agentRunId: id });
      expect(stored).toMatchObject({ runId: id, ...codex });
      expect(pending).toMatchObject({ ...codex, pendingRuntimeSwitch: { from: agy } });

      expect(await open()).toBe(id);
      await talk(base, id, "Recall the preference.");
      const restored = await lines(inputs);
      expect(restored).toHaveLength(1);
      const first = restored[0]!;
      expect(first.effort).toBe("low");
      expect(first.text).toContain("[System: runtime hand-over]");
      const journal = /read (\/\S+\/work_journal\/work_journal_\d+\.md) completely/.exec(first.text)?.[1];
      expect(journal).toBeTruthy();
      expect(journal!.startsWith(runtimeRoot + path.sep)).toBe(true);
      expect(await fs.readFile(journal!, "utf8")).toContain(seed);
      expect((await meta()).pendingRuntimeSwitch).toBeFalsy();

      // Same launch with a settings edit is committed on this run, not a new conversation.
      expect((await save(codex, "high")).agentRunId).toBe(id);
      expect(await meta()).toMatchObject({ ...codex, llmConfig: { reasoning_effort: "high" } });
      expect(await open()).toBe(id);
      await talk(base, id, "Use the updated effort.");
      expect((await lines(inputs)).at(-1)?.effort).toBe("high");

      // Two changes before the first can restore: a pending handover cannot be overwritten.
      expect((await save(agy)).agentRunId).toBe(id);
      expect((await meta()).pendingRuntimeSwitch).toMatchObject({ from: codex });
      const fresh = await save(codex, "medium");
      expect(fresh.agentRunId).toBeTruthy();
      expect(fresh.agentRunId).not.toBe(id);
      expect((await read(selection)).runId).toBe(fresh.agentRunId);
      expect(await open()).toBe(fresh.agentRunId);
      await talk(base, fresh.agentRunId, "New conversation.");
      const next = (await lines(inputs)).at(-1)!;
      expect(next.text).not.toContain("[System: runtime hand-over]");
      expect(next.effort).toBe("medium");
      expect((await gql("{modelRoutingRequests(limit:10)}")).modelRoutingRequests.requests).toEqual([]);
      console.log("314: restored", JSON.stringify({ id, journalMatched: true, efforts: ["low","high"], freshId: fresh.agentRunId,
        freshEffort: next.effort, requests: 0 }));
    } finally {
      try { await server?.stop(); } finally { await removeOwnedTestRuntime(runtimeRoot); }
    }
  }, 160_000);
});
