import type {
  ApplicationExecutionEvent,
  ApplicationAgentBinding,
  ApplicationAgentBindingStatus,
  ApplicationAgentTeamBinding,
  ApplicationAgentTeamBindingMember,
  ApplicationExecutionResourceRef,
  ApplicationComputerReadyPayload,
  ApplicationComputerRemovedPayload,
} from "@autobyteus/application-sdk-contracts";
import { parseApplicationAgentMemberAddress } from "@autobyteus/application-sdk-contracts";
import { getAgentTeamAddressBasename } from "../../agent-collaboration/domain/agent-team-address.js";

export type { ApplicationExecutionContext } from "@autobyteus/application-sdk-contracts";

/** A run event's payload, or a computer event's (`COMPUTER_READY` / `COMPUTER_REMOVED`, autobyteus-752). */
export type ApplicationExecutionEventPayload =
  | { reason?: string | null; errorMessage?: string | null }
  | ApplicationComputerReadyPayload
  | ApplicationComputerRemovedPayload;

export type ApplicationExecutionEventJournalEvent = ApplicationExecutionEvent<ApplicationExecutionEventPayload>;

export type ApplicationExecutionEventJournalRecord = {
  event: ApplicationExecutionEventJournalEvent;
  ackedAt: string | null;
  lastDispatchAttemptNumber: number;
  lastDispatchedAt: string | null;
  lastErrorKind: string | null;
  lastErrorMessage: string | null;
  nextAttemptAfter: string | null;
};

export type ApplicationRunLookupRecord = {
  runId: string;
  applicationId: string;
  bindingId: string;
};

export type BoundRunRuntimeDescriptor =
  | { runtimeSubject: "AGENT_RUN"; agentRunId: string }
  | { runtimeSubject: "TEAM_RUN"; teamRunId: string };

export type ApplicationAgentBindingRecord = {
  bindingId: string;
  applicationId: string;
  launchRequestId: string;
  status: ApplicationAgentBindingStatus;
  executionResourceRef: ApplicationExecutionResourceRef;
  runtime: {
    subject: "AGENT_RUN";
    agentRunId: string;
    definitionId: string;
    members: [];
  } | {
    subject: "TEAM_RUN";
    teamRunId: string;
    definitionId: string;
    /** The run's current members; the run observer stores them as the team follows its definition. */
    members: ApplicationAgentTeamBindingMember[];
    /** Members the definition removed, with the address each had: still this binding's runs. Absent: none. */
    formerMembers?: ApplicationAgentTeamBindingMember[];
  };
  createdAt: string;
  updatedAt: string;
  terminatedAt: string | null;
  lastErrorMessage: string | null;
};

/** Every run that is the binding's: its own, its members', and those of members the definition removed. */
export const bindingRunIds = (record: ApplicationAgentBindingRecord): string[] => record.runtime.subject === "AGENT_RUN"
  ? [record.runtime.agentRunId]
  : [...new Set([
      record.runtime.teamRunId,
      ...record.runtime.members.map((member) => member.agentRunId),
      ...(record.runtime.formerMembers ?? []).map((member) => member.agentRunId),
    ])];

/** The stored entry of one member of a Team binding, current or former; its name is the last part of its address. */
export const bindingMember = (input: Readonly<{ memberAddress: string; agentRunId: string }>): ApplicationAgentTeamBindingMember => {
  const memberAddress = parseApplicationAgentMemberAddress(input.memberAddress);
  if (!memberAddress) throw new Error(`Application Team memberAddress '${input.memberAddress}' is invalid.`);
  return { memberAddress, displayName: getAgentTeamAddressBasename(memberAddress) ?? memberAddress, agentRunId: input.agentRunId };
};

const publicMember = (member: ApplicationAgentTeamBindingMember): ApplicationAgentTeamBindingMember => ({
  memberAddress: member.memberAddress,
  displayName: member.displayName,
  agentRunId: member.agentRunId,
});

export const toPublicApplicationAgentBinding = (
  record: ApplicationAgentBindingRecord,
): ApplicationAgentBinding | ApplicationAgentTeamBinding => {
  const common = {
    bindingId: record.bindingId,
    applicationId: record.applicationId,
    launchRequestId: record.launchRequestId,
    status: record.status,
    executionResourceRef: structuredClone(record.executionResourceRef),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    terminatedAt: record.terminatedAt,
    lastErrorMessage: record.lastErrorMessage,
  };
  return record.runtime.subject === "AGENT_RUN"
    ? { ...common, runtime: { subject: "AGENT_RUN", agentRunId: record.runtime.agentRunId, definitionId: record.runtime.definitionId, members: [] } }
    : {
        ...common,
        runtime: {
          subject: "TEAM_RUN",
          teamRunId: record.runtime.teamRunId,
          definitionId: record.runtime.definitionId,
          members: record.runtime.members.map(publicMember),
          ...(record.runtime.formerMembers?.length
            ? { formerMembers: record.runtime.formerMembers.map(publicMember) }
            : {}),
        },
      };
};
export type PersistedBindingRecord = ApplicationAgentBindingRecord;
