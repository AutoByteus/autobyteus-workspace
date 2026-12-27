import type { AgentOperationResult } from "../../agent-execution/domain/agent-operation-result.js";
import { SETTINGS_LAUNCH_SOURCE } from "../../agent-collaboration/domain/launch-configuration-source.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { ApplicationRunAccess } from "../../agent-execution/runtime/application-run-access.js";
import type { ApplicationAgentConversationHistory } from "../../application-agent-communication/domain/application-agent-conversation-history.js";
import type { ScopedAgentToolMcpSessionAuthority } from "../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { ApplicationAgentStreamRuntimeSource } from "../../application-agent-streaming/services/application-agent-stream-runtime-source.js";
import type { ApplicationRunRows } from "../../run-history/services/application-run-rows.js";
import type {
  ApplicationAgentExecution,
  ApplicationAgentLaunchResult,
  ApplicationExecutionConversationRuns,
  ApplicationExecutionInputDisposition,
  ApplicationExecutionLifecycle,
  ApplicationExecutionMemoryLookup,
  ApplicationExecutionScopeBuildInput,
  ApplicationExecutionStreaming,
  ApplicationExecutionToolReadiness,
  ApplicationPublishedArtifactAccess,
  ApplicationTeamExecution,
  ApplicationTeamLaunchMember,
  ApplicationTeamLaunchResult,
} from "./application-execution-scope-contracts.js";
import { buildApplicationExecutionProfile } from "./application-execution-profile-builder.js";
import { ApplicationExecutionShutdownCoordinator } from "./application-execution-shutdown-coordinator.js";

type ScopeState = "OPEN" | "QUIESCED" | "CLOSED";

const ACCEPTED = Object.freeze({ kind: "ACCEPTED" } as const);
const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};
const NOT_AVAILABLE = Object.freeze({ kind: "NOT_AVAILABLE" } as const);

/**
 * The application platform's one entry into runs (autobyteus-80): a port over the process's run machinery
 * (`ApplicationRunAccess`), its admission (no new runs once quiescing), and the Application profile's lifetime: attached
 * when the scope is built (in the platform build, before binding recovery), detached when it closes. It owns no live
 * runs: the applications' runs live in the process's one manager, stamped `application`.
 */
export class ApplicationExecutionScope {
  readonly agentExecution: ApplicationAgentExecution;
  readonly teamExecution: ApplicationTeamExecution;
  readonly streaming: ApplicationExecutionStreaming;
  readonly history: ApplicationAgentConversationHistory;
  readonly conversationRuns: ApplicationExecutionConversationRuns;
  readonly artifacts: ApplicationPublishedArtifactAccess;
  readonly memory: ApplicationExecutionMemoryLookup;
  readonly toolReadiness: ApplicationExecutionToolReadiness;
  readonly lifecycle: ApplicationExecutionLifecycle;
  readonly runRows: ApplicationRunRows;

  private state: ScopeState = "OPEN";
  private closePromise: Promise<void> | null = null;
  private readonly shutdownCoordinator: ApplicationExecutionShutdownCoordinator;

  private constructor(
    private readonly access: ApplicationRunAccess,
    private readonly authority: ScopedAgentToolMcpSessionAuthority,
    private readonly detachProfile: () => void,
  ) {
    this.agentExecution = Object.freeze<ApplicationAgentExecution>({
      createAgentRun: async (input) => {
        this.assertAcceptingRuns();
        const result = await this.access.agentRuns.createAgentRun(input);
        return Object.freeze<ApplicationAgentLaunchResult>({ runId: result.runId });
      },
      postAgentInput: (runId, message) => this.postAgentInput(runId, message),
      // The scope is the owner of its applications' runs: its Stop is the owner's (the app's host routes here).
      terminateAgentRun: (runId) => this.access.agentRuns.terminateAgentRunAsOwner(runId),
      restoreAgentRun: async (runId) => {
        if (this.access.agentRunReads.getActiveRun(runId)) return;
        this.assertAcceptingRuns();
        await this.access.agentRuns.restoreAgentRun(runId);
      },
      prepareIdleShutdown: (runId) => this.access.agentRuns.prepareIdleShutdownAsOwner(runId),
      interruptAgentRun: async (runId) => { await this.access.agentRunReads.getActiveRun(runId)?.interrupt(null); },
      checkRuntimeSwitch: (input) => this.access.agentRuntimeSwitch.checkInPlaceRuntimeSwitch(input),
      switchRuntimeInPlace: async (input) => {
        this.assertAcceptingRuns();
        return this.access.agentRuntimeSwitch.switchRuntimeInPlace(input);
      },
      switchBoundRunInPlace: async (input, mayStop) => {
        this.assertAcceptingRuns();
        return this.access.agentRuntimeSwitch.switchBoundRunAsOwner(input, mayStop);
      },
      continueFailedTurn: async (runId, turnId) => {
        this.assertAcceptingRuns();
        return this.access.conversationRuns.continueTurn({ agentRunId: runId }, turnId);
      },
      observeAgentRunLifecycle: (runId, listener) =>
        this.access.agentRuns.observeAgentRunLifecycle(runId, listener),
    });
    this.teamExecution = Object.freeze<ApplicationTeamExecution>({
      createTeamRun: async (input) => {
        this.assertAcceptingRuns();
        return this.projectTeamLaunch(await this.access.teamRuns.createTeamRun(input));
      },
      createTeamRunFromRootConfig: async (input) => {
        this.assertAcceptingRuns();
        return this.projectTeamLaunch(
          await this.access.teamRuns.createTeamRunFromRootConfig(input),
        );
      },
      postTeamInput: (teamRunId, message, targetAgentRunId) =>
        this.postTeamInput(teamRunId, message, targetAgentRunId),
      terminateTeamRun: (teamRunId) =>
        this.access.teamRuns.terminateTeamRunAsOwner(teamRunId),
      restoreTeamRunForInput: async (teamRunId) => {
        if (this.access.teamRunReads.getActiveTeamRun(teamRunId)) return;
        this.assertAcceptingRuns();
        const restored = await this.access.teamRuns.restoreForInput(teamRunId);
        if ("accepted" in restored) throw new Error(restored.message, { cause: restored });
      },
      prepareIdleShutdown: (teamRunId) => this.access.teamRuns.prepareIdleShutdownAsOwner(teamRunId),
      interruptTeamMember: async (teamRunId, memberRunId) => {
        await this.access.teamRunReads.getActiveTeamRun(teamRunId)?.executeAgentCommand(memberRunId, { kind: "interrupt" });
      },
      interruptTeam: async (teamRunId) => {
        const root = this.access.teamRunReads.getActiveTeamRun(teamRunId);
        if (!root) return;
        // A former member without the mark has stopped and is not asked.
        const { members, formerMembers = [] } = this.rootTeamOf(root);
        await Promise.all([...members, ...formerMembers.filter((member) => member.leaving)]
          .map((member) => root.executeAgentCommand(member.agentRunId, { kind: "interrupt" })));
      },
      switchMemberRuntime: async (teamRunId, memberRunId, input) => {
        this.assertAcceptingRuns();
        const root = this.access.teamRuns.getActiveTeamRun(teamRunId);
        if (!root) return { kind: "failed", reason: "its Team run is not running" };
        return root.switchAgentRuntime(memberRunId, { ...input, notice: null });
      },
      saveMemberLaunch: async (teamRunId, memberAddress, launch) => {
        this.assertAcceptingRuns();
        const result = await this.access.teamRuns.updateSelections({
          teamRunId, mayStop: "all", launchSource: SETTINGS_LAUNCH_SOURCE,
          selectionPatches: [{
            scopeKind: "CONFIGURED_AGENT", scopeAddress: memberAddress, runtimeKind: launch.runtimeKind as RuntimeKind,
            llmModelIdentifier: launch.llmModelIdentifier, llmConfig: launch.llmConfig,
          }],
        });
        const interrupted = result.stopped.interruptedAddresses.includes(memberAddress);
        switch (result.outcome) {
          case "UPDATED": return { kind: "switched", interrupted };
          case "UNCHANGED": return { kind: "unchanged", interrupted };
          default: return { kind: "refused", reason: result.message, interrupted };
        }
      },
      continueMemberTurn: async (teamRunId, memberRunId, turnId) => {
        this.assertAcceptingRuns();
        return this.access.conversationRuns.continueTurn({ teamRunId, memberRunId }, turnId);
      },
      observeTeamRunLifecycle: (teamRunId, listener) =>
        this.access.teamRuns.observeTeamRunLifecycle(teamRunId, listener),
      requireLiveTeamMember: async (identity) => {
        if (identity.root.rootSubjectKind !== "agent_team") {
          throw new Error("Application execution scopes admit Team members only.");
        }
        const root = this.access.teamRuns.getActiveTeamRun(identity.root.rootRunId);
        if (!root) {
          throw new Error(`Root TeamRun '${identity.root.rootRunId}' is not active.`);
        }
        root.authorizeIdentity(identity);
      },
    });
    const streamSource = new ApplicationAgentStreamRuntimeSource({
      agentRunManager: access.agentRunReads,
      agentRuns: access.agentRuns,
      teamRunManager: access.teamRunReads,
    });
    this.streaming = Object.freeze<ApplicationExecutionStreaming>({
      whenSettled: (descriptor) => streamSource.whenSettled(descriptor),
      attach: (descriptor, listener) => streamSource.attach(descriptor, listener),
    });
    this.history = Object.freeze<ApplicationAgentConversationHistory>({
      agentRunHistory: (runId, page) => this.access.runViews.agentViews.getHistory(runId, page),
      teamMemberHistory: (teamRunId, memberRunId, page) =>
        this.access.runViews.teamMemberViews.getHistory(teamRunId, memberRunId, page),
    });
    this.conversationRuns = Object.freeze<ApplicationExecutionConversationRuns>({
      factsOf: (run) => this.access.conversationRuns.factsOf(run),
      failureStateOf: (run, turnId) => this.access.conversationRuns.failureStateOf(run, turnId),
      continuableTurnOf: (run) => this.access.conversationRuns.continuableTurnOf(run),
      workOf: (run) => this.access.conversationRuns.workOf(run),
      continueStopped: (run, work) => this.access.conversationRuns.continueStopped(run, work),
    });
    this.artifacts = Object.freeze<ApplicationPublishedArtifactAccess>({
      getRunPublishedArtifacts: (runId) =>
        this.access.projections.getRunPublishedArtifacts(runId),
      getPublishedArtifactsFromMemoryDir: (memoryDir) =>
        this.access.projections.getPublishedArtifactsFromMemoryDir(memoryDir),
      getPublishedArtifactRevisionText: (input) =>
        this.access.projections.getPublishedArtifactRevisionText(input),
      getPublishedArtifactRevisionTextFromMemoryDir: (input) =>
        this.access.projections.getPublishedArtifactRevisionTextFromMemoryDir(input),
    });
    this.memory = Object.freeze<ApplicationExecutionMemoryLookup>({
      resolveTeamMemberLocation: (input) =>
        this.access.memoryLocations.resolveTeamMemberLocation(input),
    });
    this.toolReadiness = Object.freeze<ApplicationExecutionToolReadiness>({
      publishedArtifactPublisher: this.access.publisher,
      assertReady: () => this.authority.assertReady(),
    });
    this.runRows = access.runRows;
    this.shutdownCoordinator = new ApplicationExecutionShutdownCoordinator(access);
    this.lifecycle = Object.freeze<ApplicationExecutionLifecycle>({
      quiesce: () => this.quiesce(),
      close: () => this.close(),
    });
  }

  /** Builds the Application profile and attaches it to the process's manager (before any application run is restored). */
  static create(input: ApplicationExecutionScopeBuildInput): ApplicationExecutionScope {
    const { runAccess, ...profileInput } = input;
    const { profile, authority } = buildApplicationExecutionProfile({ ...profileInput, publisher: runAccess.publisher });
    let detachProfile: (() => void) | null = null;
    try {
      detachProfile = runAccess.attachApplicationProfile(profile);
      return new ApplicationExecutionScope(runAccess, authority, detachProfile);
    } catch (error) {
      try {
        detachProfile?.();
        authority.close();
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], "Application execution scope construction failed.");
      }
      throw error;
    }
  }

  abortConstruction(): void {
    if (this.state === "CLOSED") return;
    this.state = "CLOSED";
    try {
      this.authority.close();
    } finally {
      this.detachProfile();
    }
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
    const run = await this.access.agentRuns.resolveInputReadyAgentRun(runId).catch(() => null);
    if (!run) return NOT_AVAILABLE;
    const disposition = mapInputDisposition(await run.postUserMessage(message));
    if (disposition === ACCEPTED) {
      await recordTitle(runId, () => this.access.agentRuns.recordRunTitle(runId, message.content));
    }
    return disposition;
  }

  private async postTeamInput(
    teamRunId: string,
    message: Parameters<ApplicationTeamExecution["postTeamInput"]>[1],
    targetAgentRunId: string | null,
  ): Promise<ApplicationExecutionInputDisposition> {
    const run = await this.access.teamRuns.resolveActiveTeamRun(teamRunId);
    if (!run) return NOT_AVAILABLE;
    const disposition = mapInputDisposition(await run.postMessage(message, targetAgentRunId));
    if (disposition === ACCEPTED) {
      await recordTitle(teamRunId, () => this.access.teamRuns.recordRunTitle(teamRunId, message.content));
    }
    return disposition;
  }

  /** The scope's one reach into a Team run's tree. */
  private rootTeamOf(run: Pick<Awaited<ReturnType<ApplicationRunAccess["teamRuns"]["createTeamRun"]>>, "getExecutionTreeSnapshot">) {
    return run.getExecutionTreeSnapshot().rootTeam;
  }

  private projectTeamLaunch(
    run: Awaited<ReturnType<ApplicationRunAccess["teamRuns"]["createTeamRun"]>>,
  ): ApplicationTeamLaunchResult {
    const members: ApplicationTeamLaunchMember[] = [];
    for (const node of this.rootTeamOf(run).members) {
      members.push(Object.freeze({ memberAddress: node.address, agentRunId: node.agentRunId }));
    }
    return Object.freeze({ teamRunId: run.teamRunId, members: Object.freeze(members) });
  }

  private quiesce(): void {
    if (this.state !== "OPEN") return;
    this.state = "QUIESCED";
    this.authority.blockNewSessions();
  }

  private close(): Promise<void> {
    this.closePromise ??= this.closeInternal();
    return this.closePromise;
  }

  private async closeInternal(): Promise<void> {
    const errors: unknown[] = [];
    this.quiesce();
    try {
      await this.shutdownCoordinator.stopApplicationRuns();
    } catch (error) {
      errors.push(error);
    }
    try {
      this.authority.close();
    } catch (error) {
      errors.push(error);
    }
    // After it, an application's run cannot be activated until a platform attaches its profile again.
    this.detachProfile();
    this.state = "CLOSED";
    if (errors.length) {
      throw new AggregateError(errors, "Application execution scope close failed.");
    }
  }
}

const mapInputDisposition = (
  result: AgentOperationResult,
): ApplicationExecutionInputDisposition => result.accepted
  ? ACCEPTED
  : Object.freeze({
      kind: "REJECTED", message: result.message ?? null,
      ...(result.keyProblem ? { keyProblem: result.keyProblem } : {}),
    });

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
