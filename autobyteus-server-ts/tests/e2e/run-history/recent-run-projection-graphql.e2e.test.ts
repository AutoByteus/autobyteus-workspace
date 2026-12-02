import { noDelegations, openTaskRecords } from "../../helpers/no-delegations.js";
import { teamMembershipTestCollaborators } from "../../helpers/team-membership-test-collaborators.js";
import "reflect-metadata";
import { createHash } from "node:crypto";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { graphql as graphqlFn, GraphQLSchema } from "graphql";
import { CompleteResponse } from "autobyteus-ts/llm/utils/response-types.js";
import { MemoryManager } from "autobyteus-ts/memory/memory-manager.js";
import { RAW_TRACES_ACTIVE_MEMORY_FILE_NAME } from "autobyteus-ts/memory/store/memory-file-names.js";
import { FileMemoryStore } from "autobyteus-ts/memory/store/file-store.js";
import { RunMemoryFileStore } from "autobyteus-ts/memory/store/run-memory-file-store.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { buildGraphqlSchema } from "../../../src/api/graphql/schema.js";
import { AgentRunManager } from "../../../src/agent-execution/services/agent-run-manager.js";
import { AgentRunActivationRegistry } from "../../../src/agent-execution/runtime/agent-run-activation-registry.js";
import { AgentTeamRunManager } from "../../../src/agent-team-execution/services/agent-team-run-manager.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { AgentRunMetadataStore } from "../../../src/run-history/store/agent-run-metadata-store.js";
import { RootRunPackageReadinessIndex } from "../../../src/run-history/services/root-run-package-readiness-index.js";
import type { AgentRunMetadata } from "../../../src/run-history/store/agent-run-metadata-types.js";
import { AgentMemoryLayout } from "../../../src/agent-memory/store/agent-memory-layout.js";
import { testAgentNode, testExecutionTree, writeCurrentTeamRunPackage } from "../../fixtures/current-team-run-fixtures.js";
import { configureE2eStudioApplicationApiServices } from "../helpers/studio-application-api-services.js";
import { setE2eRunHistoryServices } from "../helpers/e2e-run-history-services.js";
import { NO_FILES_RECEIVED, NO_PEER_CHANNEL } from "../../helpers/explicit-host-collaborators.js";
import { historyCompactions, historyEntriesOfFrames, type HistoryFrame } from "../../helpers/history-entries.js";

/**
 * autobyteus-688 C-4 (DEC-014, DEC-015): the one read of a run's stored history. Without a cursor: its window (C-5, the
 * newest whole turns holding at least 100 rows, with the run's system instructions); with `before` (the cursor a window or
 * page gave) and `beforeTurnId` (the view's first shown turn): the whole turns before it. A member is read with its root.
 */
const HISTORY_QUERY = `
  query History($agentRunId: String!, $root: AgentRunHistoryRoot, $before: String, $beforeTurnId: String) {
    agentRunHistoryPage(agentRunId: $agentRunId, root: $root, before: $before, beforeTurnId: $beforeTurnId) {
      frames
      earlier
    }
  }
`;

type HistoryPage = { frames: HistoryFrame[]; earlier: string | null };

const sha256 = async (filePath: string): Promise<string> =>
  createHash("sha256").update(await fs.readFile(filePath)).digest("hex");

const userTrace = (id: string, index: number, content: string): Record<string, unknown> => ({
  id,
  trace_type: "user",
  content,
  turn_id: `turn-${index}`,
  seq: index,
  ts: 1_800_000_000 + index,
  source_event: "api-e2e",
});

const boundaryTrace = (id: string, index: number): Record<string, unknown> => ({
  id,
  trace_type: "provider_compaction_boundary",
  content: "boundary",
  correlation_id: `boundary:${id}`,
  turn_id: `turn-${index}`,
  seq: index,
  ts: 1_800_000_000 + index,
  source_event: "api-e2e",
});

const systemInstructionTrace = (
  id: string,
  content: string,
  ts = 1_800_000_000.25,
): Record<string, unknown> => ({
  id,
  ts,
  trace_type: "system_instruction",
  content,
  source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED",
});

const assistantTrace = (
  id: string,
  index: number,
  content: string,
  media?: Record<string, string[]>,
): Record<string, unknown> => ({
  id,
  trace_type: "assistant",
  content,
  ...(media ? { media } : {}),
  turn_id: `turn-${index}`,
  seq: index,
  ts: 1_800_000_000 + index,
  source_event: "api-e2e",
});

const writeJsonl = async (filePath: string, rows: Record<string, unknown>[]): Promise<void> => {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf-8");
};

const archivePrefix = (runDir: string, prefix: string, activeRows: Record<string, unknown>[]) => {
  const activePath = path.join(runDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME);
  return writeJsonl(activePath, [
    userTrace(`${prefix}-archive-only`, 1, `${prefix}-ARCHIVE-ONLY-MARKER`),
    boundaryTrace(`${prefix}-boundary`, 2),
    ...activeRows,
  ]).then(() => {
    const store = new RunMemoryFileStore(runDir);
    const segment = store.rotateActiveRawTracesBeforeBoundary({
      boundaryType: "provider_compaction_boundary",
      boundaryKey: `${prefix}:boundary`,
      boundaryTraceId: `${prefix}-boundary`,
      runtimeKind: "autobyteus",
      sourceEvent: "api-e2e",
    });
    if (!segment) throw new Error("Expected an archived segment");
    return {
      activePath,
      archivePath: path.join(runDir, segment.file_name),
      manifestPath: store.getRawTracesArchiveManifestPath(),
    };
  });
};

const normalizeReadPath = (input: unknown): string | null => {
  if (typeof input === "string") return path.resolve(input);
  if (Buffer.isBuffer(input)) return path.resolve(input.toString());
  if (input instanceof URL && input.protocol === "file:") return path.resolve(input.pathname);
  return null;
};

const trackRawTraceReads = () => {
  const paths: string[] = [];
  // A file can be read by path or through a descriptor it was opened with (the chat's active-file snapshot does the latter,
  // autobyteus-316): the descriptor is followed back to the path it was opened from.
  const descriptors = new Map<number, string>();
  const originalOpenSync = fsSync.openSync.bind(fsSync);
  const openSpy = vi.spyOn(fsSync, "openSync").mockImplementation(((...args: Parameters<typeof fsSync.openSync>) => {
    const fd = originalOpenSync(...args as [any, any]);
    const openedPath = normalizeReadPath(args[0]);
    if (openedPath) descriptors.set(fd, openedPath);
    return fd;
  }) as typeof fsSync.openSync);
  const originalReadFileSync = fsSync.readFileSync.bind(fsSync);
  const spy = vi.spyOn(fsSync, "readFileSync").mockImplementation(((...args: Parameters<typeof fsSync.readFileSync>) => {
    const readPath = typeof args[0] === "number" ? descriptors.get(args[0]) ?? null : normalizeReadPath(args[0]);
    if (readPath && /raw_traces_(?:active|\d{6})\.jsonl$|raw_traces_(?:archive_)?manifest\.json$/.test(readPath)) {
      paths.push(readPath);
    }
    return originalReadFileSync(...args as [any, any]);
  }) as typeof fsSync.readFileSync);
  return { paths, restore: () => { spy.mockRestore(); openSpy.mockRestore(); } };
};

// History queries use production managers/registry; activating providers is outside
// this read-only suite and must fail rather than silently supplying fake history.
const unavailableExecution = (): never => { throw new Error("Projection test must not activate execution."); };
const unusedExecutionBoundary = <T extends object>(): T =>
  new Proxy(Object.create(null) as T, { get: unavailableExecution });

describe("run history read GraphQL e2e (autobyteus-688 C-4, C-5)", () => {
  let schema: GraphQLSchema;
  let graphql: typeof graphqlFn;
  let testDataDir: string;
  let workspaceRootPath: string;
  let memoryDir: string;
  let closeStudioServices: (() => void) | null = null;
  let releaseRunHistory: (() => void) | null = null;
  let ownedAgentRunManager: AgentRunManager | null = null;
  let ownedAgentTeamRunManager: AgentTeamRunManager | null = null;

  beforeAll(async () => {
    testDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "recent-run-projection-gql-"));
    await fs.writeFile(
      path.join(testDataDir, ".env"),
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n",
      "utf-8",
    );
    workspaceRootPath = await fs.mkdtemp(path.join(os.tmpdir(), "recent-run-projection-workspace-"));
    appConfigProvider.config.setCustomAppDataDir(testDataDir);
    memoryDir = appConfigProvider.config.getMemoryDir();
    // autobyteus-469: no Task records are written here and this process composes no Task side; every delegated run under
    // this root counts as open (the tests' Task-side stand-in; which runs are in a tree is not this suite's subject).
   
    // This file runs in its own Vitest worker. Never borrow or replace another
    // process instance: initialize explicitly and release only these instances.
    ownedAgentRunManager = AgentRunManager.initializeProcessInstance({
      autoByteusBackendFactory: unusedExecutionBoundary(),
      codexBackendFactory: unusedExecutionBoundary(),
      claudeBackendFactory: unusedExecutionBoundary(),
      agyBackendFactory: unusedExecutionBoundary(),
      grokBackendFactory: unusedExecutionBoundary(),
      deepSeekHarnessBackendFactory: unusedExecutionBoundary(),
      activationRegistry: new AgentRunActivationRegistry(unusedExecutionBoundary()),
      memoryRecorder: unusedExecutionBoundary(),
      providerInputNormalizer: { normalizeForProvider: unavailableExecution },
      agentToolMcpRunSessionDeactivator: unusedExecutionBoundary(),
    });
    ownedAgentTeamRunManager = AgentTeamRunManager.initializeProcessInstance({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), taskRecords: openTaskRecords(),
      memoryDir,
      flatTeamExecutionFactory: unusedExecutionBoundary(),
      memberExecutionContextBuilder: unusedExecutionBoundary(),
      modelSelectionValidator: { validate: unavailableExecution },
    });
    closeStudioServices = configureE2eStudioApplicationApiServices().close;
    // The history readers, as the composition root sets them (autobyteus-461 SR-047 step 8).
    releaseRunHistory = setE2eRunHistoryServices({ memoryDir });
    schema = await buildGraphqlSchema();

    const require = createRequire(import.meta.url);
    const typeGraphqlRoot = path.dirname(require.resolve("type-graphql"));
    const graphqlPath = require.resolve("graphql", { paths: [typeGraphqlRoot] });
    graphql = (await import(graphqlPath)).graphql as typeof graphqlFn;
  });

  beforeEach(async () => {
    await fs.rm(memoryDir, { recursive: true, force: true });
    await fs.mkdir(memoryDir, { recursive: true });
  });

  afterAll(async () => {
    releaseRunHistory?.();
    closeStudioServices?.();
    if (ownedAgentTeamRunManager) AgentTeamRunManager.releaseProcessInstance(ownedAgentTeamRunManager);
    if (ownedAgentRunManager) AgentRunManager.releaseProcessInstance(ownedAgentRunManager);
    await fs.rm(workspaceRootPath, { recursive: true, force: true });
    await fs.rm(testDataDir, { recursive: true, force: true });
  });

  const execGraphql = async <T>(query: string, variables: Record<string, unknown>): Promise<T> => {
    // Cases seed run packages directly into a fresh memory dir (beforeEach): admit what is on disk now, in the readiness
    // state the history services share, as the app does at startup.
    await new RootRunPackageReadinessIndex(memoryDir).rebuild();
    const result = await graphql({ schema, source: query, variableValues: variables });
    if (result.errors?.length) throw result.errors[0];
    return result.data as T;
  };

  const writeStandaloneMetadata = async (runId: string, runDir: string): Promise<void> => {
    const metadataStore = new AgentRunMetadataStore(memoryDir);
    await metadataStore.writeMetadata(runId, {
      runId,
      agentDefinitionId: "recent-window-agent",
      workspaceRootPath,
      memoryDir: runDir,
      llmModelIdentifier: "model",
      llmConfig: null,
      autoExecuteTools: false,
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      platformAgentRunId: null,
      lastKnownStatus: "IDLE",
    } satisfies AgentRunMetadata);
  };

  const writeTeamMetadata = async (input: {
    teamRunId: string;
    memberRunId: string;
    memberRouteKey: string;
  }): Promise<string> => {
    const layout = new AgentMemoryLayout(memoryDir);
    const memberAddress = `/${input.memberRouteKey}`;
    const rootDir = layout.getTeamDirPath({
      rootTeamRunId: input.teamRunId,
      ancestorTeamRunIds: [],
    });
    await writeCurrentTeamRunPackage(rootDir, testExecutionTree({
      rootTeamRunId: input.teamRunId,
      rootTeamDefinitionId: "recent-window-team-definition",
      teamDefinitionName: "Recent Window Team",
      coordinatorAddress: memberAddress,
      createdAt: new Date(1_800_000_000_000).toISOString(),
      children: [testAgentNode(memberAddress, {
        agentRunId: input.memberRunId,
        agentDefinitionId: "recent-window-agent",
        llmModelIdentifier: "model",
        autoExecuteTools: false,
        workspaceRootPath,
      })],
    }));
    return layout.getTeamAgentRunDirPath(
      { rootTeamRunId: input.teamRunId, ancestorTeamRunIds: [] },
      input.memberRunId,
    );
  };

  /** The history read of a run (a member with its Team root). */
  const readHistory = async (agentRunId: string, input: { teamRunId?: string; before?: string | null; beforeTurnId?: string | null } = {}) =>
    (await execGraphql<{ agentRunHistoryPage: HistoryPage }>(HISTORY_QUERY, {
      agentRunId,
      root: input.teamRunId ? { kind: "agent_team", runId: input.teamRunId } : null,
      before: input.before ?? null,
      beforeTurnId: input.beforeTurnId ?? null,
    })).agentRunHistoryPage;

  /** The turn of a read's first row: where the view starts, the next page's `beforeTurnId` (DEC-015). */
  const firstTurnOf = (page: HistoryPage): string => {
    const turn = historyEntriesOfFrames(page.frames).find((entry) => entry.turnId)?.turnId;
    if (!turn) throw new Error(`No turn in ${JSON.stringify(page.frames.slice(0, 3))}`);
    return String(turn);
  };

  /** Every page from a window to the run's beginning, oldest last: the rows' `event-<n>` indexes of each read. */
  const readToTheBeginning = async (agentRunId: string, teamRunId?: string) => {
    const reads: HistoryPage[] = [await readHistory(agentRunId, { teamRunId })];
    while (reads.at(-1)!.earlier) {
      const shown = reads.at(-1)!;
      reads.push(await readHistory(agentRunId, { teamRunId, before: shown.earlier, beforeTurnId: firstTurnOf(shown) }));
    }
    return reads;
  };
  const eventIndexes = (page: HistoryPage): number[] => historyEntriesOfFrames(page.frames).map((entry) => {
    const match = String(entry.content ?? "").match(/^event-(\d+)$/);
    if (!match) throw new Error(`Unexpected row: ${JSON.stringify(entry)}`);
    return Number(match[1]);
  });
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => index + from);

  const persistNativeReasoningResponse = (
    runDir: string,
    reasoning: string,
    content: string,
  ): void => {
    const manager = new MemoryManager({
      store: new FileMemoryStore(runDir, path.basename(runDir), { agentRootSubdir: "" }),
    });
    const turnId = manager.startTurn();
    manager.ingestAssistantResponse(
      new CompleteResponse({ reasoning, content }),
      turnId,
      "LlmPhase",
    );
  };

  it("reads native reasoning through the standalone and Team member history", async () => {
    const standaloneRunId = "native-reasoning-standalone";
    const standaloneRunDir = path.join(memoryDir, "agents", standaloneRunId);
    await writeStandaloneMetadata(standaloneRunId, standaloneRunDir);
    persistNativeReasoningResponse(standaloneRunDir, "standalone private reasoning", "standalone visible answer");
    const standalone = await readHistory(standaloneRunId);
    expect(historyEntriesOfFrames(standalone.frames)).toEqual([
      expect.objectContaining({ kind: "reasoning", content: "standalone private reasoning" }),
      expect.objectContaining({ kind: "message", role: "assistant", content: "standalone visible answer" }),
    ]);
    expect(standalone.earlier).toBeNull();

    const teamRunId = "native-reasoning-team";
    const memberRunId = "native-reasoning-member";
    const memberDir = await writeTeamMetadata({ teamRunId, memberRunId, memberRouteKey: "worker" });
    persistNativeReasoningResponse(memberDir, "team member private reasoning", "team member visible answer");
    const member = await readHistory(memberRunId, { teamRunId });
    expect(historyEntriesOfFrames(member.frames)).toEqual([
      expect.objectContaining({ kind: "reasoning", content: "team member private reasoning" }),
      expect.objectContaining({ kind: "message", role: "assistant", content: "team member visible answer" }),
    ]);
  });

  // autobyteus-685 D1 (677 FU-001), carried by autobyteus-688 DEC-014: a stored platform notice reaches every view, an
  // earlier page too, as its own history frame, before the agent's answer.
  it("reads a stored system notice as its own row, before the agent's answer (autobyteus-685 D1)", async () => {
    const runId = "notice-page-standalone";
    const runDir = path.join(memoryDir, "agents", runId);
    await writeStandaloneMetadata(runId, runDir);
    await writeJsonl(path.join(runDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), [
      { id: "notice-1", trace_type: "system_task_notification", sender_id: "system.task_delegation", message_id: "msg-notice-1",
        content: "Synthetic work packet: draft the release notes.", turn_id: "turn-1", seq: 1, ts: 1_800_000_001, source_event: "api-e2e" },
      assistantTrace("notice-answer", 2, "Drafting now."),
    ]);
    const history = await readHistory(runId);
    expect(historyEntriesOfFrames(history.frames)).toEqual([
      expect.objectContaining({ kind: "system_task_notification", senderId: "system.task_delegation",
        content: "Synthetic work packet: draft the release notes.", messageId: "msg-notice-1" }),
      expect.objectContaining({ kind: "message", role: "assistant", content: "Drafting now." }),
    ]);
  });

  it("reads a run's system instructions with their raw ID, for standalone runs and Team members, without changing the rows", async () => {
    const instructionId = "rt-system-shared-parity";
    const instructionContent = "System preface\n\n  preserve indentation\nfinal line";
    const sharedTurnRows = [
      userTrace("system-parity-user", 1, "same user message"),
      assistantTrace("system-parity-assistant", 2, "same assistant answer"),
    ];
    const instructionsOf = (page: HistoryPage) => page.frames.filter((frame) => frame.type === "SYSTEM_INSTRUCTIONS_SUPPLIED")
      .map((frame) => frame.payload);

    const baselineRunId = "system-instruction-baseline";
    const baselineRunDir = path.join(memoryDir, "agents", baselineRunId);
    await writeStandaloneMetadata(baselineRunId, baselineRunDir);
    await writeJsonl(path.join(baselineRunDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), sharedTurnRows);
    const baselineRows = historyEntriesOfFrames((await readHistory(baselineRunId)).frames);
    expect(baselineRows.map((entry) => entry.content)).toEqual(["same user message", "same assistant answer"]);

    const standaloneRunId = "system-instruction-standalone";
    const standaloneRunDir = path.join(memoryDir, "agents", standaloneRunId);
    await writeStandaloneMetadata(standaloneRunId, standaloneRunDir);
    await writeJsonl(path.join(standaloneRunDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), [
      systemInstructionTrace(instructionId, instructionContent),
      ...sharedTurnRows,
    ]);
    const standalone = await readHistory(standaloneRunId);
    expect(instructionsOf(standalone)).toEqual([expect.objectContaining({ trace_id: instructionId, content: instructionContent })]);
    expect(historyEntriesOfFrames(standalone.frames), "the instruction is no row").toEqual(baselineRows);

    const teamRunId = "system-instruction-team";
    const memberRunId = "system-instruction-member";
    const memberDir = await writeTeamMetadata({ teamRunId, memberRunId, memberRouteKey: "worker" });
    await writeJsonl(path.join(memberDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), [
      systemInstructionTrace(instructionId, instructionContent),
      ...sharedTurnRows,
    ]);
    const member = await readHistory(memberRunId, { teamRunId });
    expect(instructionsOf(member)).toEqual(instructionsOf(standalone));
    expect(historyEntriesOfFrames(member.frames)).toEqual(baselineRows);
  });

  it("leaves out a rotated system instruction without reading its archive", async () => {
    const runId = "system-instruction-rotated";
    const runDir = path.join(memoryDir, "agents", runId);
    await writeStandaloneMetadata(runId, runDir);
    const activePath = path.join(runDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME);
    await writeJsonl(activePath, [
      systemInstructionTrace("rt-system-rotated", "ARCHIVED-SYSTEM-INSTRUCTION-SENTINEL"),
      boundaryTrace("system-instruction-boundary", 1),
      userTrace("system-instruction-active-user", 2, "active user remains"),
    ]);
    const store = new RunMemoryFileStore(runDir);
    const segment = store.rotateActiveRawTracesBeforeBoundary({
      boundaryType: "provider_compaction_boundary",
      boundaryKey: "system-instruction:boundary",
      boundaryTraceId: "system-instruction-boundary",
      runtimeKind: "autobyteus",
      sourceEvent: "api-e2e",
    });
    if (!segment) throw new Error("Expected the system-instruction prefix to rotate");
    const archivePath = path.join(runDir, segment.file_name);
    expect(await fs.readFile(archivePath, "utf-8")).toContain("ARCHIVED-SYSTEM-INSTRUCTION-SENTINEL");
    expect(await fs.readFile(activePath, "utf-8")).not.toContain("ARCHIVED-SYSTEM-INSTRUCTION-SENTINEL");

    const reads = trackRawTraceReads();
    let read: HistoryPage;
    try {
      read = await readHistory(runId);
    } finally {
      reads.restore();
    }
    expect(read.frames.some((frame) => frame.type === "SYSTEM_INSTRUCTIONS_SUPPLIED")).toBe(false);
    expect(JSON.stringify(read.frames)).not.toContain("ARCHIVED-SYSTEM-INSTRUCTION-SENTINEL");
    expect(historyCompactions(read.frames)).toEqual([expect.objectContaining({ boundaryKey: expect.stringContaining("system-instruction-boundary") })]);
    expect(historyEntriesOfFrames(read.frames)).toEqual([
      expect.objectContaining({ kind: "message", role: "user", content: "active user remains" }),
    ]);
    expect(reads.paths).toContain(path.resolve(activePath));
    expect(reads.paths).not.toContain(path.resolve(archivePath));
  });

  it("reads the newest whole turns holding 100 rows from a >=5 MB active file, without reading or changing its standalone archive", async () => {
    const runId = "recent-window-large-standalone";
    const runDir = path.join(memoryDir, "agents", runId);
    await writeStandaloneMetadata(runId, runDir);
    const padding = "x".repeat(8_600);
    // One row per turn: the window is the newest 100 turns.
    const activeRows = Array.from({ length: 620 }, (_, index) => userTrace(`active-${index}`, index + 3, `active-${index}:${padding}`));
    const files = await archivePrefix(runDir, "standalone", activeRows);
    const activeStat = await fs.stat(files.activePath);
    expect(activeStat.size).toBeGreaterThanOrEqual(5 * 1024 * 1024);
    const hashesBefore = await Promise.all([sha256(files.activePath), sha256(files.archivePath), sha256(files.manifestPath)]);

    const reads = trackRawTraceReads();
    const startedAt = performance.now();
    let read: HistoryPage;
    try {
      read = await readHistory(runId);
    } finally {
      reads.restore();
    }
    const elapsedMs = performance.now() - startedAt;
    const rows = historyEntriesOfFrames(read.frames);
    console.info("[run-history-read-metrics]", JSON.stringify({ fixtureBytes: activeStat.size, storedRows: activeRows.length,
      returnedRows: rows.length, payloadBytes: Buffer.byteLength(JSON.stringify(read)), totalMs: Number(elapsedMs.toFixed(3)) }));

    expect(rows).toHaveLength(100);
    expect(rows[0]).toEqual(expect.objectContaining({ content: expect.stringMatching(/^active-520:/) }));
    expect(rows.at(-1)).toEqual(expect.objectContaining({ content: expect.stringMatching(/^active-619:/) }));
    expect(read.earlier, "the turns before the window").toEqual(expect.any(String));
    expect(JSON.stringify(read)).not.toContain("ARCHIVE-ONLY-MARKER");
    expect(elapsedMs).toBeLessThan(2_000);
    expect(reads.paths).toContain(path.resolve(files.activePath));
    expect(reads.paths).not.toContain(path.resolve(files.archivePath));
    // The chat reader looks in the manifest for the run's `runtime_switch` segments (autobyteus-316, I-10): the manifest may be read,
    // a compaction segment never, and nothing else.
    expect(reads.paths.filter((readPath) => readPath !== path.resolve(files.activePath) && readPath !== path.resolve(files.manifestPath)),
      "only the active file and the manifest are read").toEqual([]);
    expect(await Promise.all([sha256(files.activePath), sha256(files.archivePath), sha256(files.manifestPath)])).toEqual(hashesBefore);
  }, 15_000);

  it("reads a Team member's window from its active traces only and preserves its archive bytes", async () => {
    const teamRunId = "recent-window-team";
    const memberRunId = "recent-window-member";
    const memberDir = await writeTeamMetadata({ teamRunId, memberRunId, memberRouteKey: "worker" });
    const activeRows = Array.from({ length: 105 }, (_, index) => userTrace(`team-active-${index}`, index + 3, `team-active-${index}`));
    const files = await archivePrefix(memberDir, "team", activeRows);
    const archiveHashBefore = await sha256(files.archivePath);
    const reads = trackRawTraceReads();
    let read: HistoryPage;
    try {
      read = await readHistory(memberRunId, { teamRunId });
    } finally {
      reads.restore();
    }
    const rows = historyEntriesOfFrames(read.frames);
    expect(rows).toHaveLength(100);
    expect(rows[0]).toEqual(expect.objectContaining({ content: "team-active-5" }));
    expect(rows.at(-1)).toEqual(expect.objectContaining({ content: "team-active-104" }));
    expect(JSON.stringify(read)).not.toContain("ARCHIVE-ONLY-MARKER");
    expect(reads.paths).toContain(path.resolve(files.activePath));
    expect(reads.paths).not.toContain(path.resolve(files.archivePath));
    expect(reads.paths.filter((readPath) => readPath !== path.resolve(files.activePath) && readPath !== path.resolve(files.manifestPath)),
      "only the active file and the manifest are read").toEqual([]);
    expect(await sha256(files.archivePath)).toBe(archiveHashBefore);
  });

  it("reads exactly 275 standalone rows from the window to the beginning in whole-turn pages, without opening the archive", async () => {
    const runId = "active-page-275-standalone";
    const runDir = path.join(memoryDir, "agents", runId);
    await writeStandaloneMetadata(runId, runDir);
    const rows = Array.from({ length: 275 }, (_, index) => userTrace(`page-standalone-${index}`, index + 3, `event-${index}`));
    const files = await archivePrefix(runDir, "page-standalone", rows);
    await writeJsonl(files.activePath, rows);
    const hashesBefore = await Promise.all([sha256(files.activePath), sha256(files.archivePath), sha256(files.manifestPath)]);

    const reads = trackRawTraceReads();
    let pages: HistoryPage[];
    try {
      pages = await readToTheBeginning(runId);
    } finally {
      reads.restore();
    }
    // The window, then whole turns holding at least 100 rows each, to the beginning (whose cursor is null).
    expect(pages.map(eventIndexes)).toEqual([range(175, 274), range(75, 174), range(0, 74)]);
    expect(pages.map((page) => page.earlier === null)).toEqual([false, false, true]);
    expect(new Set(pages.flatMap((page) => historyEntriesOfFrames(page.frames).map((entry) => entry.messageId))).size).toBe(275);
    expect(JSON.stringify(pages)).not.toContain("ARCHIVE-ONLY-MARKER");
    expect(reads.paths).toContain(path.resolve(files.activePath));
    expect(reads.paths).not.toContain(path.resolve(files.archivePath));
    expect(await Promise.all([sha256(files.activePath), sha256(files.archivePath), sha256(files.manifestPath)])).toEqual(hashesBefore);
  });

  it("reads exactly 275 Team member rows to the beginning and refuses its cursor for another subject", async () => {
    const teamRunId = "active-page-275-team";
    const memberRunId = "active-page-275-member";
    const memberDir = await writeTeamMetadata({ teamRunId, memberRunId, memberRouteKey: "worker" });
    const rows = Array.from({ length: 275 }, (_, index) => userTrace(`page-team-${index}`, index + 3, `event-${index}`));
    const files = await archivePrefix(memberDir, "page-team", rows);
    await writeJsonl(files.activePath, rows);
    const archiveHashBefore = await sha256(files.archivePath);
    // Another subject: an admitted standalone run with the same turns, to present the member's cursor to.
    const otherRunId = "active-page-275-other-subject";
    const otherRunDir = path.join(memoryDir, "agents", otherRunId);
    await writeStandaloneMetadata(otherRunId, otherRunDir);
    await writeJsonl(path.join(otherRunDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), rows);

    const reads = trackRawTraceReads();
    let pages: HistoryPage[];
    try {
      pages = await readToTheBeginning(memberRunId, teamRunId);
      const window = pages[0]!;
      await expect(readHistory(otherRunId, { before: window.earlier, beforeTurnId: firstTurnOf(window) }))
        .rejects.toThrow("This history page cursor belongs to another run.");
      // The member read without its Team is another subject too.
      await expect(readHistory(memberRunId, { before: window.earlier, beforeTurnId: firstTurnOf(window) })).rejects.toThrow();
    } finally {
      reads.restore();
    }
    expect(pages.map(eventIndexes)).toEqual([range(175, 274), range(75, 174), range(0, 74)]);
    expect(reads.paths).toContain(path.resolve(files.activePath));
    expect(reads.paths).not.toContain(path.resolve(files.archivePath));
    expect(await sha256(files.archivePath)).toBe(archiveHashBefore);
  });

  it("keeps a cursor valid across an append and expires it after an atomic rewrite of the active file", async () => {
    const runId = "active-page-cursor-lifecycle";
    const runDir = path.join(memoryDir, "agents", runId);
    await writeStandaloneMetadata(runId, runDir);
    const rows = Array.from({ length: 275 }, (_, index) => userTrace(`cursor-event-${index}`, index + 3, `event-${index}`));
    const files = await archivePrefix(runDir, "cursor", rows);
    const archiveHashBefore = await sha256(files.archivePath);

    const window = await readHistory(runId);
    expect(eventIndexes(window)).toEqual(range(175, 274));
    expect(window.earlier).toBeTruthy();
    const beforeTurnId = firstTurnOf(window);

    await fs.appendFile(files.activePath, `${JSON.stringify(userTrace("cursor-event-275", 278, "event-275"))}\n`, "utf8");
    const afterAppend = await readHistory(runId, { before: window.earlier, beforeTurnId });
    expect(eventIndexes(afterAppend), "an append keeps the cursor and the page before the view's first turn").toEqual(range(75, 174));

    const replacementPath = `${files.activePath}.replacement`;
    await writeJsonl(replacementPath, rows.slice(1));
    await fs.rename(replacementPath, files.activePath);
    await expect(readHistory(runId, { before: afterAppend.earlier, beforeTurnId: firstTurnOf(afterAppend) }),
      "a rewritten trace expires the cursor: the view takes a new snapshot").rejects.toThrow("HISTORY_PAGE_EXPIRED");
    expect(await sha256(files.archivePath)).toBe(archiveHashBefore);
  });

  it("reads media and a tool call in the live frames' shape, its result included (DEC-004: a large result is in the window)", async () => {
    const runId = "active-page-closed-payload";
    const runDir = path.join(memoryDir, "agents", runId);
    await writeStandaloneMetadata(runId, runDir);
    const activePath = path.join(runDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME);
    const resultSentinel = "ACTIVE_PAGE_RESULT_SENTINEL".repeat(180_000);
    const baseRows: Record<string, unknown>[] = [
      { ...userTrace("media-user", 1, "user media"), media: { images: ["workspace://images/user.png"] } },
      assistantTrace("media-assistant", 2, "assistant media", {
        images: ["https://example.invalid/assistant.png"],
        audio: ["workspace://audio/assistant.wav"],
      }),
      {
        id: "tool-call", trace_type: "tool_call", tool_call_id: "call-1", tool_name: "search_web",
        tool_args: { query: "cats", hidden: { deep: true } },
        media: { images: ["workspace://images/tool.png"] },
        turn_id: "turn-tool", seq: 3, ts: 1_800_000_003, source_event: "api-e2e",
      },
    ];
    const resultRow = (toolResult: unknown): Record<string, unknown> => ({
      id: "tool-result", trace_type: "tool_result", tool_call_id: "call-1", tool_name: "search_web",
      tool_args: { query: "cats", hidden: { deep: true } }, tool_result: toolResult,
      content: "visible result summary", turn_id: "turn-tool", seq: 4,
      ts: 1_800_000_004, source_event: "api-e2e",
    });

    await writeJsonl(activePath, [...baseRows, resultRow({ resultSentinel, logs: ["TOOL_LOG_IN_RESULT"] })]);
    const activeBytes = (await fs.stat(activePath)).size;
    expect(activeBytes).toBeGreaterThan(4 * 1024 * 1024);
    const startedAt = performance.now();
    const read = await readHistory(runId);
    const elapsedMs = performance.now() - startedAt;
    const rows = historyEntriesOfFrames(read.frames);
    // The fixture's tool-call media and result text are not rows: the read gives what the live frames give (C-2), and no
    // recorder stores media on a tool trace (agent-memory/domain/memory-recording-models.ts: `media?: never`); the pre-688
    // page drew them from these fixture fields only.
    expect(rows.map((entry) => entry.kind)).toEqual(["message", "message", "tool_call"]);
    expect(rows[0]).toMatchObject({ role: "user", content: "user media", fileAttachments: [expect.objectContaining({ fileType: "image", uri: "workspace://images/user.png" })] });
    expect(rows[1]).toMatchObject({ role: "assistant", content: "assistant media",
      media: { images: ["https://example.invalid/assistant.png"], audio: ["workspace://audio/assistant.wav"] } });
    // A stored tool call reads as the live frames show it (C-2): its arguments and its result.
    expect(rows[2]).toMatchObject({ invocationId: "call-1", toolName: "search_web", toolStatus: "success",
      toolArgs: { query: "cats", hidden: { deep: true } }, toolResult: { resultSentinel, logs: ["TOOL_LOG_IN_RESULT"] } });
    expect(elapsedMs).toBeLessThan(2_000);
    console.info("[run-history-read-tool-result-metrics]", JSON.stringify({ fixtureBytes: activeBytes, frames: read.frames.length,
      payloadBytes: Buffer.byteLength(JSON.stringify(read)), totalMs: Number(elapsedMs.toFixed(3)) }));
  }, 15_000);
});
