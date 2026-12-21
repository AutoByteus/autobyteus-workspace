import { getRuntimeAccounts } from "../../../runtime-management/runtime-accounts/runtime-accounts.js";
import type { RuntimeKind } from "../../../runtime-management/runtime-kind-enum.js";
import { AgentRunEventType, type AgentRunEvent } from "../../domain/agent-run-event.js";
import { RUNTIME_NOT_SIGNED_IN, runtimeNotSignedInText } from "../../domain/runtime-not-signed-in-error.js";

/** Freeze the failed process's label on its error, before any move, rename or replay. */
export function labelRuntimeFailures(events: readonly AgentRunEvent[], kind: RuntimeKind, id: string | null) {
  if (!id || !events.some(e => e.eventType === AgentRunEventType.ERROR)) return events;
  const label = getRuntimeAccounts().labelOf(kind, id);
  return events.map(event => {
    if (event.eventType !== AgentRunEventType.ERROR) return event;
    const payload = { ...event.payload, account_id: id, ...(label ? { account_label: label } : {}) };
    if (label && event.payload.code === RUNTIME_NOT_SIGNED_IN)
      return { ...event, payload: { ...payload, message: runtimeNotSignedInText(kind, label) } };
    return { ...event, payload };
  });
}
