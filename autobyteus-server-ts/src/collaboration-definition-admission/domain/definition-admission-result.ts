import type { AgentTeamDefinition } from "../../agent-team-definition/domain/agent-team-definition.js";
import type { AgentOrgDefinition } from "../../agent-org-definition/domain/agent-org-definition.js";

export type RootSubjectKind = "agent_team" | "agent_org";
export type DefinitionAdmissionDiagnosticCode =
  | "DEFINITION_FAMILY_MISMATCH"
  | "DEFINITION_CONTRACT_INVALID"
  | "DEFINITION_IDENTITY_DUPLICATED"
  | "DEFINITION_SOURCE_UNAVAILABLE"
  | "DEFINITION_REFERENCE_UNRESOLVED"
  | "DEFINITION_DEPENDENCY_UNAVAILABLE";

export type AvailableDefinitionAdmissionResult = Readonly<{
  status: "available";
  subjectKind: RootSubjectKind;
  definitionId: string;
  definition: AgentTeamDefinition | AgentOrgDefinition;
}>;

export type UnavailableDefinitionAdmissionResult = Readonly<{
  status: "unavailable";
  subjectKind: RootSubjectKind;
  packageRoot: string;
  definitionPath: string;
  definitionId: string;
  code: DefinitionAdmissionDiagnosticCode;
  reason: string;
  dependencyChain: readonly string[];
}>;

export type DefinitionAdmissionResult =
  | AvailableDefinitionAdmissionResult
  | UnavailableDefinitionAdmissionResult;
