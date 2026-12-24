import { reactive } from 'vue';
import type { TokenUsageTps, TokenUsageUpdatedPayload } from '~/types/tokenUsageMeter';

/**
 * Meter-private, session-local newest TPS per exact AgentRun. The server decides each model
 * call's TPS; a report without one leaves the shown value unchanged. Nothing is kept on reload.
 */
export const createTokenUsageThroughput = () => {
  const latest = reactive<Record<string, TokenUsageTps>>({});

  function getRunTps(runId: string | null | undefined): TokenUsageTps | null {
    return runId ? latest[runId.trim()] ?? null : null;
  }

  function record(runId: string, reading: TokenUsageUpdatedPayload['output_throughput']): void {
    if (!reading) return;
    latest[runId] = { method: reading.method, outputTokens: reading.output_tokens, durationMs: reading.duration_ms, model: reading.model };
  }

  return { getRunTps, record };
};
