import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { ConfiguredExecutionNode } from "../../agent-team-execution/domain/team-run-execution-tree.js";
import { isConfiguredAgentExecution } from "../../run-history/domain/run-execution-tree-shared-records.js";
import type {
  ApplicationAgentExecution,
  ApplicationAgentLaunchResult,
  ApplicationExecutionInputDisposition,
  ApplicationExecutionLifecycle,
  ApplicationExecutionMemoryLookup,
  ApplicationExecutionRunRows,
  ApplicationExecutionScopeBuildInput,
  ApplicationExecutionStreaming,
  ApplicationExecutionToolReadiness,
  ApplicationPublishedArtifactAccess,
  ApplicationTeamExecution,
  ApplicationTeamLaunchMember,
  ApplicationTeamLaunchResult,
} from "./application-execution-scope-contracts.js";
import {
  buildApplicationExecutionScopeKernel,
  type ApplicationExecutionScopeKernel,
} from "./application-execution-scope-kernel-builder.js";

type ScopeState = "OPEN" | "QUIESCED" | "CLOSED";

const ACCEPTED = Object.freeze({ kind: "ACCEPTED" } as const);
const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};
const NOT_AVAILABLE = Object.freeze({ kind: "NOT_AVAILABLE" } as const);

export class ApplicationExecutionScope {
  readonly agentExecution: ApplicationAgentExecution;
  readonly teamExecution: ApplicationTeamExecution;
  readonly streaming: ApplicationExecutionStreaming;
  readonly artifacts: ApplicationPublishedArtifactAccess;
  readonly memory: ApplicationExecutionMemoryLookup;
  readonly toolReadiness: ApplicationExecutionToolReadiness;
  readonly lifecycle: ApplicationExecutionLifecycle;
  readonly runRows: ApplicationExecutionRunRows;

  private state: ScopeState = "OPEN";
  private closePromise: Promise<void> | null = null;

  private constructor(private readonly kernel: ApplicationExecutionScopeKernel) {
    this.agentExecution = Object.freeze<ApplicationAgentExecution>({
      createAgentRun: async (input) => {
        this.assertAcceptingRuns();
        const result = await this.kernel.agentRunService.createAgentRun(input);
        return Object.freeze<ApplicationAgentLaunchResult>({ runId: result.runId });
      },
      postAgentInput: (runId, message) => this.postAgentInput(runId, message),
      terminateAgentRun: (runId) => this.kernel.agentRunService.terminateAgentRun(runId),
      observeAgentRunLifecycle: (runId, listener) =>
        this.kernel.agentRunService.observeAgentRunLifecycle(runId, listener),
    });
    this.teamExecution = Object.freeze<ApplicationTeamExecution>({
      createTeamRun: async (input) => {
        this.assertAcceptingRuns();
        return this.projectTeamLaunch(await this.kernel.teamRunService.createTeamRun(input));
      },
      createTeamRunFromRootConfig: async (input) => {
        this.assertAcceptingRuns();
        return this.projectTeamLaunch(
          await this.kernel.teamRunService.createTeamRunFromRootConfig(input),
        );
      },
      postTeamInput: (teamRunId, message, targetAgentRunId) =>
        this.postTeamInput(teamRunId, message, targetAgentRunId),
      terminateTeamRun: (teamRunId) =>
        this.kernel.teamRunService.terminateTeamRun(teamRunId),
      observeTeamRunLifecycle: (teamRunId, listener) =>
        this.kernel.teamRunService.observeTeamRunLifecycle(teamRunId, listener),
      requireLiveTeamMember: async (identity) => {
        if (identity.root.rootSubjectKind !== "agent_team") {
          throw new Error("Application execution scopes admit Team members only.");
        }
        const root = this.kernel.teamRunService.getActiveTeamRun(identity.root.rootRunId);
        if (!root) {
          throw new Error(`Root TeamRun '${identity.root.rootRunId}' is not active.`);
        }
        root.authorizeIdentity(identity);
      },
    });
    this.streaming = Object.freeze<ApplicationExecutionStreaming>({
      attach: (descriptor, listener) => this.kernel.streamSource.attach(descriptor, listener),
    });
    this.artifacts = Object.freeze<ApplicationPublishedArtifactAccess>({
      getRunPublishedArtifacts: (runId) =>
        this.kernel.projectionService.getRunPublishedArtifacts(runId),
      getPublishedArtifactsFromMemoryDir: (memoryDir) =>
        this.kernel.projectionService.getPublishedArtifactsFromMemoryDir(memoryDir),
      getPublishedArtifactRevisionText: (input) =>
        this.kernel.projectionService.getPublishedArtifactRevisionText(input),
      getPublishedArtifactRevisionTextFromMemoryDir: (input) =>
        this.kernel.projectionService.getPublishedArtifactRevisionTextFromMemoryDir(input),
    });
    this.memory = Object.freeze<ApplicationExecutionMemoryLookup>({
      resolveTeamMemberLocation: (input) =>
        this.kernel.memoryLocationService.resolveTeamMemberLocation(input),
    });
    this.toolReadiness = Object.freeze<ApplicationExecutionToolReadiness>({
      publishedArtifactPublisher: this.kernel.publicationService,
      assertReady: () => this.kernel.sessionAuthority.assertReady(),
    });
    this.runRows = kernel.runRows;
    this.lifecycle = Object.freeze<ApplicationExecutionLifecycle>({
      quiesce: () => this.quiesce(),
      close: () => this.close(),
    });
  }

  static create(input: ApplicationExecutionScopeBuildInput): ApplicationExecutionScope {
    const kernel = buildApplicationExecutionScopeKernel(input);
    try {
      return new ApplicationExecutionScope(kernel);
    } catch (error) {
      try {
        kernel.abortConstruction();
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          "Application execution scope construction failed.",
        );
      }
      throw error;
    }
  }

  /** Live Application agents (standalone and Team members) running on `runtimeKind`. */
  countActiveAgentRuns(runtimeKind: RuntimeKind): number {
    let count = 0;
    for (const runId of this.kernel.activeAgentRuns.listActiveRuns()) {
      if (this.kernel.activeAgentRuns.getActiveRun(runId)?.runtimeKind === runtimeKind) count += 1;
    }
    return count;
  }

  abortConstruction(): void {
    if (this.state === "CLOSED") return;
    this.state = "CLOSED";
    this.kernel.abortConstruction();
  }

  private assertAcceptingRuns(): void {
    if (this.state !== "OPEN") {
      throw new Error("Application execution is not accepting new runs.");
    }
  }

  private async postAgentInput(
    runId: string,
    message: Parameters<ApplicationAgentExecution["postAgentInput"]>[1],
  ): Promise<ApplicationExecutionInputDisposition> {
    const run = await this.kernel.agentRunService.resolveAgentRun(runId);
    if (!run) return NOT_AVAILABLE;
    const disposition = mapInputDisposition(await run.postUserMessage(message));
    if (disposition === ACCEPTED) {
      await recordTitle(runId, () => this.kernel.agentRunService.recordRunTitle(runId, message.content));
    }
    return disposition;
  }

  private async postTeamInput(
    teamRunId: string,
    message: Parameters<ApplicationTeamExecution["postTeamInput"]>[1],
    targetAgentRunId: string | null,
  ): Promise<ApplicationExecutionInputDisposition> {
    const run = await this.kernel.teamRunService.resolveActiveTeamRun(teamRunId);
    if (!run) return NOT_AVAILABLE;
    const disposition = mapInputDisposition(await run.postMessage(message, targetAgentRunId));
    if (disposition === ACCEPTED) {
      await recordTitle(teamRunId, () => this.kernel.teamRunService.recordRunTitle(teamRunId, message.content));
    }
    return disposition;
  }

  private projectTeamLaunch(
    run: Awaited<ReturnType<ApplicationExecutionScopeKernel["teamRunService"]["createTeamRun"]>>,
  ): ApplicationTeamLaunchResult {
    const members: ApplicationTeamLaunchMember[] = [];
    for (const node of run.getExecutionTreeSnapshot().rootTeam.members) {
      members.push(Object.freeze({ memberAddress: node.address, agentRunId: node.agentRunId }));
    }
    return Object.freeze({ teamRunId: run.teamRunId, members: Object.freeze(members) });
  }

  private quiesce(): void {
    if (this.state !== "OPEN") return;
    this.state = "QUIESCED";
    this.kernel.sessionAuthority.blockNewSessions();
  }

  private close(): Promise<void> {
    this.closePromise ??= this.closeInternal();
    return this.closePromise;
  }

  private async closeInternal(): Promise<void> {
    const errors: unknown[] = [];
    this.quiesce();
    try {
      await this.kernel.shutdownCoordinator.stopAllRuns();
    } catch (error) {
      errors.push(error);
    }
    try {
      this.kernel.sessionAuthority.close();
    } catch (error) {
      errors.push(error);
    }
    this.state = "CLOSED";
    if (errors.length) {
      throw new AggregateError(errors, "Application execution scope close failed.");
    }
  }
}

const mapInputDisposition = (
  result: { accepted: boolean; message?: string },
): ApplicationExecutionInputDisposition => result.accepted
  ? ACCEPTED
  : Object.freeze({ kind: "REJECTED", message: result.message ?? null });

/**
 * Record E `request` (autobyteus-732, SR-010): every input an app sends, a launch's initial input included, passes here,
 * so an accepted one names its run, as the Studio's input paths do (`recordRunTitle`: the catalog keeps the first
 * non-empty text). The input was accepted either way: a failed title write is logged, not returned.
 */
const recordTitle = async (runId: string, write: () => Promise<void>): Promise<void> => {
  try {
    await write();
  } catch (error) {
    logger.warn(`Failed to record the title of application run '${runId}': ${String(error)}`);
  }
};
