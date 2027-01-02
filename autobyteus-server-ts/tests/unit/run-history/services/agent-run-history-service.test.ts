import { noDelegations, noWorkGuard, noEpisodicCatalog } from "../../../helpers/no-delegations.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BuilderPage, configureBuilderPageRuns } from "../../../../src/run-history/domain/builder-page-runs.js";
import {
  AgentRunStatusProjectionService,
  type AgentRunStatusProjection,
} from "../../../../src/agent-execution/services/agent-run-status-projection-service.js";
import { AgentRunHistoryService, NO_WAITING_RUNS } from "../../../../src/run-history/services/agent-run-history-service.js";
import type { RunHistoryIndexRow } from "../../../../src/run-history/domain/agent-run-history-index-types.js";
import { NO_APPLICATION_RUN_VISIBILITY } from "../../../helpers/run-routing-fakes.js";

const buildRow = (overrides: Partial<RunHistoryIndexRow> = {}): RunHistoryIndexRow => ({
  runId: "run-1",
  agentDefinitionId: "agent-def-1",
  agentName: "Agent One",
  workspaceRootPath: "/tmp/workspace",
  summary: "summary",
  createdAt: "2026-03-26T10:00:00.000Z",
  archivedAt: null,
  terminatedAt: null,
  ...overrides,
});

const buildProjection = (
  overrides: Partial<AgentRunStatusProjection> = {},
): AgentRunStatusProjection => ({
  runId: overrides.runId ?? "run-1",
  status: "offline",
  isActive: false,
  shouldConnectStream: false,
  lastKnownStatus: "IDLE",
  statusSource: "HISTORICAL_METADATA",
  statusPayload: {
    status: "offline",
    background_tasks_running: 0,
    last_turn_failed: false,
    agent_id: overrides.runId ?? "run-1",
  },
  command: null,
  ...overrides,
});

const buildService = (options: {
  rows?: RunHistoryIndexRow[];
  projectionByRunId?: Record<string, Partial<AgentRunStatusProjection>>;
  archiveResult?: { success: boolean; message: string };
  deleteResult?: { success: boolean; message: string };
  /** Definition IDs the internal-agent rule hides now (autobyteus-308). */
  hidden?: string[];
  /** The node's Task entries (SR-091: a delegated run's name). */
  tree?: ReturnType<typeof noDelegations>;
} = {}) => {
  const rows = options.rows ?? [];
  const projectionByRunId = options.projectionByRunId ?? {};
  const catalogService = {
    listCatalogRows: vi.fn().mockResolvedValue(rows),
    archiveRun: vi.fn().mockResolvedValue(options.archiveResult ?? {
      success: true,
      message: "archived",
    }),
    deleteRun: vi.fn().mockResolvedValue(options.deleteResult ?? {
      success: true,
      message: "deleted",
    }),
  };
  const statusProjectionService = {
    getCatalogListStatusProjection: vi.fn((runId: string) =>
      buildProjection({ runId, ...(projectionByRunId[runId] ?? {}) }),
    ),
  };
  const service = new AgentRunHistoryService("/tmp/memory", { waitingRuns: NO_WAITING_RUNS, applicationRunVisibility: NO_APPLICATION_RUN_VISIBILITY, tree: options.tree ?? noDelegations(), workGuard: noWorkGuard(), episodicCatalog: noEpisodicCatalog(),
    catalogService: catalogService as never,
    statusProjectionService: statusProjectionService as never,
    agentRunManager: {} as never,
    metadataStore: {} as never,
    visibility: { hiddenDefinitionIds: async () => new Set(options.hidden ?? []) },
  });
  return { service, catalogService, statusProjectionService };
};

describe("AgentRunHistoryService", () => {
  // autobyteus-461 SR-091: a delegated run standing on its own in the list (DS-11) is named after its slot, as its row is.
  it("names each run a Task delegated after its slot; a run nobody delegated has no name of its own", async () => {
    const tree = { ...noDelegations(),
      currentTaskOf: (run: { agentRunId?: string }) => (run.agentRunId === "run-copy" ? { recipientAddress: "/release_writer" } as never : null),
      agentsOf: async () => [] };
    const { service } = buildService({ tree: tree as never, rows: [
      buildRow({ runId: "run-copy", agentDefinitionId: "writer", agentName: "Slot Writer 0528" }),
      buildRow({ runId: "run-mine", agentDefinitionId: "writer", agentName: "Slot Writer 0528" }),
    ] });
    const runs = (await service.listRunHistory(null)).flatMap((group) => group.agents.flatMap((agent) => agent.runs));
    expect(Object.fromEntries(runs.map((run) => [run.runId, run.displayName]))).toEqual({ "run-copy": "release writer", "run-mine": null });
  });

  it("leaves out runs of internal agents while they are hidden; shows them once shown (autobyteus-308 AC-002, AC-005)", async () => {
    const rows = [
      buildRow({ runId: "run-reviewer", agentDefinitionId: "reviewer", agentName: "Code Reviewer" }),
      buildRow({ runId: "run-router", agentDefinitionId: "router", agentName: "Model Router" }),
    ];
    const hidden = await buildService({ rows, hidden: ["router"] }).service.listRunHistory();
    expect(hidden.flatMap((group) => group.agents.map((agent) => agent.agentDefinitionId))).toEqual(["reviewer"]);
    const shown = await buildService({ rows, hidden: [] }).service.listRunHistory();
    expect(shown.flatMap((group) => group.agents.map((agent) => agent.agentDefinitionId)).sort()).toEqual(["reviewer", "router"]);
  });

  it("SR-068: a run's hasCollaboration is its row's stored flag, set at its first delegation", async () => {
    const rows = [buildRow({ runId: "delegator", hasCollaboration: true } as never), buildRow({ runId: "plain", createdAt: "2026-03-25T10:00:00.000Z" })];
    const runs = (await buildService({ rows }).service.listRunHistory()).flatMap((group) => group.agents.flatMap((agent) => agent.runs));
    expect(Object.fromEntries(runs.map((run) => [run.runId, run.hasCollaboration]))).toEqual({ delegator: true, plain: false });
  });

  it("lists grouped standalone history from V2 catalog rows and overlays live status", async () => {
    const rows = [
      buildRow({
        runId: "run-active-older",
        agentDefinitionId: "agent-b",
        agentName: "Builder",
        workspaceRootPath: "/tmp/workspace-a/",
        summary: "older active row",
        createdAt: "2026-03-25T08:00:00.000Z",
      }),
      buildRow({
        runId: "run-idle-newer",
        agentDefinitionId: "agent-b",
        agentName: "Builder",
        workspaceRootPath: "/tmp/workspace-a",
        summary: "newer idle row",
        createdAt: "2026-03-26T08:00:00.000Z",
      }),
      buildRow({
        runId: "run-terminated",
        agentDefinitionId: "agent-a",
        agentName: "Analyst",
        workspaceRootPath: "/tmp/workspace-b",
        summary: "terminated row",
        createdAt: "2026-03-24T08:00:00.000Z",
        terminatedAt: "2026-03-24T09:00:00.000Z",
      }),
    ];
    const { service, catalogService, statusProjectionService } = buildService({
      rows,
      projectionByRunId: {
        "run-active-older": {
          status: "running",
          isActive: true,
          shouldConnectStream: true,
          lastKnownStatus: "ACTIVE",
          statusSource: "ACTIVE_RUNTIME",
        },
      },
    });

    const result = await service.listRunHistory(1);

    expect(catalogService.listCatalogRows).toHaveBeenCalledTimes(1);
    expect(statusProjectionService.getCatalogListStatusProjection).toHaveBeenCalledTimes(2);
    expect(statusProjectionService.getCatalogListStatusProjection).not.toHaveBeenCalledWith("run-active-older");
    expect(result).toEqual([
      {
        workspaceRootPath: "/tmp/workspace-a",
        workspaceName: "workspace-a",
        agents: [
          {
            agentDefinitionId: "agent-b",
            agentName: "Builder",
            runs: [
              {
                runId: "run-idle-newer",
                displayName: null,
                lastTurnFailed: false,
                summary: "newer idle row",
                status: "offline",
                isActive: false,
                shouldConnectStream: false,
                statusSource: "HISTORICAL_METADATA",
                createdAt: "2026-03-26T08:00:00.000Z",
                // No memory file yet: the run's last activity is its creation (DS-005).
                lastActivityAt: "2026-03-26T08:00:00.000Z",
                archivedAt: null,
                terminatedAt: null,
                hasCollaboration: false,
                builderPage: null,
                application: null,
              },
            ],
          },
        ],
      },
      {
        workspaceRootPath: "/tmp/workspace-b",
        workspaceName: "workspace-b",
        agents: [
          {
            agentDefinitionId: "agent-a",
            agentName: "Analyst",
            runs: [
              {
                runId: "run-terminated",
                displayName: null,
                lastTurnFailed: false,
                summary: "terminated row",
                status: "offline",
                isActive: false,
                shouldConnectStream: false,
                statusSource: "TERMINATED_METADATA",
                createdAt: "2026-03-24T08:00:00.000Z",
                // No memory file yet: the run's last activity is its creation (DS-005).
                lastActivityAt: "2026-03-24T08:00:00.000Z",
                archivedAt: null,
                terminatedAt: "2026-03-24T09:00:00.000Z",
                hasCollaboration: false,
                builderPage: null,
                application: null,
              },
            ],
          },
        ],
      },
    ]);
  });

  it("filters archived rows from normal listing without status projection work", async () => {
    const { service, statusProjectionService } = buildService({
      rows: [
        buildRow({
          runId: "run-archived-inactive",
          summary: "hidden",
          createdAt: "2026-03-27T08:00:00.000Z",
          archivedAt: "2026-03-28T08:00:00.000Z",
        }),
        buildRow({
          runId: "run-visible",
          summary: "visible",
          createdAt: "2026-03-25T08:00:00.000Z",
        }),
      ],
    });

    const result = await service.listRunHistory(3);
    const runs = result.flatMap((workspace) =>
      workspace.agents.flatMap((agent) => agent.runs),
    );

    expect(runs.map((run) => run.runId)).toEqual(["run-visible"]);
    expect(statusProjectionService.getCatalogListStatusProjection).toHaveBeenCalledTimes(1);
    expect(statusProjectionService.getCatalogListStatusProjection).toHaveBeenCalledWith("run-visible");
  });

  it("does not read metadata or project rows beyond the per-agent limit for catalog listing", async () => {
    const rows = [
      buildRow({ runId: "run-newest", createdAt: "2026-03-27T08:00:00.000Z" }),
      buildRow({ runId: "run-middle", createdAt: "2026-03-26T08:00:00.000Z" }),
      buildRow({ runId: "run-oldest", createdAt: "2026-03-25T08:00:00.000Z" }),
    ];
    const readMetadata = vi.fn().mockResolvedValue(null);
    const statusProjectionService = new AgentRunStatusProjectionService({
      agentRunManager: { getActiveRun: vi.fn().mockReturnValue(null) } as never,
      metadataService: { readMetadata } as never,
    });
    const projectionSpy = vi.spyOn(statusProjectionService, "getCatalogListStatusProjection");
    const service = new AgentRunHistoryService("/tmp/memory", { waitingRuns: NO_WAITING_RUNS, applicationRunVisibility: NO_APPLICATION_RUN_VISIBILITY, tree: noDelegations(), workGuard: noWorkGuard(), episodicCatalog: noEpisodicCatalog(),
      catalogService: {
        listCatalogRows: vi.fn().mockResolvedValue(rows),
        archiveRun: vi.fn(),
        deleteRun: vi.fn(),
      } as never,
      statusProjectionService,
      agentRunManager: {} as never,
      metadataStore: {} as never,
    });

    const result = await service.listRunHistory(1);

    expect(result[0]?.agents[0]?.runs.map((run) => run.runId)).toEqual(["run-newest"]);
    expect(projectionSpy).toHaveBeenCalledTimes(1);
    expect(projectionSpy).toHaveBeenCalledWith("run-newest");
    expect(readMetadata).not.toHaveBeenCalled();
  });

  it("keeps every run of each agent when the limit is null (workspace-tree-vs-chooser DS-002: the Runs view)", async () => {
    const rows = ["2026-03-25", "2026-03-27", "2026-03-26", "2026-03-24", "2026-03-23", "2026-03-22", "2026-03-21", "2026-03-20"]
      .map((day, index) => buildRow({ runId: `run-${index}`, createdAt: `${day}T08:00:00.000Z` }));
    const service = new AgentRunHistoryService("/tmp/memory", { waitingRuns: NO_WAITING_RUNS, applicationRunVisibility: NO_APPLICATION_RUN_VISIBILITY, tree: noDelegations(), workGuard: noWorkGuard(), episodicCatalog: noEpisodicCatalog(),
      catalogService: { listCatalogRows: vi.fn().mockResolvedValue(rows), archiveRun: vi.fn(), deleteRun: vi.fn() } as never,
      statusProjectionService: new AgentRunStatusProjectionService({
        agentRunManager: { getActiveRun: vi.fn().mockReturnValue(null) } as never,
        metadataService: { readMetadata: vi.fn().mockResolvedValue(null) } as never,
      }),
      agentRunManager: {} as never,
      metadataStore: {} as never,
    });

    const all = await service.listRunHistory(null);
    expect(all[0]?.agents[0]?.runs.map((run) => run.runId)).toEqual(["run-1", "run-2", "run-0", "run-3", "run-4", "run-5", "run-6", "run-7"]);
    expect((await service.listRunHistory())[0]?.agents[0]?.runs).toHaveLength(6);
  });

  it("uses catalog-list live overlays without metadata reads", async () => {
    const { service } = buildService({
      rows: [
        buildRow({
          runId: "run-visible",
          summary: "visible",
          createdAt: "2026-03-25T08:00:00.000Z",
        }),
      ],
      projectionByRunId: {
        "run-visible": {
          status: "running",
          isActive: true,
          shouldConnectStream: true,
          lastKnownStatus: "ACTIVE",
          statusSource: "ACTIVE_RUNTIME",
        },
      },
    });

    const result = await service.listRunHistory(3);
    const runs = result.flatMap((workspace) =>
      workspace.agents.flatMap((agent) => agent.runs),
    );

    expect(runs.map((run) => run.runId)).toEqual(["run-visible"]);
    expect(runs[0]).toEqual(expect.objectContaining({
      runId: "run-visible",
      status: "running",
      isActive: true,
    }));
  });

  it("delegates archive and delete mutations to the catalog boundary", async () => {
    const { service, catalogService } = buildService({
      archiveResult: { success: true, message: "Run 'run-1' archived." },
      deleteResult: { success: true, message: "Run 'run-1' deleted permanently." },
    });

    await expect(service.archiveStoredRun("run-1")).resolves.toEqual({
      success: true,
      message: "Run 'run-1' archived.",
    });
    await expect(service.deleteStoredRun("run-1")).resolves.toEqual({
      success: true,
      message: "Run 'run-1' deleted permanently.",
    });
    expect(catalogService.archiveRun).toHaveBeenCalledWith("run-1");
    expect(catalogService.deleteRun).toHaveBeenCalledWith("run-1");
  });
  describe("archiveStoredAgentRunGroup", () => {
    const groupRows = [
      ...Array.from({ length: 8 }, (_, index) => buildRow({
        runId: `run-a-${index}`,
        workspaceRootPath: index % 2 === 0 ? "/tmp/workspace-a" : "/tmp/workspace-a/",
        createdAt: `2026-03-2${index}T10:00:00.000Z`,
      })),
      buildRow({ runId: "run-archived", workspaceRootPath: "/tmp/workspace-a", archivedAt: "2026-03-01T00:00:00.000Z" }),
      buildRow({ runId: "run-other-workspace", workspaceRootPath: "/tmp/workspace-b" }),
      buildRow({ runId: "run-other-agent", workspaceRootPath: "/tmp/workspace-a", agentDefinitionId: "agent-def-2" }),
    ];
    const groupRunIds = Array.from({ length: 8 }, (_, index) => `run-a-${index}`);

    it("archives every unarchived stored run of the agent in that workspace, beyond the listing cap", async () => {
      const { service, catalogService } = buildService({ rows: groupRows });

      await expect(service.archiveStoredAgentRunGroup({
        workspaceRootPath: "/tmp/workspace-a/",
        agentDefinitionId: "agent-def-1",
      })).resolves.toEqual({ archivedRunIds: groupRunIds, activeRunIds: [], failedRunIds: [], failureReasons: [] });

      expect(catalogService.archiveRun.mock.calls.map(([runId]) => runId)).toEqual(groupRunIds);
    });

    it("archives nothing and reports active runs when any run of the group is running", async () => {
      const { service, catalogService } = buildService({
        rows: groupRows,
        projectionByRunId: { "run-a-7": { isActive: true, status: "running" } },
      });

      await expect(service.archiveStoredAgentRunGroup({
        workspaceRootPath: "/tmp/workspace-a",
        agentDefinitionId: "agent-def-1",
      })).resolves.toEqual({ archivedRunIds: [], activeRunIds: ["run-a-7"], failedRunIds: [], failureReasons: [] });

      expect(catalogService.archiveRun).not.toHaveBeenCalled();
    });

    it("reports runs the catalog refuses as failed and keeps the other archives", async () => {
      const { service, catalogService } = buildService({ rows: groupRows.slice(0, 3) });
      catalogService.archiveRun.mockImplementation(async (runId: string) => runId === "run-a-1"
        ? { success: true, message: "archived" }
        : { success: false, message: `Cannot archive ${runId}.` });

      await expect(service.archiveStoredAgentRunGroup({
        workspaceRootPath: "/tmp/workspace-a",
        agentDefinitionId: "agent-def-1",
      })).resolves.toEqual({ archivedRunIds: ["run-a-1"], activeRunIds: [], failedRunIds: ["run-a-0", "run-a-2"],
        failureReasons: ["Cannot archive run-a-0.", "Cannot archive run-a-2."] });
    });

    it("rejects an empty workspace root or agent definition id", async () => {
      const { service, catalogService } = buildService({ rows: groupRows });

      await expect(service.archiveStoredAgentRunGroup({ workspaceRootPath: " ", agentDefinitionId: "agent-def-1" }))
        .rejects.toThrow("workspaceRootPath and agentDefinitionId are required.");
      await expect(service.archiveStoredAgentRunGroup({ workspaceRootPath: "/tmp/workspace-a", agentDefinitionId: "" }))
        .rejects.toThrow("workspaceRootPath and agentDefinitionId are required.");
      expect(catalogService.listCatalogRows).not.toHaveBeenCalled();
    });
  });

  describe("runs started in the Agent Builder (autobyteus-927)", () => {
    const rows = () => Array.from({ length: 9 }, (_, index) =>
      buildRow({ runId: `run-${index}`, createdAt: `2026-03-2${index}T10:00:00.000Z` }));
    // The three newest and the oldest.
    const ofBuilder = ["run-8", "run-7", "run-6", "run-0"];
    let binding: { close(): void };
    beforeEach(() => {
      binding = configureBuilderPageRuns({ recordStart: async () => undefined, pageOf: (runId) => ofBuilder.includes(runId) ? BuilderPage.AGENT_BUILDER : null });
    });
    afterEach(() => binding.close());

    it("lists every one of them, marked, and they take none of the limit's places", async () => {
      const [workspace] = await buildService({ rows: rows() }).service.listRunHistory(3);
      const runs = workspace!.agents[0]!.runs;
      expect(runs.map((run) => run.runId)).toEqual(["run-8", "run-7", "run-6", "run-5", "run-4", "run-3", "run-0"]);
      expect(runs.filter((run) => run.builderPage).map((run) => run.runId)).toEqual(ofBuilder);
    });

    it("leaves them when the agent's runs of a folder are archived, one of them running", async () => {
      const { service } = buildService({ rows: rows(), projectionByRunId: { "run-8": { isActive: true, status: "running" } } });

      await expect(service.archiveStoredAgentRunGroup({ workspaceRootPath: "/tmp/workspace", agentDefinitionId: "agent-def-1" }))
        .resolves.toEqual({ archivedRunIds: ["run-1", "run-2", "run-3", "run-4", "run-5"], activeRunIds: [], failedRunIds: [], failureReasons: [] });
    });
  });
});
