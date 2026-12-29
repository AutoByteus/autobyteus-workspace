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
 * run's and an Org agent unit's folder is the one the run's record is in (it holds before the agent is ready); a Team member's
 * is its root's placement. Real metadata store, real binder; the roots are doubles at their own public API.
 */
const memories: string[] = [];
afterEach(async () => { await Promise.all(memories.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });

const composed = async () => {
  const data = await fs.mkdtemp(path.join(os.tmpdir(), "failed-turn-composition-"));
  memories.push(data);
  const memory = path.join(data, "memory");
  const roots = new Map<string, unknown>();
  const real = continuationOverUnattachedRecorder();
  const standaloneRuns = { inputRefusal: vi.fn(async () => null), resolveRoot: vi.fn(async (id: string) => roots.get(id) ?? null) };
  const composition = composeFailedTurnContinuation({ launchChanged: vi.fn(), memoryDir: memory, claims: real.claims, standaloneRuns: standaloneRuns as never });
  const runFolder = (runId: string) => new AgentMemoryLayout(memory).getStandaloneRunDirPath(runId);
  /** Writes the run's record into its own run folder, which is its memory folder. */
  const writeStored = (runId: string) => new AgentRunMetadataStore(memory).writeMetadata(runId, { runId, agentDefinitionId: "d", address: "/a",
    workspaceRootPath: "/w", memoryDir: runFolder(runId), llmModelIdentifier: "m", llmConfig: null, autoExecuteTools: true, runtimeKind: "autobyteus",
    platformAgentRunId: null } as never);
  /** The raw traces in a standalone run's folder, with one failed turn. */
  const failedTurnIn = async (runId: string) => {
    await fs.mkdir(runFolder(runId), { recursive: true });
    new RunTraceFixture("unused-", runFolder(runId)).user("turn-1").failure("turn-1");
  };
  return { memory, roots, real, standaloneRuns, composition, writeStored, runFolder, failedTurnIn };
};

describe("composeFailedTurnContinuation", () => {
  it("a standalone run's agent is bound to its run folder, through the root the manager resolved (not ready yet)", async () => {
    const { roots, real, composition, writeStored, failedTurnIn } = await composed();
    await failedTurnIn("run-1");
    await writeStored("run-1");
    const root = agentRootDouble("run-1");
    roots.set("run-1", root);
    expect(real.recorder.memoryDirOf("run-1")).toBeNull();
    const answered = await composition.agentStreamCommand.run("run-1", { turn_id: "turn-1", switch_to: null });
    expect(answered.payload).toMatchObject({ agent_run_id: "run-1", turn_id: "turn-1", outcome: "accepted" });
    expect(root.postAgentUserMessage).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: expect.objectContaining({ content: CONTINUE_TEXT }) }));
  });

  it("a run with no record, or one no root holds, is not continuable and nothing is claimed", async () => {
    const { roots, composition, writeStored, failedTurnIn } = await composed();
    await failedTurnIn("run-1");
    roots.set("run-1", agentRootDouble("run-1"));
    expect((await composition.agentStreamCommand.run("run-1", { turn_id: "turn-1", switch_to: null })).payload).toMatchObject({ outcome: "not_continuable" });
    expect((await composition.agentStreamCommand.run("run-2", { turn_id: "turn-1", switch_to: null })).payload).toMatchObject({ outcome: "not_continuable" });
    await writeStored("run-1");
    expect((await composition.agentStreamCommand.run("run-1", { turn_id: "turn-1", switch_to: null })).payload).toMatchObject({ outcome: "accepted" });
  });

  it("an Org agent unit's root is bound to its run folder; a Team root's member to the root's placement", async () => {
    const { composition, writeStored, runFolder } = await composed();
    const stored = runFolder("unit-1");
    await writeStored("unit-1");
    expect(await composition.unitInputTarget({ kind: "agent", root: agentRootDouble("unit-1") as never }, "unit-1")).toMatchObject({ agentRunId: "unit-1", memoryDir: stored });
    expect(await composition.unitInputTarget({ kind: "agent", root: agentRootDouble("unit-1") as never }, "someone-else")).toBeNull();
    const team = teamRootDouble({ "member-1": "/members/member-1" }) as never;
    expect(await composition.unitInputTarget({ kind: "agent_team", root: team }, "member-1")).toMatchObject({ agentRunId: "member-1", memoryDir: "/members/member-1" });
    expect(await composition.teamInputTarget(team, "member-1")).toMatchObject({ agentRunId: "member-1", memoryDir: "/members/member-1" });
    expect(await composition.teamInputTarget(team, "stranger")).toBeNull();
  });
});
