import { testClaudeEnv } from "../helpers/test-owned-claude.js";
import { prepareLiveHome } from "../helpers/live-test-home.js";
/**
 * AC-021: live, opt-in. A new node with only the test vault, no signed-in HOME.
 * Inspect availableAgentRuntimes before any prompts. D-25 requires a live block on
 * Codex, Claude, Antigravity or an ACP runtime, a usable Grok model and Claude Sonnet 5.5 as the router.
 * Prepare ISO_HOME and the sharing address first (TESTING.md#test-vault, Private HOME).
 * env -i PATH="$PATH" HOME="$ISO_HOME" TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT="$AUTOBYTEUS_TEST_VAULT" \
 *   RUN_BLOCKED_ROUTER_LIVE=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/model-routing/blocked-router-live.e2e.test.ts --no-watch
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import WebSocket from "ws";
import { describe, expect, it } from "vitest";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";
import { executeGraphql, removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";

const vault = capturedTestVaultSetting();
const gated = process.env.RUN_BLOCKED_ROUTER_LIVE === "1";
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
type Json = Record<string, any>;
const waitFor = async <T>(read: () => T | undefined, what: string, ms = 90_000): Promise<T> => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) {
    const value = read();
    if (value !== undefined) return value;
  }
  throw Error("Did not observe " + what);
};

describe.skipIf(!gated)("Live blocked working agent → Model Router", () => {
  it("AC-021 classified usage limit: Grok on the manual card, then an automatic switch", async (ctx) => {
    if (!vault) throw Error("This opt-in requires the read-only test vault.");
    const runtimeRoot = path.join(testRuntimeRoot, "blocked-router-" + randomUUID());
    const home = path.join(runtimeRoot, "home");
    const space = path.join(runtimeRoot, "space");
    for (const dir of [home, space]) await fs.mkdir(dir, { recursive: true });
    const sockets: WebSocket[] = [];
    let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
    try {
      prepareLiveHome(home);
      server = await startBuiltTestServer({ runtimeRoot, testVaultSetting: vault, environment: {
        ...await testClaudeEnv(home),
        OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
      } });
      const base = server.serverUrl;
      const gql = (query: string, variables = {}) => executeGraphql<Json>(base, query, variables);
      const native = "autobyteus";
      const available = async () => {
        const { availableAgentRuntimes: report } = await gql("{availableAgentRuntimes}");
        const providers = report.agentRuntimes.find((entry: Json) => entry.runtime === native)?.providers ?? [];
        const models = (name: string): Json[] => {
          const values = providers.find((p: Json) => p.provider === name)?.models;
          return Array.isArray(values) ? values : [];
        };
        // Native provider failures are not classified as usage limits (FU-004).
        const classified = ["codex_app_server", "claude_agent_sdk", "antigravity_cli", "deepseek_harness", "grok_build"];
        const candidates = report.agentRuntimes.flatMap((entry: Json) =>
          classified.includes(entry.runtime) && Array.isArray(entry.models)
            ? entry.models.filter((m: Json) => m.blocked).map((m: Json) => ({ ...m, runtime: entry.runtime }))
            : []);
        const source = candidates[0];
        const target = models("Grok").find(m => !m.blocked);
        console.log("314: live read", report.checkedAt, source?.runtime, source?.id, source?.blocked?.by, target?.id);
        return { source, target };
      };
      const { source, target } = await available();
      if (!source) return ctx.skip("Not Tested: no blocked model on a classified runtime");
      if (!target) throw Error("No usable Grok target");
      const { providerModelCatalogSnapshots: snapshots } = await gql(
        '{providerModelCatalogSnapshots(runtimeKind:"claude_agent_sdk"){llmModels{modelIdentifier canonicalName}}}');
      const sonnet = snapshots.flatMap((s: Json) => s.llmModels).find((m: Json) => m.canonicalName === "claude-sonnet-5-5");
      expect(sonnet).toBeDefined();
      const status = (await gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"claude_agent_sdk",llmModelIdentifier:$m)}',
        { m: sonnet.modelIdentifier })).setModelRouterLaunch;
      expect(status).toMatchObject({ enabled: true, active: true });
      console.log("314: router", sonnet.canonicalName, status.active);
      const send = async (id: string, content: string) => {
        const ws = new WebSocket(base.replace(/^http/, "ws") + "/ws/agent/" + id);
        sockets.push(ws);
        const frames: Json[] = [];
        ws.on("message", data => frames.push(JSON.parse(data.toString())));
        await waitFor(() => frames.find(row => row.type === "CONNECTED"), "agent connection");
        sendE2eSendMessageCommand(ws, { agent_run_id: id, content });
        return frames;
      };
      const router = (await gql("mutation{openModelRouterAgent}")).openModelRouterAgent;
      const teaching = await send(router, "For this disposable test node, always choose AutoByteus " + target.id
        + " for a usage limit if available. Save that preference and briefly confirm.");
      const end = await waitFor(() => teaching.find(row => ["TURN_FAILED","TURN_COMPLETED"].includes(row.type)), "preference");
      expect(end.type).toBe("TURN_COMPLETED");
      for (const auto of [false, true]) {
        const current = await available();
        expect(current.source?.runtime).toBe(source.runtime);
        expect(current.source?.id).toBe(source.id);
        expect(current.target?.id).toBe(target.id);
        await gql("mutation($e:Boolean!){setModelRoutingAutoApprove(enabled:$e)}", { e: auto });
        const definition = (await gql("mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}", {
          i: { name: auto ? "Automatic" : "Manual", role: "writer", description: "Test", instructions: "Answer in one word.", toolNames: [] },
        })).createAgentDefinition.id;
        const run = (await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success runId}}", {
          i: { agentDefinitionId: definition, runtimeKind: source.runtime, llmModelIdentifier: source.id,
            workspaceRootPath: space, autoExecuteTools: true },
        })).createAgentRun;
        expect(run.success).toBe(true);
        const frames = await send(run.runId, "Reply only OK.");
        const failed = await waitFor(() => frames.find(row => ["TURN_FAILED","TURN_COMPLETED"].includes(row.type)), "source failure");
        expect(failed.type).toBe("TURN_FAILED");
        const payload = failed.payload;
        console.log("314: failed", payload.runtime_kind, payload.llm_model_identifier, payload.code, payload.error_kind,
          "balance/quota/limit message", /balance|credit|quota|limit|insufficient|exhausted/i.test(payload.message));
        const latest = () => frames.filter(f => f.type === "TURN_FAILED" && f.payload.turn_id === payload.turn_id).at(-1)?.payload;
        const requests = async () => (await gql("{modelRoutingRequests(limit:10)}")).modelRoutingRequests.requests as Json[];
        try {
          await waitFor(() => latest()?.error_kind ?? undefined, "usage-limit classification", 45_000);
        } finally {
          console.log("314: terminal classifications", frames.filter(r => r.type === "TURN_FAILED").map(r => r.payload.error_kind),
            "proposal events", frames.filter(f => f.type === "SWITCH_PROPOSAL_UPDATED").length, "requests", (await requests()).length);
        }
        expect(latest().error_kind).toBe("usage_limit");
        if (!auto) {
          const ready = await waitFor(() => frames.find(f => f.type === "SWITCH_PROPOSAL_UPDATED" && f.payload.status === "ready"),
            "card ready", 620_000);
          expect(ready.payload).toMatchObject({ turn_id: payload.turn_id, proposed_by: "model_router",
            proposal: { runtimeKind: native, llmModelIdentifier: target.id } });
        } else {
          await waitFor(() => frames.find(f => f.type === "TURN_COMPLETED"), "automatic continuation", 700_000);
          const meta = JSON.parse(await fs.readFile(path.join(runtimeRoot, "memory/agents", run.runId, "run_metadata.json"), "utf8"));
          expect(meta.llmModelIdentifier).toBe(target.id);
        }
        const records = (await requests()).filter(r => r.agents.some((a: Json) => a.agentDefinitionId === definition));
        expect(records).toMatchObject([{ kind: "usage_limit", outcome: "answered", routerRunId: router,
          choices: [{ runtimeKind: native, llmModelIdentifier: target.id }] }]);
      }
    } finally {
      sockets.forEach(s => s.terminate());
      try { await server?.stop(); } finally { await removeOwnedTestRuntime(runtimeRoot); }
    }
  }, 1_800_000);
});
