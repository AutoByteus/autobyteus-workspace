import type { AgentTokenUsageUpdate } from '@autobyteus/agent-presentation-contracts';
import type { UsageFigures } from '~/types/usageFigures';

/** The usage event of an agent's own stream, a Team's or an Org's: the agent's whole usage after a call, and the call's speed. */
export type TokenUsageUpdatedPayload = AgentTokenUsageUpdate;

/** What an agent, a Team or an Org used. The latest prompt, context and model are the agent's own, never a delegated run's. */
export interface TokenUsageRunSummary extends UsageFigures {
  runId: string;
  /** How many delegated runs the figures include. */
  delegatedRunCount: number;
  latestPromptTokens: number | null;
  effectiveContextWindowTokens: number | null;
  contextWindowUsagePercent: number | null;
  /** The runtime's own auto-compaction threshold for the latest reading; null when not reported. */
  contextCompactionThresholdTokens: number | null;
  latestRuntimeKind: string | null;
  hasCacheWriteRateAssumption: boolean;
  /** The freshness key: of two summaries of the same runs, the one with the higher revision is the newer. */
  revision: number;
}

/** The newest TPS received for one exact AgentRun, with the model that call reported. */
export interface TokenUsageTps {
  method: 'generation' | 'end_to_end';
  outputTokens: number;
  durationMs: number;
  model: string | null;
}
