import { type ProcessAccount } from "../../../runtime-management/runtime-accounts/runtime-account-types.js";
import { AgentRunEventType, type AgentRunEvent } from "../../domain/agent-run-event.js";

/** Only the transient ERROR carries the folder id, for the late limits check. */
export function stampRuntimeFailures(events: readonly AgentRunEvent[], account: ProcessAccount | null) {
  if (!account) return events;
  return events.map(event => event.eventType !== AgentRunEventType.ERROR ? event : {
    ...event,
    payload: { ...event.payload, account_id: account.accountId,
      ...(account.identityId && { account_identity_id: account.identityId }) },
  });
}
