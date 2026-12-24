import { type ProcessAccount } from "../../runtime-management/runtime-accounts/runtime-account-types.js";
import type { AgentBackgroundTaskInspection } from '../domain/agent-background-task-view.js';
import type { BackgroundTaskEnd, BackgroundTaskStart } from "autobyteus-ts";
import type { CompactionRetryRequest, CompactionRecoveryBlock } from "autobyteus-ts/memory/compaction/compaction-recovery.js";
import type { AgentOperationResult } from "../domain/agent-operation-result.js";
import type { AgentRunContext, RuntimeAgentRunContext } from "../domain/agent-run-context.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { AgentRunEvent } from "../domain/agent-run-event.js";
import type { AgentDefinition } from "../../agent-definition/domain/models.js";
import type { AgentRuntimeLifecycleSnapshot } from "../domain/agent-runtime-lifecycle-snapshot.js";
import type {
  AgentRunBackendInputCapabilities,
  AgentRunBackendInputDispatch,
  AgentRunBackendInputDispatchResult,
  AgentRunBackendInputWaiting,
} from "../input/agent-run-input-contract.js";

export type AgentRunSourceEventBatchListener = (
  events: readonly AgentRunEvent[],
) => void | Promise<void>;
export type AgentRunSourceEventBatchUnsubscribe = () => void;

export type AgentRunCompactionRecoveryCapability =
  | { readonly kind: "unsupported" }
  | {
      readonly kind: "supported";
      getSnapshot(): CompactionRecoveryBlock | null;
      authorize(input: CompactionRetryRequest): Promise<"accepted" | "stale" | "stopped">;
    };

/**
 * Background-task completion notices delivered by the platform (autobyteus-338). `platform`: the runtime records
 * its background tasks' ends and hands over the ones not yet reported (each end is taken once), and lists the tasks
 * still running. `unsupported`: the runtime reports its background work itself or not at all.
 */
export type AgentRunBackgroundTaskNoticesCapability =
  | { readonly kind: "unsupported" }
  | {
      readonly kind: "platform";
      takeUnreportedEnds(): readonly BackgroundTaskEnd[];
      listRunning(): readonly BackgroundTaskStart[];
    };

/**
 * What `applyDefinitionTools` did with a definition's tools:
 * - `unchanged`: the runtime already has (or will have) exactly these tools;
 * - `applied`: the runtime has them from its next model call;
 * - `on_next_turn`: the runtime gets them when its session is reopened at the next turn start.
 *
 * `toolNames` are the names the agent calls (without an MCP prefix), now or at the next turn start.
 */
export type AgentRunToolListApplyResult = Readonly<{
  kind: "unchanged" | "applied" | "on_next_turn";
  toolNames: readonly string[];
}>;

export interface AgentRunBackend {
  processAccount(): ProcessAccount | null;
  readonly runId: string;
  readonly runtimeKind: RuntimeKind;
  readonly inputCapabilities: AgentRunBackendInputCapabilities;

  readonly backgroundTaskInspection: AgentBackgroundTaskInspection;
  readonly backgroundTaskNotices: AgentRunBackgroundTaskNoticesCapability;
  readonly compactionRecovery: AgentRunCompactionRecoveryCapability;
  getContext(): AgentRunContext<RuntimeAgentRunContext>;
  isActive(): boolean;
  getPlatformAgentRunId(): string | null;
  getLifecycleSnapshot(): AgentRuntimeLifecycleSnapshot;
  subscribeToSourceEventBatches(
    listener: AgentRunSourceEventBatchListener,
  ): AgentRunSourceEventBatchUnsubscribe;
  /** One message. `{ settled }` only for an append the running turn holds (the next message is then dispatched). */
  dispatchUserInput(
    dispatch: AgentRunBackendInputDispatch,
  ): Promise<AgentRunBackendInputDispatchResult | AgentRunBackendInputWaiting>;
  approveToolInvocation(
    invocationId: string,
    approved: boolean,
    reason?: string | null,
  ): Promise<AgentOperationResult>;
  /**
   * Interrupts the runtime's turn `turnId` (the canonical active turn the AgentRun passes). Answers `NO_ACTIVE_TURN`
   * when `turnId` is not, or is no longer, the runtime's active turn; any other refusal is a real failure.
   */
  interrupt(turnId: string | null): Promise<AgentOperationResult>;
  terminate(): Promise<AgentOperationResult>;
  /**
   * Resolves the runtime's tools from this definition against the tools available now, and gives them to the
   * runtime: at once where it can take them, otherwise at its next turn start. An unchanged definition is resolved
   * too (a configured MCP tool may have come or gone); the kind says whether the names changed. Removal is
   * enforced by the Agent Tools endpoint at once on every runtime.
   */
  applyDefinitionTools(definition: AgentDefinition): Promise<AgentRunToolListApplyResult>;
  /** The tool names the runtime has now. */
  getToolNames(): readonly string[];
  /**
   * Sets up this definition's skills that the run does not have yet, as its runtime does at activation (a link in
   * its skill folder; AutoByteus native: nothing). Never removes a skill. A skill that cannot be set up is logged;
   * the returned promise does not reject for it.
   */
  applyDefinitionSkills(definition: AgentDefinition): Promise<void>;
}
