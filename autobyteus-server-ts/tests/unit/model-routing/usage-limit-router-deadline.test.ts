import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import type { TurnFailureRecord } from "../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { ModelRouter } from "../../../src/model-routing/services/model-router.js";
import { ModelRouterAgent } from "../../../src/model-routing/services/model-router-agent.js";
import { SwitchProposals } from "../../../src/model-routing/services/switch-proposals.js";
import { FallbackChooser } from "../../../src/model-routing/services/fallback-chooser.js";
import { nodeFacts, requestFacts, testSessions } from "./model-routing-fixtures.js";

const barrier = () => {
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  return { promise, resolve };
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

// autobyteus-771 AR-002: startup and waiting for an answer share one budget. No actual provider or host delay.
it.each(["silent", "starting"])("stores the usage-limit fallback before the card stops asking when the router is %s", async phase => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "proposal-clock-"));
  vi.useFakeTimers();
  vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "true");
  vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_RUNTIME", "claude_agent_sdk");
  vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_MODEL", "sonnet");
  const started = Date.now();
  const elapsed = () => Date.now() - started;
  const data = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol", blockedModels: ["gpt-sol"], resetAt: null };
  const root = { kind: "agent", runId: "writer" } as const;
  const turn: TurnFailureRecord = { ...data, ts: started / 1000, turnId: "turn", errorKind: "usage_limit", code: "LIMIT", message: "weekly limit" };
  const entered = barrier();
  const ready = barrier();
  const posted = barrier();
  const run = { runId: "router", isActive: () => true, getStatusSnapshot: () => ({ status: "idle" }), subscribeToEvents: () => () => {},
    postUserMessage: async () => { posted.resolve(); return { accepted: true, turnId: null }; } };
  const agent = new ModelRouterAgent({
    stateDir: dir, internalWorkspaces: { pathFor: () => dir },
    agentRuns: { terminateAgentRunAsOwner: vi.fn(), switchRuntimeInPlaceAsOwner: vi.fn(), getRunMetadata: vi.fn(),
      createAgentRun: async () => { entered.resolve(); await ready.promise; return { runId: run.runId } as never; },
      getAgentRun: () => run as never, resolveCommandReadyAgentRun: async () => run as never,
    },
  });
  const startup = vi.spyOn(agent, "ensureRun");
  const readNodeRuntimes = async () => nodeFacts();
  const router = new ModelRouter({ ...requestFacts, agent, readNodeRuntimes,
    sessions: testSessions() });
  const chooser = new FallbackChooser({ readNodeRuntimes, router,
    history: { launchesOf: async () => [], launchesOfNode: async () => [] } });
  const updates: number[] = [];
  const publish = () => { updates.push(elapsed()); };
  const service = new SwitchProposals({ chooser, publish, failures: { openFailureOf: async () => turn }, failureOf: () => turn,
    facts: { of: async () => ({ memoryDir: dir, agentDefinitionId: "writer", applicationOwned: false, workspaceRootPath: dir }) } });
  const card = () => service.proposalFor(root, root.runId, turn.turnId);
  try {
    const work = service.propose({ kind: "usage_limit_reached", agentRunId: root.runId, at: new Date(started).toISOString(), data },
      { agentDefinitionId: "writer", agentName: "Writer", agentDescription: null, runKind: "root_held", workspaceRootPath: dir });
    await entered.promise;
    if (phase === "silent") {
      ready.resolve();
      await posted.promise;
    }
    await vi.advanceTimersByTimeAsync(594_999);
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES", "1");
    expect(await card()).toMatchObject({ status: "asking", revision: started * 1_000 + 1, askUntil: started + 600_000 });
    const before = await card();
    await vi.advanceTimersByTimeAsync(1);
    await work;
    await vi.advanceTimersByTimeAsync(5_000);
    const atClose = await card();
    expect(before.status).toBe("asking");
    expect(atClose).toMatchObject({ status: "ready", proposedBy: "node_fallback", routerFailure: { code: "TIME_LIMIT" } });
    expect(updates).toEqual([0, 595_000]);
    ready.resolve();
    await work;
    expect(await card()).toEqual(atClose);
  } finally {
    ready.resolve();
    // The request deadline does not cancel the shared agent startup. Join its state-file write before removing the directory.
    await Promise.all(startup.mock.results.map(result => result.value));
    await fs.rm(dir, { recursive: true, force: true });
  }
}, 15_000);
