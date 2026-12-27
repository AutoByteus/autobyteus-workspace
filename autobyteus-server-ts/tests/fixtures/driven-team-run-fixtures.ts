/**
 * A real flat Team run whose members' agent runs are stand-ins the test drives (autobyteus-87): the real factory,
 * manager and execution admission run; only what a runtime would do is faked.
 */
import { vi } from "vitest";
import { AgentRunEventType, stampForDelivery } from "../../src/agent-execution/domain/agent-run-event.js";
import { AgentRunMemoryLocator } from "../../src/agent-collaboration/execution/services/agent-run-memory-locator.js";
import { FlatTeamExecutionFactory } from "../../src/agent-team-execution/local/flat-team-execution-factory.js";
import type { RunModelSelectionValidator } from "../../src/llm-management/services/run-model-selection-service.js";
import type { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";
import { OFFERED_MODEL_EXECUTION_FACTORY } from "../helpers/explicit-host-collaborators.js";
import { testActivationManager } from "./agent-run-preparation-fixtures.js";

/** Every stored model is offered: these runs' launches are not what this test is about. */
export const offeredModelSelectionValidator = Object.freeze({
  validateMany: async (inputs: Parameters<RunModelSelectionValidator["validateMany"]>[0]) => inputs.map(({ selection }) => ({ kind: "valid" as const, selection })),
  validate: async ({ selection }: Parameters<RunModelSelectionValidator["validate"]>[0]) => ({ kind: "valid" as const, selection }),
}) as unknown as RunModelSelectionValidator;

/** A member's run whose status the test sets; it tells each change to its subscribers as a real AgentRun does. */
export const drivenAgentRun = (runId: string) => {
  let status = "idle";
  const listeners = new Set<(event: unknown) => void>();
  const quiet = () => ({ cancel: vi.fn(), commit: () => ({ finish: async () => ({ accepted: true as const }) }) });
  return {
    runId,
    bindExecutionAdmissionFence: vi.fn(),
    isActive: () => true,
    getPlatformAgentRunId: () => null,
    getStatusSnapshot: () => ({ status }),
    subscribeToEvents: (listener: (event: unknown) => void) => { listeners.add(listener); return () => listeners.delete(listener); },
    setStatus(next: "idle" | "running") {
      status = next;
      const event = stampForDelivery({ eventType: AgentRunEventType.AGENT_STATUS, runId, statusHint: null, payload: { status } });
      listeners.forEach((listener) => listener(event));
    },
    interrupt: vi.fn(async () => ({ accepted: true as const })),
    postUserMessage: vi.fn(async () => ({ accepted: true as const })),
    prepareTermination: async () => quiet(),
    tryPrepareTerminationIfQuiescent: async () => status === "running" ? null : quiet(),
  };
};

/** The real flat Team factory; only the members' agent runs are stand-ins. */
export const realTeamFactory = (memoryDir: string) => {
  const runs = new Map<string, ReturnType<typeof drivenAgentRun>>();
  const factory = new FlatTeamExecutionFactory({
    executionFactory: OFFERED_MODEL_EXECUTION_FACTORY,
    agentRunManager: testActivationManager({
      newPreparation: async ({ config, runId }: { config: { runtimeKind: RuntimeKind }; runId: string }) => {
        const run = drivenAgentRun(runId);
        runs.set(runId, run);
        return { runId, runtimeKind: config.runtimeKind, platformAgentRunId: `platform-${runId}`,
          commitPublication: () => run, abort: async () => ({ kind: "aborted" as const }) };
      },
      tryPrepareAgentRunTerminationIfQuiescent: (run: ReturnType<typeof drivenAgentRun>) => run.tryPrepareTerminationIfQuiescent(),
      releaseExactRun: async () => ({ accepted: true as const }),
    }) as never,
    memoryLocator: new AgentRunMemoryLocator({ memoryDir }),
    activityInspector: { inspect: () => ({ kind: "none" }) } as never,
  });
  return { factory, runs };
};
