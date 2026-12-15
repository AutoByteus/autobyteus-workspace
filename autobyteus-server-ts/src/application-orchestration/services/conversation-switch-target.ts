import type { ApplicationConversationRun } from "../../application-platform/execution/application-execution-scope-contracts.js";
import type { RunRootRef } from "../../model-routing/services/switch-proposals.js";

/** The same failure identity for a picker's read and the switch it commits. A Team owns the member's traces. */
export const conversationSwitchTarget = (run: ApplicationConversationRun): Readonly<{ root: RunRootRef; agentRunId: string }> =>
  "agentRunId" in run
    ? { root: { kind: "agent", runId: run.agentRunId }, agentRunId: run.agentRunId }
    : { root: { kind: "agent_team", runId: run.teamRunId }, agentRunId: run.memberRunId };
