import { AgentRunMemoryRecorder } from "../../src/agent-memory/services/agent-run-memory-recorder.js";
import { AgentRunActivationRegistry } from "../../src/agent-execution/runtime/agent-run-activation-registry.js";
import { AgentRunResourceManager } from "../../src/agent-execution/services/agent-run-resource-manager.js";
import { getAgentStreamSequences } from "../../src/services/agent-streaming/agent-stream-sequence.js";
import { NO_TURN_FAILURES } from "../helpers/turn-failure-fakes.js";

export const createAgentRunManagerInfrastructureFixture = () => {
  const memoryRecorder = new AgentRunMemoryRecorder();
  const resourceManager = new AgentRunResourceManager({
  turnFailureRecorder: NO_TURN_FAILURES,
    runFileChangeService: { attachToRun: () => () => undefined },
    memoryRecorder, streamSequences: getAgentStreamSequences(),
    workJournalUpdater: { attachToRun: () => () => undefined },
    mcpServerInstances: { cleanupMcpServerInstancesForAgent: async () => undefined },
    runPasses: null,
  });
  return Object.freeze({
    activationRegistry: new AgentRunActivationRegistry(resourceManager),
    memoryRecorder,
    providerInputNormalizer: Object.freeze({
      normalizeForProvider: <T>(dispatch: T): T => dispatch,
    }),
  });
};
