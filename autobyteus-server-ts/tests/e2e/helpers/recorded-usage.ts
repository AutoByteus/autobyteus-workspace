import { vi } from "vitest";
import type { TokenUsageUpdatedPayload } from "../../../src/agent-execution/domain/agent-run-token-usage.js";
import { TokenUsageRunAccumulator } from "../../../src/token-usage/services/token-usage-run-accumulator.js";

/**
 * What the server in this process records of each usage report, in order. A client reads only the run's summary, on the
 * live event and over GraphQL; a test that is about one report (its call, its tokens, its reading) reads it here.
 */
export const watchRecordedUsage = () => {
  const recorded: TokenUsageUpdatedPayload[] = [];
  const record = TokenUsageRunAccumulator.prototype.recordObservation;
  const spy = vi.spyOn(TokenUsageRunAccumulator.prototype, "recordObservation").mockImplementation(
    async function (this: TokenUsageRunAccumulator, observation) {
      const result = await record.call(this, observation);
      recorded.push(result);
      return result;
    },
  );
  const of = (runId: string): TokenUsageUpdatedPayload[] => recorded.filter((usage) => usage.run_id === runId);
  return {
    of,
    /** Each usage frame of the run with what was recorded of it: the server publishes one per report, in the same order. */
    withFrames: <F extends { type: string }>(runId: string, frames: readonly F[]): { frame: F; usage: TokenUsageUpdatedPayload }[] =>
      frames.filter(({ type }) => type === "TOKEN_USAGE_UPDATED").map((frame, index) => ({ frame, usage: of(runId)[index]! })),
    stop: (): void => spy.mockRestore(),
  };
};
