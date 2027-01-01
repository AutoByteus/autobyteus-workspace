/** A top-level run that can be started in the Agent Builder: an Agent run or a Team run. */
export type AgentBuilderRunRoot = Readonly<{ kind: "agent" | "agent_team"; runId: string }>;

/**
 * Which top-level runs were started in the Agent Builder (autobyteus-927). Run creation records a start through this
 * port, once per run and before the run's own records; run history asks it for each run it lists. It is bound by
 * `compositions/agent-builder-runs-composition.ts` (`agent-builder/` owns the record).
 */
export interface AgentBuilderRuns {
  recordStart(run: AgentBuilderRunRoot): Promise<void>;
  has(runId: string): boolean;
}

let configured: AgentBuilderRuns | null = null;

/** Bound once per process by the composition; `close()` releases the binding. */
export const configureAgentBuilderRuns = (runs: AgentBuilderRuns): Readonly<{ close(): void }> => {
  configured = runs;
  return Object.freeze({ close: () => { if (configured === runs) configured = null; } });
};

/** Records a run started in the Agent Builder; without one composed in this process, the start is refused. */
export const recordAgentBuilderRunStart = async (run: AgentBuilderRunRoot): Promise<void> => {
  if (!configured) throw new Error("The Agent Builder is not available in this process; a run cannot be started in it.");
  await configured.recordStart(run);
};

/** False also where none is composed, which is right: nothing can be recorded there. */
export const isAgentBuilderRun = (runId: string): boolean => configured?.has(runId) ?? false;
