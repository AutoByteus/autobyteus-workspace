import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RunStatusServerMessage } from "@autobyteus/collaboration-stream-contracts";
import { createRunStatusAgentsOf } from "../../../src/compositions/run-status-agents.js";
import { RunStatusService, type RunStatusSources } from "../../../src/agent-collaboration/execution/run-status-service.js";
import { AgentMemoryLayout } from "../../../src/agent-memory/store/agent-memory-layout.js";
import { AgentMemoryLocationService } from "../../../src/agent-memory/services/agent-memory-location-service.js";
import { RunOwnAgentsReader } from "../../../src/run-history/store/run-own-agents-reader.js";
import { resetRootRunPackageReadinessIndex } from "../../../src/run-history/services/root-run-package-readiness-index.js";
import { writeStoredOrgContainer } from "../../helpers/stored-org-container.js";
import { RunTraceFixture } from "../../helpers/turn-failure-fakes.js";

/**
 * autobyteus-83 SR-013 (CRR-003 CR-007): the run status feed's offline list of an Org is its tree's agents, each with the
 * folder its unit run keeps, so a stopped Org's rows read Error from their units' failed turns. Real stores, real location
 * service, real status service: nothing is faked but the delegation census (which lists no agent for an Org) and the roots.
 */
const memories: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(memories.splice(0).map((root) => { resetRootRunPackageReadinessIndex(root); return fs.rm(root, { recursive: true, force: true }); }));
});

const storedOrg = async () => {
  const memory = await fs.mkdtemp(path.join(os.tmpdir(), "run-status-org-agents-"));
  memories.push(memory);
  await writeStoredOrgContainer(memory, { orgRunId: "org-u", units: [
    { kind: "agent", address: "/ceo", runId: "ceo-u" },
    { kind: "agent_team", address: "/dev", runId: "dev-u", coordinatorAddress: "/lead",
      members: [{ address: "/lead", agentRunId: "lead-u" }, { address: "/writer", agentRunId: "writer-u" }] },
  ] });
  const layout = new AgentMemoryLayout(memory);
  const dirs = {
    ceo: layout.getStandaloneRunDirPath("ceo-u"),
    lead: layout.getTeamAgentRunDirPath({ rootTeamRunId: "dev-u", ancestorTeamRunIds: [] }, "lead-u"),
    writer: layout.getTeamAgentRunDirPath({ rootTeamRunId: "dev-u", ancestorTeamRunIds: [] }, "writer-u"),
  };
  const census = vi.fn(async () => [] as never);
  const agentsOf = createRunStatusAgentsOf({ tree: { agentsOf: census }, ownFiles: new RunOwnAgentsReader(memory),
    memoryLocations: new AgentMemoryLocationService({ memoryDir: memory }) });
  return { memory, dirs, census, agentsOf };
};

describe("createRunStatusAgentsOf (SR-013)", () => {
  it("a stopped Org lists its units' agents, each with its unit run's folder, without asking the delegation census", async () => {
    const { dirs, census, agentsOf } = await storedOrg();
    expect(await agentsOf({ rootSubjectKind: "agent_org", rootRunId: "org-u" })).toEqual([
      { agentRunId: "ceo-u", memoryDir: dirs.ceo },
      { agentRunId: "lead-u", memoryDir: dirs.lead },
      { agentRunId: "writer-u", memoryDir: dirs.writer },
    ]);
    expect(census).not.toHaveBeenCalled();
    // A run that is not an Org container lists none (as before): the feed answers it not_found.
    expect(await agentsOf({ rootSubjectKind: "agent_org", rootRunId: "gone" })).toEqual([]);
  });

  it("a Team's and an agent run's list stay the census's, with their own folders; a folder that cannot be listed is told, never fatal", async () => {
    const { memory, dirs, agentsOf } = await storedOrg();
    const census = vi.fn(async () => [{ agentRunId: "lead-u", address: "/lead", agentDefinitionId: null }, { agentRunId: "writer-u", address: "/writer", agentDefinitionId: null }]);
    const teams = createRunStatusAgentsOf({ tree: { agentsOf: census }, ownFiles: { orgUnitAgentsOf: vi.fn() },
      memoryLocations: new AgentMemoryLocationService({ memoryDir: memory }) });
    expect(await teams({ rootSubjectKind: "agent_team", rootRunId: "dev-u" })).toEqual([
      { agentRunId: "lead-u", memoryDir: dirs.lead }, { agentRunId: "writer-u", memoryDir: dirs.writer }]);
    expect(await agentsOf({ rootSubjectKind: "agent_team", rootRunId: "dev-u" })).toEqual([]);

    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const broken = createRunStatusAgentsOf({ tree: { agentsOf: census }, ownFiles: { orgUnitAgentsOf: vi.fn() },
      memoryLocations: { listRootAgentMemoryDirs: vi.fn(async () => { throw new Error("unreadable"); }) } });
    expect(await broken({ rootSubjectKind: "agent_team", rootRunId: "dev-u" })).toEqual([
      { agentRunId: "lead-u", memoryDir: null }, { agentRunId: "writer-u", memoryDir: null }]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("its agents' folders could not be read"));
  });

  it("through the status service: a stopped Org whose unit's latest turn failed reads offline with the flag on that unit's agent and on the Org", async () => {
    const { dirs, agentsOf } = await storedOrg();
    new RunTraceFixture("unused-", dirs.lead).user("turn-1").failure("turn-1");
    const sources = {
      summaryChanged: vi.fn(), activity: { subscribe: () => () => undefined }, followApplicationAgentRun: async () => null,
      peerNodeName: async (nodeId: string) => nodeId, peerSummary: async () => null, peerRunOf: () => null,
      agents: () => ({ observeRunAgents: vi.fn(async () => ({ close: vi.fn() })), runAgentStatuses: () => [] }),
      registrations: { resolve: () => null, onRegistrationChanged: () => () => undefined },
      agentsOf,
    } as unknown as RunStatusSources;
    const sent: RunStatusServerMessage[] = [];
    await new RunStatusService(sources).connect((message) => sent.push(message)).subscribe([{ kind: "agent_org", runId: "org-u" }]);
    expect(sent[0]).toMatchObject({ type: "RUN_STATUS_SNAPSHOT", payload: { runs: [{ kind: "agent_org", runId: "org-u", answer: "ok", status: "offline", lastTurnFailed: true,
      agents: [{ agentRunId: "ceo-u", status: "offline", lastTurnFailed: false }, { agentRunId: "lead-u", status: "offline", lastTurnFailed: true },
        { agentRunId: "writer-u", status: "offline", lastTurnFailed: false }] }] } });
  });
});
