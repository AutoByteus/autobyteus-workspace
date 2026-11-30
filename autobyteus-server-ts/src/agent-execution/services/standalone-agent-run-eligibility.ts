import type { AgentRunMetadata } from "../../run-history/store/agent-run-metadata-types.js";
import type { RunHandOver } from "../../llm-management/domain/run-model-selection.js";

/**
 * A standalone run is collaboration-eligible (it can delegate) unless it is application-owned or system-owned (autobyteus-32 AR-001: the
 * Model Router agent's run gets no member context, so no automatic collaboration tools).
 */
export const isCollaborationEligibleStandaloneRun = (metadata: AgentRunMetadata): boolean =>
  !metadata.applicationExecutionContext && !metadata.systemRunOwner;

/**
 * A stopped standalone Agent run can switch its agent runtime (autobyteus-316) when it was started and is not application-owned
 * or system-owned, whoever delegated it: a run delegated on this node or by a peer node switches like any (CM-10: the node
 * that runs it owns its runtime; autobyteus-18). The one rule; the server decides, the web uses only the coarse run kind.
 */
export const canSwitchRuntime = (metadata: AgentRunMetadata): boolean =>
  isCollaborationEligibleStandaloneRun(metadata) && Boolean(metadata.startedAt);

/**
 * A stopped standalone run's hand-over capability (autobyteus-53, DEC-006): `available` when it can switch its agent
 * runtime (`canSwitchRuntime`), so a native capacity mismatch hands over instead of being refused; `no_session` when
 * it was never started (nothing to continue, DEC-007); otherwise `unavailable` (application- or system-owned), which keeps
 * today's refusal.
 */
export const stoppedRunHandOver = (metadata: AgentRunMetadata): RunHandOver =>
  canSwitchRuntime(metadata) ? "available" : !metadata.startedAt ? "no_session" : "unavailable";
