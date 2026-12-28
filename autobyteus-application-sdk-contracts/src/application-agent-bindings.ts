import type { ApplicationExecutionResourceRef } from "./execution-resources.js";
import type { ApplicationAgentMemberAddress } from "./application-agent-member-address.js";

export type ApplicationAgentBindingStatus =
  | "ATTACHED"
  | "TERMINATING"
  | "TERMINATED"
  | "FAILED"
  | "ORPHANED";

type ApplicationAgentBindingFields = {
  bindingId: string;
  applicationId: string;
  launchRequestId: string;
  status: ApplicationAgentBindingStatus;
  executionResourceRef: ApplicationExecutionResourceRef;
  createdAt: string;
  updatedAt: string;
  terminatedAt: string | null;
  lastErrorMessage: string | null;
};

export type ApplicationAgentBinding = ApplicationAgentBindingFields & {
  runtime: {
    subject: "AGENT_RUN";
    agentRunId: string;
    definitionId: string;
    members: [];
  };
};

export type ApplicationAgentTeamBindingMember = Readonly<{
  memberAddress: ApplicationAgentMemberAddress;
  displayName: string;
  agentRunId: string;
}>;

export type ApplicationAgentTeamBinding = ApplicationAgentBindingFields & {
  runtime: {
    subject: "TEAM_RUN";
    teamRunId: string;
    definitionId: string;
    /** The Team's current members: whom the application can write to. */
    members: ApplicationAgentTeamBindingMember[];
    /**
     * Members the Team definition removed, each with the address it had; their runs stay the binding's. Absent: none,
     * or an older AutoByteus. Not a target.
     */
    formerMembers?: ApplicationAgentTeamBindingMember[];
  };
};

/**
 * The member whose run this is, current or former: the one that published a file or created a computer. `null` for a
 * single Agent's binding and for a run that is no member's.
 */
export const applicationMemberOfRun = (
  binding: ApplicationAgentBinding | ApplicationAgentTeamBinding,
  agentRunId: string,
): ApplicationAgentTeamBindingMember | null => {
  if (binding.runtime.subject !== "TEAM_RUN") return null;
  return binding.runtime.members.find((member) => member.agentRunId === agentRunId)
    ?? binding.runtime.formerMembers?.find((member) => member.agentRunId === agentRunId)
    ?? null;
};

export type ApplicationAgentBindingListFilter = {
  status?: ApplicationAgentBindingStatus | null;
};

export type ApplicationAgentTargetAddress = Readonly<{
  bindingId: string;
  memberAddress: ApplicationAgentMemberAddress | null;
}>;

export type ApplicationRuntimeInputContextFile = {
  uri: string;
  fileType?: string | null;
  fileName?: string | null;
  metadata?: Record<string, unknown> | null;
};

export type ApplicationAgentInput = {
  text: string;
  contextFiles?: ApplicationRuntimeInputContextFile[] | null;
  metadata?: Record<string, unknown> | null;
};

export type ApplicationExecutionProducer = Readonly<{
  agentRunId: string;
  displayName: string | null;
}>;

export type ApplicationExecutionContext = Readonly<{
  applicationId: string;
  bindingId: string;
  producer: ApplicationExecutionProducer;
}>;

export const APPLICATION_AGENT_TARGET_ERROR_CODES = [
  "APPLICATION_NOT_AVAILABLE",
  "TARGET_NOT_AVAILABLE",
  "INVALID_TARGET",
  "RUN_NOT_RESTORED",
] as const;

/**
 * `APPLICATION_NOT_AVAILABLE`: the application is not active. `TARGET_NOT_AVAILABLE`: not one of this application's
 * conversations, one whose run is gone (ORPHANED), or one that ended again while it was being reopened.
 * `INVALID_TARGET`: a malformed address or a member the conversation does not have. `RUN_NOT_RESTORED`: the
 * conversation's run could not be restored; the message is the node's reason (for example a runtime that is not signed in).
 */
export type ApplicationAgentTargetErrorCode = (typeof APPLICATION_AGENT_TARGET_ERROR_CODES)[number];

export const isApplicationAgentTargetErrorCode = (value: unknown): value is ApplicationAgentTargetErrorCode =>
  typeof value === "string" && (APPLICATION_AGENT_TARGET_ERROR_CODES as readonly string[]).includes(value);

/**
 * The refusal of `agentExecution.reopen` / `switchModel` / `continueTurn` (backend) and of a page's conversation read,
 * reopen, interrupt, switch and Continue. `instanceof` recognises it by its name and code, not by class identity: an application's self-contained
 * bundle carries its own copy of this class, and the worker's host bridge throws the host's copy.
 */
export class ApplicationAgentTargetError extends Error {
  readonly code: ApplicationAgentTargetErrorCode;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error
      && value.name === "ApplicationAgentTargetError"
      && isApplicationAgentTargetErrorCode((value as { code?: unknown }).code);
  }

  constructor(code: ApplicationAgentTargetErrorCode, message: string) {
    super(message);
    this.name = "ApplicationAgentTargetError";
    this.code = code;
  }
}
