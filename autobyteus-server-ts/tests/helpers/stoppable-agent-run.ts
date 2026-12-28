import { mkdirSync } from "node:fs";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { AgentRunConfig } from "../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, type AgentRunEvent } from "../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRunInputPreface } from "../../src/agent-execution/domain/agent-run-input-preface.js";
import { AgentRun } from "../../src/agent-execution/domain/agent-run.js";
import type { AgentRunBackendInputDispatch } from "../../src/agent-execution/input/agent-run-input-contract.js";
import { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";

/**
 * A real AgentRun over a fake backend that takes input as Antigravity does: nothing joins a running turn, and a Stop can
 * come after a turn's start was published and before its text was written (`stopBeforeNextWrite`).
 */
export const createStoppableAgentRun = (input: Readonly<{
  runId: string;
  agentDefinitionId: string;
  memoryDir: string;
  inputPreface: AgentRunInputPreface;
  /** What else the code under test reads or calls on the backend. */
  backend?: Readonly<Record<string, unknown>>;
}>) => {
  mkdirSync(input.memoryDir, { recursive: true });
  const context = new AgentRunContext({
    runId: input.runId,
    config: new AgentRunConfig({
      runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, agentDefinitionId: input.agentDefinitionId, llmModelIdentifier: "gemini",
      autoExecuteTools: true, workspaceId: null, llmConfig: null, memoryDir: input.memoryDir,
    }),
    runtimeContext: null,
  });
  let turns = 0;
  let activeTurn: string | null = null;
  let stopsBeforeWrite = false;
  /** The texts the program got, in order. */
  const written: string[] = [];
  let listener: ((events: readonly AgentRunEvent[]) => void | Promise<void>) | null = null;
  const publish = async (eventType: AgentRunEventType, payload: Record<string, unknown>) => {
    await listener?.([{ eventType, runId: input.runId, statusHint: null, payload }]);
  };
  /** Stop: the running turn ends as interrupted, and what waits behind it follows. */
  const stopTurn = async () => {
    const turnId = activeTurn;
    activeTurn = null;
    await publish(AgentRunEventType.TURN_INTERRUPTED, { turn_id: turnId });
  };
  const backend = {
    ...input.backend,
    runId: input.runId,
    runtimeKind: context.config.runtimeKind,
    compactionRecovery: { kind: "unsupported" } as const,
    backgroundTaskInspection: { kind: "unsupported" } as const,
    inputCapabilities: { activeTurnAppend: "unsupported" },
    getContext: () => context,
    getPlatformAgentRunId: () => `platform-${input.runId}`,
    isActive: () => true,
    getLifecycleSnapshot: () => activeTurn
      ? { availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: activeTurn } }
      : { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } },
    subscribeToSourceEventBatches: (next: NonNullable<typeof listener>) => { listener = next; return () => { listener = null; }; },
    dispatchUserInput: async (dispatch: AgentRunBackendInputDispatch) => {
      const turnId = `turn-${++turns}`;
      activeTurn = turnId;
      await publish(AgentRunEventType.TURN_STARTED, { turnId, turn_id: turnId, origin: "input" });
      if (stopsBeforeWrite) {
        stopsBeforeWrite = false;
        await stopTurn();
        return { forwarded: true, turnId, interruptedBeforeDelivery: true };
      }
      written.push(dispatch.message.content);
      return { forwarded: true, turnId };
    },
    approveToolInvocation: async () => ({ accepted: false }),
    interrupt: async () => ({ accepted: false }),
    terminate: async () => ({ accepted: true }),
  };
  const run = new AgentRun({ executionProfileKind: "general",
    providerInputNormalizer: { normalizeForProvider: (dispatch: AgentRunBackendInputDispatch) => dispatch },
    context,
    backend: backend as never,
    inputPreface: input.inputPreface,
  });
  return {
    run, written, stopTurn,
    turns: () => turns,
    stopBeforeNextWrite: () => { stopsBeforeWrite = true; },
    say: (text: string) => run.postUserMessage(new AgentInputUserMessage(text, SenderType.USER, null, {})),
  };
};
