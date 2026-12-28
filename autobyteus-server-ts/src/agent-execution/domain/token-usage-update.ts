import { agentTokenUsageUpdateSchema, type AgentTokenUsageUpdate } from "@autobyteus/agent-presentation-contracts";
import type { TokenUsageUpdatedPayload } from "./agent-run-token-usage.js";

/** A token usage event as every page gets it (data contract, C-5): the run's summary and the call's speed. */
export const tokenUsageUpdateOf = (payload: object): AgentTokenUsageUpdate => {
  const usage = payload as TokenUsageUpdatedPayload;
  return agentTokenUsageUpdateSchema.parse({
    run_id: usage.run_id,
    reports_model_call: usage.reports_model_call,
    output_throughput: usage.output_throughput
      && { ...usage.output_throughput, model: usage.model_identifier ?? usage.model_value },
    run_summary_after_event: usage.run_summary_after_event,
  });
};
