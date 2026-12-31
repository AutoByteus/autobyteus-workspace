// autobyteus-1016 DS-006: the run lists cut each agent's runs to the newest few, but never a run that waits for the user.
import { describe, expect, it } from "vitest";
import { AgentRunHistoryService } from "../../../src/run-history/services/agent-run-history-service.js";
import type { RunHistoryIndexRow } from "../../../src/run-history/domain/agent-run-history-index-types.js";
import { noDelegations, noEpisodicCatalog, noWorkGuard } from "../../helpers/no-delegations.js";
import { NO_APPLICATION_RUN_VISIBILITY } from "../../helpers/run-routing-fakes.js";

/** `run-1` is the oldest; `run-9` the newest. */
const row = (number: number, extra: Partial<RunHistoryIndexRow> = {}): RunHistoryIndexRow => ({
  runId: `run-${number}`, agentDefinitionId: "writer", agentName: "Writer", workspaceRootPath: "/ws", summary: `Run ${number}`,
  createdAt: `2026-10-0${number}T00:00:00.000Z`, archivedAt: null, terminatedAt: null, ...extra,
});
const ROWS = Array.from({ length: 9 }, (_, index) => row(index + 1));

const historyWith = (waiting: ReadonlySet<string>, rows: RunHistoryIndexRow[] = ROWS) =>
  new AgentRunHistoryService("/unused", {
    waitingRuns: { has: (runId) => waiting.has(runId) },
    applicationRunVisibility: NO_APPLICATION_RUN_VISIBILITY, tree: noDelegations(), workGuard: noWorkGuard(), episodicCatalog: noEpisodicCatalog(),
    catalogService: { listCatalogRows: async () => [...rows] } as never,
    statusProjectionService: { getCatalogListStatusProjection: () => ({ status: "offline", isActive: false, shouldConnectStream: false,
      statusSource: "TEST", statusPayload: { status: "offline", background_tasks_running: 0, last_turn_failed: false } }) } as never,
    agentRunManager: {} as never,
    visibility: { hiddenDefinitionIds: async () => new Set() },
  });

const inWorkspaces = async (service: AgentRunHistoryService, limit: number | null) =>
  (await service.listRunHistory(limit)).flatMap((group) => group.agents.flatMap((agent) => agent.runs.map((run) => run.runId)));
const inAProject = async (service: AgentRunHistoryService, limit: number) =>
  (await service.listAgentGroupsOf({ includes: () => true }, limit)).flatMap((agent) => agent.runs.map((run) => run.runId));

describe.each([["Workspaces", inWorkspaces], ["a Project", inAProject]] as const)("the run list of %s", (_view, listed) => {
  const newestSix = ["run-9", "run-8", "run-7", "run-6", "run-5", "run-4"];

  it("lists every older run that waits besides the newest six, in order of age", async () => {
    const waiting = new Set(["run-1", "run-3"]);
    expect(await listed(historyWith(waiting), 6)).toEqual([...newestSix, "run-3", "run-1"]);
  });

  it("lists the newest six again once nothing waits", async () => {
    const waiting = new Set(["run-1"]);
    const service = historyWith(waiting);
    expect(await listed(service, 6)).toContain("run-1");
    waiting.clear();
    expect(await listed(service, 6)).toEqual(newestSix);
  });

  it("never lists an archived run, waiting or not", async () => {
    const rows = [row(1, { archivedAt: "2026-10-10T00:00:00.000Z" }), ...ROWS.slice(1)];
    expect(await listed(historyWith(new Set(["run-1"]), rows), 6)).toEqual(newestSix);
  });
});
