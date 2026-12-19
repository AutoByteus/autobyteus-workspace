import type { AgentRunEvent } from "../../../domain/agent-run-event.js";
import { createTokenUsageUpdatedPayload, type TokenUsageUpdatedPayload } from "../../../domain/agent-run-token-usage.js";
import { RuntimeKind } from "../../../../runtime-management/runtime-kind-enum.js";

const identifier = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

/** These two runtimes only measure the new prompt on a later call. */
export const compactionCompletedObservationOf = (
  { runId, payload }: AgentRunEvent,
  runtimeKind: RuntimeKind,
): TokenUsageUpdatedPayload | null => {
  let operation: string | null;
  if (runtimeKind === RuntimeKind.AUTOBYTEUS && payload.phase === "completed") {
    operation = identifier(payload.compaction_operation_id);
  } else if (runtimeKind === RuntimeKind.CLAUDE_AGENT_SDK && payload.status === "compacted") {
    operation = identifier(payload.provider_event_id) ?? identifier(payload.boundary_key);
  } else {
    return null;
  }
  if (!operation) return null;
  const key = runId + ":compaction_completed:" + operation;
  return createTokenUsageUpdatedPayload({
    runId,
    payload: {
      usage_event_id: key,
      idempotency_key: key,
      turn_id: payload.turn_id,
      runtime_kind: runtimeKind,
      ingestion_kind: "compaction_completed",
      reports_model_call: false,
    },
  });
};
