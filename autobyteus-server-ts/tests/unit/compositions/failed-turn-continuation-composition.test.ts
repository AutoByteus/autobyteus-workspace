import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { composeFailedTurnContinuation } from "../../../src/compositions/failed-turn-continuation-composition.js";
import { AgentRunMetadataStore } from "../../../src/run-history/store/agent-run-metadata-store.js";
import { AgentMemoryLayout } from "../../../src/agent-memory/store/agent-memory-layout.js";
import { continuationOverUnattachedRecorder, agentRootDouble, teamRootDouble, RunTraceFixture } from "../../helpers/turn-failure-fakes.js";
import { CONTINUE_TEXT } from "../../../src/agent-execution/domain/continue-notice-text.js";

/**
 * autobyteus-83 SR-014: the composition binds the root a handler restored to the agent the continuation acts on. A standalone
 * run's and an Org agent unit's folder is the run's stored one (it holds before the agent is ready); a Team member's is its
 * root's placement. Real metadata store, real binder; the roots are doubles at their own public API.
 */
const memories: string[] = [];
afterEach(async () => { await Promise.all(memories.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });

const composed = async () => {
  const memory = await fs.mkdtemp(path.join(os.tmpdir(), "failed-turn-composition-"));
  memories.push(memory);
  const roots = new Map<string, unknown>();
  const real = continuationOverUnattachedRecorder();
  const standaloneRuns = { inputRefusal: vi.fn(async () => null), resolveRoot: vi.fn(async (id: string) => roots.get(id) ?? null) };
  const composition = composeFailedTurnContinuation({ launchChanged: vi.fn(), memoryDir: memory, claims: real.claims, personSwitches: real.personSwitches, standaloneRuns: standaloneRuns as never });
  const writeStored = (runId: string, memoryDir: string) => new AgentRunMetadataStore(memory).writeMetadata(runId, { runId, agentDefinitionId: "d", address: "/a",
    workspaceRootPath: "/w", memoryDir, llmModelIdentifier: "m", llmConfig: null, autoExecuteTools: true, runtimeKind: "autobyteus", platformAgentRunId: null } as never);
  return { memory, roots, real, standaloneRuns, composition, writeStored };
};

describe("composeFailedTurnContinuation", () => {
  it("a standalone run's agent is bound to its stored folder, through the root the manager resolved (not ready yet)", async () => {
    const traces = new RunTraceFixture("composition-standalone-");
    try {
      traces.user("turn-1").failure("turn-1");
      const { roots, real, composition, writeStored } = await composed();
      await writeStored("run-1", traces.dir);
      const root = agentRootDouble("run-1");
      roots.set("run-1", root);
      expect(real.recorder.memoryDirOf("run-1")).toBeNull();
      const answered = await composition.agentStreamCommand.run("run-1", { turn_id: "turn-1", switch_to: null });
      expect(answered.payload).toMatchObject({ agent_run_id: "run-1", turn_id: "turn-1", outcome: "accepted" });
      expect(root.postAgentUserMessage).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: expect.objectContaining({ content: CONTINUE_TEXT }) }));
    } finally {
      traces.cleanup();
    }
  });

  it("a run with no stored location, or one no root holds, is not continuable and nothing is claimed", async () => {
    const traces = new RunTraceFixture("composition-none-");
    try {
      traces.user("turn-1").failure("turn-1");
      const { roots, composition, writeStored } = await composed();
      roots.set("run-1", agentRootDouble("run-1"));
      expect((await composition.agentStreamCommand.run("run-1", { turn_id: "turn-1", switch_to: null })).payload).toMatchObject({ outcome: "not_continuable" });
      expect((await composition.agentStreamCommand.run("run-2", { turn_id: "turn-1", switch_to: null })).payload).toMatchObject({ outcome: "not_continuable" });
      await writeStored("run-1", traces.dir);
      expect((await composition.agentStreamCommand.run("run-1", { turn_id: "turn-1", switch_to: null })).payload).toMatchObject({ outcome: "accepted" });
    } finally {
      traces.cleanup();
    }
  });

  it("an Org agent unit's root is bound to the stored folder; a Team root's member to the root's placement", async () => {
    const { memory, composition, writeStored } = await composed();
    const stored = new AgentMemoryLayout(memory).getStandaloneRunDirPath("unit-1");
    await writeStored("unit-1", stored);
    expect(await composition.unitInputTarget({ kind: "agent", root: agentRootDouble("unit-1") as never }, "unit-1")).toMatchObject({ agentRunId: "unit-1", memoryDir: stored });
    expect(await composition.unitInputTarget({ kind: "agent", root: agentRootDouble("unit-1") as never }, "someone-else")).toBeNull();
    const team = teamRootDouble({ "member-1": "/members/member-1" }) as never;
    expect(await composition.unitInputTarget({ kind: "agent_team", root: team }, "member-1")).toMatchObject({ agentRunId: "member-1", memoryDir: "/members/member-1" });
    expect(await composition.teamInputTarget(team, "member-1")).toMatchObject({ agentRunId: "member-1", memoryDir: "/members/member-1" });
    expect(await composition.teamInputTarget(team, "stranger")).toBeNull();
  });
});
