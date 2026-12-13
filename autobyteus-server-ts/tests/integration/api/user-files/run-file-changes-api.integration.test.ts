import { testViewStreams } from "../../../helpers/view-streams.js";
import { teamMembershipTestCollaborators } from "../../../helpers/team-membership-test-collaborators.js";
import { noDelegations, noWorkGuard, noEpisodicCatalog, openTaskRecords } from "../../../helpers/no-delegations.js";
import { setProcessTeamRunHistoryService, TeamRunHistoryService } from "../../../../src/run-history/services/team-run-history-service.js";
import { setProcessTeamMemberRunViewProjectionService, TeamMemberRunViewProjectionService } from "../../../../src/run-history/services/team-member-run-view-projection-service.js";
import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { registerGraphql } from "../../../../src/api/graphql/index.js";
import { testExtensionManager } from "../../../helpers/test-extension-manager.js";
import { registerRunFileChangeRoutes } from "../../../../src/api/rest/run-file-changes.js";
import { configureStudioApplicationApiServices } from "../../../../src/api/graphql/studio-application-api-services.js";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { RunFileChangeProjectionService } from "../../../../src/run-history/services/run-file-change-projection-service.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { AgentTeamRunManager } from "../../../../src/agent-team-execution/services/agent-team-run-manager.js";
import { testAgentNode, testExecutionTree, writeCurrentTeamRunPackage } from "../../../fixtures/current-team-run-fixtures.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { RunFileChangeProjectionStore } from "../../../../src/services/run-file-changes/run-file-change-projection-store.js";
import {
  RunFileChangeService,
  bindProcessRunFileChangeService,
  releaseProcessRunFileChangeService,
} from "../../../../src/services/run-file-changes/run-file-change-service.js";
import { NO_FILES_RECEIVED, NO_PEER_CHANNEL } from "../../../helpers/explicit-host-collaborators.js";
import { factoriesOf, testExecutionProfile } from "../../../fixtures/agent-run-execution-profile-fixtures.js";
import { NO_APPLICATION_RUN_VISIBILITY } from "../../../helpers/run-routing-fakes.js";

const toPosix = (value: string): string => value.replace(/\\/g, "/");

const timestamp = "2026-04-11T10:00:00.000Z";

type SeedRunOptions = {
  runId: string;
  workspaceRootPath: string;
  projection?: {
    version: number;
    entries: Array<Record<string, unknown>>;
  };
  writeProjection?: boolean;
};

describe("Run file changes API integration", () => {
  let app: FastifyInstance;
  let appDataDir: string;
  let workspaceRootPath: string;
  let externalOutputsDir: string;
  let originalServerHostEnv: string | undefined;
  const activeRuns = new Map<string, unknown>();
  let ownedAgentRunManager: AgentRunManager | null = null;
  let ownedTeamRunManager: AgentTeamRunManager | null = null;
  // The process authority that records FILE_CHANGE events for attached runs and serves active-run reads.
  let processRunFileChanges: RunFileChangeService | null = null;
  // The team-run GraphQL resolver binds Studio services on construction; the file-change reads use none of them.
  let studioServices: ReturnType<typeof configureStudioApplicationApiServices> | null = null;
  let releaseTeamReads: (() => void)[] = [];

  const getMemoryDir = (): string => path.join(appDataDir, "memory");

  const seedRun = async ({
    runId,
    workspaceRootPath,
    projection,
    writeProjection = true,
  }: SeedRunOptions): Promise<string> => {
    const runDir = path.join(getMemoryDir(), "agents", runId);
    await fs.mkdir(runDir, { recursive: true });
    await fs.writeFile(
      path.join(runDir, "run_metadata.json"),
      JSON.stringify(
        {
          runId,
          agentDefinitionId: "agent-def-1",
          workspaceRootPath,
          memoryDir: runDir,
          llmModelIdentifier: "model-1",
          llmConfig: null,
          autoExecuteTools: true,
          runtimeKind: RuntimeKind.AUTOBYTEUS,
          platformAgentRunId: null,
          lastKnownStatus: "IDLE",
        },
        null,
        2,
      ),
      "utf-8",
    );

    if (writeProjection && projection) {
      await fs.writeFile(path.join(runDir, "file_changes.json"), JSON.stringify(projection, null, 2), "utf-8");
    }

    return runDir;
  };

  const seedTeamMemberRun = async (input: {
    teamRunId: string;
    memberRunId: string;
    memberName: string;
    memberRouteKey: string;
    workspaceRootPath: string;
    projection: {
      version: number;
      entries: Array<Record<string, unknown>>;
    };
  }): Promise<string> => {
    const teamDir = path.join(getMemoryDir(), "agent_teams", input.teamRunId);
    const memberDir = path.join(teamDir, input.memberRunId);
    await fs.mkdir(memberDir, { recursive: true });
    const memberAddress = `/${input.memberRouteKey}`;
    await writeCurrentTeamRunPackage(teamDir, testExecutionTree({
      rootTeamRunId: input.teamRunId, rootTeamDefinitionId: "team-def-1",
      teamDefinitionName: "Team Definition", coordinatorAddress: memberAddress,
      children: [testAgentNode(memberAddress, { agentRunId: input.memberRunId,
        workspaceRootPath: input.workspaceRootPath })],
    }));
    await fs.writeFile(
      path.join(memberDir, "file_changes.json"),
      JSON.stringify(input.projection, null, 2),
      "utf-8",
    );
    return memberDir;
  };

  const execGraphql = async <T>(query: string, variables: Record<string, unknown>): Promise<T> => {
    const response = await app.inject({
      method: "POST",
      url: "/graphql",
      payload: {
        query,
        variables,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { data?: T; errors?: Array<{ message?: string }> };
    expect(body.errors, JSON.stringify(body.errors)).toBeUndefined();
    if (!body.data) {
      throw new Error("Expected GraphQL response data.");
    }
    return body.data;
  };

  beforeAll(async () => {
    originalServerHostEnv = process.env.AUTOBYTEUS_SERVER_HOST;
    appDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "run-file-changes-api-appdata-"));
    workspaceRootPath = await fs.mkdtemp(path.join(os.tmpdir(), "run-file-changes-api-workspace-"));
    externalOutputsDir = await fs.mkdtemp(path.join(os.tmpdir(), "run-file-changes-api-outputs-"));

    await fs.writeFile(
      path.join(appDataDir, ".env"),
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n",
      "utf-8",
    );
    process.env.AUTOBYTEUS_SERVER_HOST = "http://localhost:8000";
    appConfigProvider.config.setCustomAppDataDir(appDataDir);
    appConfigProvider.config.initialize();

    ownedAgentRunManager = AgentRunManager.initializeProcessInstance({
      general: testExecutionProfile({ factories: factoriesOf({ autoByteus: {} as never, codex: {} as never, claude: {} as never, antigravity: {} as never, grok: {} as never, deepSeekHarness: {} as never }), runSessions: {} as never }),
      activationRegistry: { getActiveRun: (runId: string) => activeRuns.get(runId) ?? null } as never,
      providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch },
      runPasses: null,
    });
    ownedTeamRunManager = AgentTeamRunManager.initializeProcessInstance({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(),
      memoryDir: getMemoryDir(), flatTeamExecutionFactory: {} as never,
      memberExecutionContextBuilder: {} as never,
      modelSelectionValidator: { validate: () => undefined } as never,
    });
    // The team-scoped reads go through the team history and member projection services, which the composition root
    // creates (SR-047).
    releaseTeamReads = [
      setProcessTeamRunHistoryService(new TeamRunHistoryService(getMemoryDir(), {
        tree: noDelegations(), workGuard: noWorkGuard(), episodicCatalog: noEpisodicCatalog(), teamRunManager: ownedTeamRunManager,
        applicationRunVisibility: NO_APPLICATION_RUN_VISIBILITY,
      })),
      setProcessTeamMemberRunViewProjectionService(new TeamMemberRunViewProjectionService({ memoryDir: getMemoryDir(), peerRunOf: () => null })),
    ];

    processRunFileChanges = new RunFileChangeService();
    bindProcessRunFileChangeService(processRunFileChanges);
    studioServices = configureStudioApplicationApiServices(Object.fromEntries([
      "agentDefinitionService", "agentTeamDefinitionService", "agentOrgDefinitionService", "agentRunService",
      "teamRunService", "agentOrgRunService", "definitionAdmissionService", "collaborationRootHistoryService",
      "runModelConfigService", "runViewChildren", "delegatedRunAgents", "runTree", "runViewStreams", "bundleService",
      "packageQueries", "packageCommands", "applicationListing", "applicationAgentActivity",
    ].map((name) => [name, {}])) as never);

    const projectionService = new RunFileChangeProjectionService({
      agentRunManager: {
        getActiveRun: (runId: string) => (activeRuns.get(runId) as any) ?? null,
      } as any,
    });

    app = fastify();
    await registerRunFileChangeRoutes(app, { projectionService });
    await registerGraphql(app, { extensions: testExtensionManager() });
  });

  afterAll(async () => {
    activeRuns.clear();
    await app.close();
    studioServices?.close();
    for (const release of releaseTeamReads.splice(0).reverse()) release();
    if (processRunFileChanges) releaseProcessRunFileChangeService(processRunFileChanges);
    if (ownedTeamRunManager) AgentTeamRunManager.releaseProcessInstance(ownedTeamRunManager);
    if (ownedAgentRunManager) AgentRunManager.releaseProcessInstance(ownedAgentRunManager);
    await Promise.all([
      fs.rm(appDataDir, { recursive: true, force: true }),
      fs.rm(workspaceRootPath, { recursive: true, force: true }),
      fs.rm(externalOutputsDir, { recursive: true, force: true }),
    ]);
    if (originalServerHostEnv === undefined) {
      delete process.env.AUTOBYTEUS_SERVER_HOST;
    } else {
      process.env.AUTOBYTEUS_SERVER_HOST = originalServerHostEnv;
    }
  });

  it("hydrates unified rows through GraphQL and serves current text/media bytes through the run-scoped route", async () => {
    const runId = `run-current-${Date.now()}`;
    const textFilePath = path.join(workspaceRootPath, "src", `${runId}.md`);
    const imageFilePath = path.join(externalOutputsDir, `${runId}.png`);
    const imageBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);

    await fs.mkdir(path.dirname(textFilePath), { recursive: true });
    await fs.writeFile(textFilePath, "# Initial", "utf-8");
    await fs.writeFile(imageFilePath, imageBytes);

    await seedRun({
      runId,
      workspaceRootPath,
      projection: {
        version: 2,
        entries: [
          {
            id: `${runId}:src/${runId}.md`,
            runId,
            path: `src/${runId}.md`,
            type: "file",
            status: "available",
            sourceTool: "write_file",
            sourceInvocationId: "tool-text-1",
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            id: `${runId}:${toPosix(imageFilePath)}`,
            runId,
            path: toPosix(imageFilePath),
            type: "image",
            status: "available",
            sourceTool: "generated_output",
            sourceInvocationId: "tool-image-1",
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      },
    });

    const data = await execGraphql<{
      getRunFileChanges: Array<{
        path: string;
        type: string;
        status: string;
        sourceTool: string;
        content: string | null;
      }>;
    }>(
      `query GetRunFileChanges($runId: String!) {
        getRunFileChanges(runId: $runId) {
          path
          type
          status
          sourceTool
          content
        }
      }`,
      { runId },
    );

    expect(data.getRunFileChanges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: `src/${runId}.md`,
          type: "file",
          status: "available",
          sourceTool: "write_file",
          content: null,
        }),
        expect.objectContaining({
          path: toPosix(imageFilePath),
          type: "image",
          status: "available",
          sourceTool: "generated_output",
          content: null,
        }),
      ]),
    );

    await fs.writeFile(textFilePath, "# Updated from current filesystem", "utf-8");

    const textResponse = await app.inject({
      method: "GET",
      url: `/runs/${encodeURIComponent(runId)}/file-change-content?path=${encodeURIComponent(`src/${runId}.md`)}`,
    });

    expect(textResponse.statusCode).toBe(200);
    expect(textResponse.payload).toBe("# Updated from current filesystem");
    expect(String(textResponse.headers["content-type"])).toContain("text");
    expect(textResponse.headers["cache-control"]).toBe("no-store");

    const imageResponse = await app.inject({
      method: "GET",
      url: `/runs/${encodeURIComponent(runId)}/file-change-content?path=${encodeURIComponent(toPosix(imageFilePath))}`,
    });

    expect(imageResponse.statusCode).toBe(200);
    expect(imageResponse.rawPayload.equals(imageBytes)).toBe(true);
    expect(String(imageResponse.headers["content-type"])).toContain("image/png");
    expect(imageResponse.headers["cache-control"]).toBe("no-store");
  });

  it("does not hydrate legacy-only persisted runs after the clean-cut removal", async () => {
    const runId = `run-legacy-${Date.now()}`;
    const legacyRelativePath = `legacy/${runId}.md`;
    const legacyFilePath = path.join(workspaceRootPath, legacyRelativePath);
    const legacyAbsolutePath = toPosix(legacyFilePath);
    const runDir = await seedRun({
      runId,
      workspaceRootPath,
      writeProjection: false,
    });

    await fs.mkdir(path.dirname(legacyFilePath), { recursive: true });
    await fs.writeFile(legacyFilePath, "current legacy bytes", "utf-8");

    const legacyProjectionPath = path.join(runDir, "run-file-changes", "projection.json");
    await fs.mkdir(path.dirname(legacyProjectionPath), { recursive: true });
    await fs.writeFile(
      legacyProjectionPath,
      JSON.stringify(
        {
          version: 1,
          entries: [
            {
              id: `${runId}:${legacyAbsolutePath}`,
              runId,
              path: legacyAbsolutePath,
              type: "file",
              status: "available",
              sourceTool: "edit_file",
              sourceInvocationId: "tool-legacy-1",
              content: "stale historical snapshot",
              createdAt: timestamp,
              updatedAt: timestamp,
            },
          ],
        },
        null,
        2,
      ),
      "utf-8",
    );

    const data = await execGraphql<{
      getRunFileChanges: Array<{
        path: string;
      }>;
    }>(
      `query GetRunFileChanges($runId: String!) {
        getRunFileChanges(runId: $runId) {
          path
        }
      }`,
      { runId },
    );

    expect(data.getRunFileChanges).toEqual([]);

    const response = await app.inject({
      method: "GET",
      url: `/runs/${encodeURIComponent(runId)}/file-change-content?path=${encodeURIComponent(legacyRelativePath)}`,
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ detail: "File change not found" });
  });

  it("hydrates historical AutoByteus team-member file changes through the team-scoped GraphQL and REST reads", async () => {
    const teamRunId = `team-file-${Date.now()}`;
    const memberRunId = `${teamRunId}-professor`;
    const relativePath = `team/${teamRunId}.md`;
    const filePath = path.join(workspaceRootPath, relativePath);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, "team member artifact bytes", "utf-8");

    await seedTeamMemberRun({
      teamRunId,
      memberRunId,
      memberName: "Professor",
      memberRouteKey: "professor",
      workspaceRootPath,
      projection: {
        version: 2,
        entries: [
          {
            id: `${memberRunId}:${relativePath}`,
            runId: memberRunId,
            path: relativePath,
            type: "file",
            status: "available",
            sourceTool: "write_file",
            sourceInvocationId: "team-write-1",
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      },
    });

    const data = await execGraphql<{
      getTeamMemberFileChanges: Array<{
        runId: string;
        path: string;
        type: string;
        status: string;
        sourceTool: string;
      }>;
    }>(
      `query GetTeamMemberFileChanges($teamRunId: String!, $agentRunId: String!) {
        getTeamMemberFileChanges(teamRunId: $teamRunId, agentRunId: $agentRunId) {
          runId
          path
          type
          status
          sourceTool
        }
      }`,
      { teamRunId, agentRunId: memberRunId },
    );

    expect(data.getTeamMemberFileChanges).toEqual([
      expect.objectContaining({
        runId: memberRunId,
        path: relativePath,
        type: "file",
        status: "available",
        sourceTool: "write_file",
      }),
    ]);

    const response = await app.inject({
      method: "GET",
      url: `/team-runs/${encodeURIComponent(teamRunId)}/agent-runs/${encodeURIComponent(memberRunId)}/file-change-content?path=${encodeURIComponent(relativePath)}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.payload).toBe("team member artifact bytes");
    expect(String(response.headers["content-type"])).toContain("text");
    expect(response.headers["cache-control"]).toBe("no-store");

    // A run-id-only read means "this standalone run": the member's run id gets nothing (REQ-005).
    const byRunId = await execGraphql<{ getRunFileChanges: Array<{ path: string }> }>(
      "query GetRunFileChanges($runId: String!) { getRunFileChanges(runId: $runId) { path } }",
      { runId: memberRunId },
    );
    expect(byRunId.getRunFileChanges).toEqual([]);
    const contentByRunId = await app.inject({
      method: "GET",
      url: `/runs/${encodeURIComponent(memberRunId)}/file-change-content?path=${encodeURIComponent(relativePath)}`,
    });
    expect(contentByRunId.statusCode).toBe(404);
    expect(contentByRunId.json()).toEqual({ detail: "File change not found" });

    // A member named under another team is not found there.
    const wrongOwner = await app.inject({
      method: "GET",
      url: `/team-runs/${encodeURIComponent(`${teamRunId}-other`)}/agent-runs/${encodeURIComponent(memberRunId)}/file-change-content?path=${encodeURIComponent(relativePath)}`,
    });
    expect(wrongOwner.statusCode).toBe(404);
    expect(wrongOwner.json()).toEqual({ detail: "File change not found" });
  });

  it("returns 404 for historical rows whose files no longer exist", async () => {
    const runId = `run-missing-${Date.now()}`;
    const missingPath = `missing/${runId}.md`;

    await seedRun({
      runId,
      workspaceRootPath,
      projection: {
        version: 2,
        entries: [
          {
            id: `${runId}:${missingPath}`,
            runId,
            path: missingPath,
            type: "file",
            status: "available",
            sourceTool: "edit_file",
            sourceInvocationId: "tool-missing-1",
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      },
    });

    const response = await app.inject({
      method: "GET",
      url: `/runs/${encodeURIComponent(runId)}/file-change-content?path=${encodeURIComponent(missingPath)}`,
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ detail: "File change content is not available" });
  });

  it("returns 409 for active runs when an indexed pending file has not been written yet", async () => {
    const runId = `run-pending-${Date.now()}`;
    const pendingPath = `pending/${runId}.md`;
    const runDir = await seedRun({
      runId,
      workspaceRootPath,
      projection: {
        version: 2,
        entries: [
          {
            id: `${runId}:${pendingPath}`,
            runId,
            path: pendingPath,
            type: "file",
            status: "pending",
            sourceTool: "write_file",
            sourceInvocationId: "tool-pending-1",
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      },
    });

    activeRuns.set(runId, {
      runId,
      config: {
        memoryDir: runDir,
        workspaceId: null,
      },
      isActive: () => true,
    });

    const response = await app.inject({
      method: "GET",
      url: `/runs/${encodeURIComponent(runId)}/file-change-content?path=${encodeURIComponent(pendingPath)}`,
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ detail: "File change content is not ready yet" });

    activeRuns.delete(runId);
  });

  it("serves every artifact an attached active run records after an earlier read (regression)", async () => {
    const runId = `run-live-${Date.now()}`;
    // A standalone run records its metadata before it is activated.
    const runDir = await seedRun({ runId, workspaceRootPath, writeProjection: false });
    const listeners = new Set<(event: unknown) => void>();
    const run = {
      runId,
      config: { memoryDir: runDir, workspaceId: null },
      isActive: () => true,
      subscribeToEvents: (listener: (event: unknown) => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    activeRuns.set(runId, run);
    const detach = processRunFileChanges!.attachToRun(run as never);
    const imagePath = (name: string): string => toPosix(path.join(externalOutputsDir, `${runId}-${name}.png`));
    const imageBytes = (name: string): Buffer => Buffer.from(`png-${name}`);
    const record = async (name: string, status: "available" | "streaming" = "available"): Promise<void> => {
      if (status === "available") await fs.writeFile(imagePath(name), imageBytes(name));
      const event: AgentRunEvent = {
        eventType: AgentRunEventType.FILE_CHANGE,
        runId,
        statusHint: null,
        payload: {
          path: imagePath(name), type: "image", status, sourceTool: "generated_output",
          sourceInvocationId: `tool-${name}`, createdAt: timestamp, updatedAt: timestamp,
        },
      };
      for (const listener of listeners) listener(event);
      const store = new RunFileChangeProjectionStore();
      const deadline = Date.now() + 2000;
      while (!(await store.readProjection(runDir)).entries.some((entry) => entry.path === imagePath(name))) {
        if (Date.now() > deadline) throw new Error(`Timed out recording '${name}'.`);
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    };
    const content = (filePath: string) => app.inject({
      method: "GET",
      url: `/runs/${encodeURIComponent(runId)}/file-change-content?path=${encodeURIComponent(filePath)}`,
    });
    const listPaths = async (): Promise<string[]> => (await execGraphql<{ getRunFileChanges: Array<{ path: string }> }>(
      "query GetRunFileChanges($runId: String!) { getRunFileChanges(runId: $runId) { path } }",
      { runId },
    )).getRunFileChanges.map((entry) => entry.path);

    try {
      await record("a");
      expect(await listPaths()).toEqual([imagePath("a")]);
      const first = await content(imagePath("a"));
      expect(first.statusCode).toBe(200);
      expect(first.rawPayload.equals(imageBytes("a"))).toBe(true);

      await record("b");
      await record("c");
      await record("d", "streaming");

      expect(await listPaths()).toEqual([imagePath("a"), imagePath("b"), imagePath("c"), imagePath("d")]);
      for (const name of ["a", "b", "c"]) {
        const response = await content(imagePath(name));
        expect(response.statusCode).toBe(200);
        expect(response.rawPayload.equals(imageBytes(name))).toBe(true);
        expect(String(response.headers["content-type"])).toContain("image/png");
      }
      expect((await content(imagePath("d"))).statusCode).toBe(409);
      expect((await content(imagePath("unknown"))).json()).toEqual({ detail: "File change not found" });

      // The streaming entry completes: its file is written and the next preview of the same entry succeeds.
      await record("d");
      const store = new RunFileChangeProjectionStore();
      const deadline = Date.now() + 2000;
      while ((await store.readProjection(runDir)).entries.find((entry) => entry.path === imagePath("d"))?.status
        !== "available") {
        if (Date.now() > deadline) throw new Error("Timed out completing 'd'.");
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      const completed = await content(imagePath("d"));
      expect(completed.statusCode).toBe(200);
      expect(completed.rawPayload.equals(imageBytes("d"))).toBe(true);
      expect(await listPaths()).toEqual([imagePath("a"), imagePath("b"), imagePath("c"), imagePath("d")]);
    } finally {
      detach();
      activeRuns.delete(runId);
    }
  });
});
