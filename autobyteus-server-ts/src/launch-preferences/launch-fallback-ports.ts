/**
 * The delegation's layers after a blocked skip (R-2, R-17): this agent's history pick among what is usable now, then,
 * only `withNodeFallback` (the inherited launch can't run either), the node fallback; null when none. `chosenBy` is the
 * launch origin it records (R-8, R-19).
 */
export type FallbackLaunchPort = Readonly<{
  /** `exclude`: a launch that just failed, never the answer (the failed-turn picker's suggestion, autobyteus-83). */
  fallbackLaunch(agentDefinitionId: string, withNodeFallback: boolean, exclude?: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>): Promise<Readonly<{
    runtimeKind: string; llmModelIdentifier: string; chosenBy: "agent_history" | "node_fallback";
  }> | null>;
}>;

let fallback: FallbackLaunchPort | null = null;

export const configureFallbackLaunch = (port: FallbackLaunchPort): Readonly<{ close(): void }> => {
  if (fallback) throw new Error("The fallback launch is already configured.");
  fallback = port;
  return { close: () => { if (fallback === port) fallback = null; } };
};

/** The process's fallback launch; none on a server that does not compose the usage-limit switch. */
export const PROCESS_FALLBACK_LAUNCH: FallbackLaunchPort = Object.freeze({
  fallbackLaunch: (agentDefinitionId: string, withNodeFallback: boolean, exclude?: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>) =>
    fallback?.fallbackLaunch(agentDefinitionId, withNodeFallback, exclude) ?? Promise.resolve(null),
});
