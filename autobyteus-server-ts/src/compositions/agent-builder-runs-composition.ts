import { AgentBuilderRunService } from "../agent-builder/services/agent-builder-run-service.js";
import { AgentBuilderRunStore } from "../agent-builder/stores/agent-builder-run-store.js";
import { configureAgentBuilderRuns } from "../run-history/domain/agent-builder-runs.js";

/**
 * Binds the port run creation records through and run history asks (autobyteus-927). The record is read here, before any
 * run is restored or listed; `close()` releases the binding.
 */
export const composeAgentBuilderRuns = async (input: Readonly<{ appDataDir: string }>): Promise<Readonly<{ close(): void }>> => {
  const runs = new AgentBuilderRunService(new AgentBuilderRunStore(input.appDataDir));
  await runs.load();
  return configureAgentBuilderRuns({ recordStart: (run) => runs.recordStart(run), has: (runId) => runs.has(runId) });
};
