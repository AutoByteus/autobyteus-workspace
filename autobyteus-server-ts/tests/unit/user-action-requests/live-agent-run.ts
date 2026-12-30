// A real AgentRun over a backend double, for the user action request tests: an input gets a turn of its own, and the run
// publishes its row as it enters that turn, as in production.
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { vi } from "vitest";
import { AgentRunConfig } from "../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRun } from "../../../src/agent-execution/domain/agent-run.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../src/agent-execution/domain/agent-runtime-lifecycle-snapshot.js";
import type { MemberExecutionContext } from "../../../src/agent-collaboration/execution/domain/member-execution-context.js";
import type { RootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";

const idle: AgentRuntimeLifecycleSnapshot = { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } };

/** `root`: the collaboration root of a Team member or Org unit member; absent for a standalone or delegated agent. */
export const liveAgentRun = (runId: string, root: RootExecutionIdentity | null = null) => {
  const context = new AgentRunContext({ runId, config: new AgentRunConfig({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, agentDefinitionId: "def",
    llmModelIdentifier: "m", autoExecuteTools: false, workspaceId: null, llmConfig: null,
    memberExecutionContext: { identity: { root: root ?? { rootSubjectKind: "agent", rootRunId: runId } } } as MemberExecutionContext }), runtimeContext: null });
  let source: ((events: readonly AgentRunEvent[]) => void | Promise<void>) | null = null;
  let turns = 0;
  const turnEvent = (eventType: AgentRunEventType, turnId: string): AgentRunEvent =>
    ({ eventType, runId, payload: { turnId, turn_id: turnId, origin: "input" }, statusHint: null });
  const backend = {
    runId, runtimeKind: context.config.runtimeKind, compactionRecovery: { kind: "unsupported" } as const,
    backgroundTaskInspection: { kind: "unsupported" } as const,
    inputCapabilities: { activeTurnAppend: "unsupported" }, getContext: () => context, getPlatformAgentRunId: () => "p",
    isActive: () => true, getLifecycleSnapshot: () => idle,
    subscribeToSourceEventBatches: (next: typeof source) => { source = next; return () => { source = null; }; },
    dispatchUserInput: vi.fn(async () => {
      const turnId = `turn-${++turns}`;
      await source?.([turnEvent(AgentRunEventType.TURN_STARTED, turnId)]);
      setTimeout(() => void source?.([turnEvent(AgentRunEventType.TURN_COMPLETED, turnId)]), 0);
      return { forwarded: true, turnId };
    }),
    approveToolInvocation: vi.fn(), interrupt: vi.fn(), terminate: vi.fn(),
  };
  const run = new AgentRun({ executionProfileKind: "general", providerInputNormalizer: { normalizeForProvider: (dispatch: never) => dispatch }, context, backend: backend as never });
  const published: AgentRunEvent[] = [];
  run.subscribeToEvents((event) => published.push(event));
  const completed = () => published.filter((event) => event.eventType === AgentRunEventType.TURN_COMPLETED).length;
  return {
    run,
    /** The types of the run's events so far. */
    events: () => published.map((event) => event.eventType),
    /** Posts an input and waits until its turn ended. */
    say: async (message: AgentInputUserMessage) => {
      const before = completed();
      await run.postUserMessage(message);
      await vi.waitFor(() => { if (completed() === before) throw new Error("The input's turn has not ended."); });
    },
  };
};

/** Lets the run's queued events reach their listeners. */
export const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
