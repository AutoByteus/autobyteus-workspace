import type {
  ApplicationAgentLaunchOverride,
  ApplicationExecutionResourceKind,
  ApplicationLaunchOverride,
  ApplicationTeamLaunchOverride,
  ApplicationTeamLaunchOverrideDefaults,
  ApplicationTeamMemberLaunchOverride,
} from "@autobyteus/application-sdk-contracts";
import { assertAgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";

type TeamLeafIdentity = {
  memberAddress: string;
  displayName: string;
  agentDefinitionId: string;
};

const AGENT_KEYS = new Set([
  "kind", "llmModelIdentifier", "runtimeKind", "llmConfig", "workspaceRootPath",
]);
const TEAM_KEYS = new Set(["kind", "defaults", "memberProfiles"]);
const TEAM_DEFAULT_KEYS = new Set([
  "llmModelIdentifier", "runtimeKind", "llmConfig", "workspaceRootPath",
]);
const TEAM_MEMBER_KEYS = new Set([
  "memberAddress", "displayName", "agentDefinitionId",
  "llmModelIdentifier", "runtimeKind", "llmConfig",
]);

export class ApplicationLaunchOverrideValidationError extends Error {
  constructor(
    readonly code: "SAVED_OVERRIDE_MALFORMED",
    message: string,
  ) {
    super(message);
    this.name = "ApplicationLaunchOverrideValidationError";
  }
}

const asRecord = (value: unknown, fieldName: string): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ApplicationLaunchOverrideValidationError(
      "SAVED_OVERRIDE_MALFORMED",
      `${fieldName} must be an object.`,
    );
  }
  return structuredClone(value) as Record<string, unknown>;
};

const assertKnownKeys = (
  record: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  fieldName: string,
): void => {
  const unknown = Object.keys(record).find((key) => !allowed.has(key));
  if (unknown) {
    throw new ApplicationLaunchOverrideValidationError(
      "SAVED_OVERRIDE_MALFORMED",
      `${fieldName} contains unsupported key '${unknown}'.`,
    );
  }
};

const requiredString = (value: unknown, fieldName: string): string => {
  const normalized = typeof value === "string" ? value.trim() : "";
  if (!normalized) {
    throw new ApplicationLaunchOverrideValidationError(
      "SAVED_OVERRIDE_MALFORMED",
      `${fieldName} is required.`,
    );
  }
  return normalized;
};

const optionalString = (value: unknown): string | null => {
  const normalized = typeof value === "string" ? value.trim() : "";
  return normalized || null;
};

const requiredMemberAddress = (value: unknown): string => {
  const normalized = requiredString(
    value,
    "launchOverride.memberProfiles[].memberAddress",
  );
  try {
    return assertAgentTeamAddress(normalized);
  } catch {
    throw new ApplicationLaunchOverrideValidationError(
      "SAVED_OVERRIDE_MALFORMED",
      "launchOverride.memberProfiles[].memberAddress must be a canonical rooted team address.",
    );
  }
};

const optionalLlmConfig = (
  record: Record<string, unknown>,
  fieldName: string,
): { present: boolean; value: Record<string, unknown> | null } => {
  if (!Object.prototype.hasOwnProperty.call(record, "llmConfig")) {
    return { present: false, value: null };
  }
  if (record.llmConfig === null) {
    return { present: true, value: null };
  }
  return { present: true, value: asRecord(record.llmConfig, `${fieldName}.llmConfig`) };
};

type LaunchOverrideFields = {
  llmModelIdentifier?: string | null;
  runtimeKind?: string | null;
  llmConfig?: Record<string, unknown> | null;
  workspaceRootPath?: string | null;
};

const normalizeFields = (input: {
  record: Record<string, unknown>;
  fieldName: string;
  includeWorkspace: boolean;
}): LaunchOverrideFields => {
  const llmModelIdentifier = optionalString(input.record.llmModelIdentifier);
  const runtimeKind = optionalString(input.record.runtimeKind);
  const workspaceRootPath = input.includeWorkspace
    ? optionalString(input.record.workspaceRootPath)
    : null;
  const llmConfig = optionalLlmConfig(input.record, input.fieldName);
  return {
    ...(llmModelIdentifier ? { llmModelIdentifier } : {}),
    ...(runtimeKind ? { runtimeKind } : {}),
    ...(llmConfig.present ? { llmConfig: llmConfig.value } : {}),
    ...(workspaceRootPath ? { workspaceRootPath } : {}),
  };
};

const normalizeAgentOverride = (value: unknown): ApplicationAgentLaunchOverride | null => {
  const record = asRecord(value, "launchOverride");
  assertKnownKeys(record, AGENT_KEYS, "launchOverride");
  if (requiredString(record.kind, "launchOverride.kind") !== "AGENT") {
    throw new ApplicationLaunchOverrideValidationError(
      "SAVED_OVERRIDE_MALFORMED",
      "Saved launch override kind does not match the application's AGENT resource.",
    );
  }
  const fields = normalizeFields({ record, fieldName: "launchOverride", includeWorkspace: true });
  return Object.keys(fields).length === 0 ? null : { kind: "AGENT", ...fields };
};

const normalizeTeamDefaults = (value: unknown): ApplicationTeamLaunchOverrideDefaults | null => {
  if (value === undefined || value === null) return null;
  const record = asRecord(value, "launchOverride.defaults");
  assertKnownKeys(record, TEAM_DEFAULT_KEYS, "launchOverride.defaults");
  const fields = normalizeFields({ record, fieldName: "launchOverride.defaults", includeWorkspace: true });
  return Object.keys(fields).length === 0 ? null : fields;
};

const normalizeMemberOverride = (value: unknown): ApplicationTeamMemberLaunchOverride => {
  const record = asRecord(value, "launchOverride.memberProfiles[]");
  assertKnownKeys(record, TEAM_MEMBER_KEYS, "launchOverride.memberProfiles[]");
  return {
    memberAddress: requiredMemberAddress(record.memberAddress),
    displayName: requiredString(record.displayName, "launchOverride.memberProfiles[].displayName"),
    agentDefinitionId: requiredString(
      record.agentDefinitionId,
      "launchOverride.memberProfiles[].agentDefinitionId",
    ),
    ...normalizeFields({ record, fieldName: "launchOverride.memberProfiles[]", includeWorkspace: false }),
  };
};

/**
 * Saved member settings follow the application's team: a member is kept while the team still has a member at the
 * same address with the same agent; any other saved member is dropped. A current member without saved settings
 * follows the team (the overlay falls back to the team for it). Duplicate addresses are still malformed.
 */
const realignSavedMembers = (
  slotKey: string,
  saved: ApplicationTeamMemberLaunchOverride[],
  current: TeamLeafIdentity[],
): ApplicationTeamMemberLaunchOverride[] => {
  const seenAddresses = new Set<string>();
  for (const member of saved) {
    if (seenAddresses.has(member.memberAddress)) {
      throw new ApplicationLaunchOverrideValidationError(
        "SAVED_OVERRIDE_MALFORMED",
        `Application slot '${slotKey}' has duplicate memberAddress '${member.memberAddress}'.`,
      );
    }
    seenAddresses.add(member.memberAddress);
  }
  return saved.filter((member) => current.some((currentMember) =>
    currentMember.memberAddress === member.memberAddress
    && currentMember.agentDefinitionId === member.agentDefinitionId));
};

const normalizeTeamOverride = (
  slotKey: string,
  value: unknown,
  currentTeamMembers: TeamLeafIdentity[],
): ApplicationTeamLaunchOverride => {
  const record = asRecord(value, "launchOverride");
  assertKnownKeys(record, TEAM_KEYS, "launchOverride");
  if (requiredString(record.kind, "launchOverride.kind") !== "AGENT_TEAM") {
    throw new ApplicationLaunchOverrideValidationError(
      "SAVED_OVERRIDE_MALFORMED",
      "Saved launch override kind does not match the application's AGENT_TEAM resource.",
    );
  }
  if (!Array.isArray(record.memberProfiles)) {
    throw new ApplicationLaunchOverrideValidationError(
      "SAVED_OVERRIDE_MALFORMED",
      "launchOverride.memberProfiles must be an array.",
    );
  }
  const memberProfiles = realignSavedMembers(
    slotKey,
    record.memberProfiles.map(normalizeMemberOverride),
    currentTeamMembers,
  );
  return {
    kind: "AGENT_TEAM",
    defaults: normalizeTeamDefaults(record.defaults),
    memberProfiles: memberProfiles.sort((left, right) =>
      left.memberAddress.localeCompare(right.memberAddress)),
  };
};

export const normalizeApplicationLaunchOverride = (input: {
  slotKey: string;
  resourceKind: ApplicationExecutionResourceKind;
  launchOverride: unknown;
  currentTeamMembers?: TeamLeafIdentity[];
}): ApplicationLaunchOverride | null => {
  if (input.launchOverride === null || input.launchOverride === undefined) return null;
  return input.resourceKind === "AGENT"
    ? normalizeAgentOverride(input.launchOverride)
    : normalizeTeamOverride(input.slotKey, input.launchOverride, input.currentTeamMembers ?? []);
};
