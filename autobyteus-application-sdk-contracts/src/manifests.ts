import type {
  ApplicationExecutionResourceKind,
  ApplicationExecutionResourceSource,
  ApplicationExecutionResourceRef,
} from "./execution-resources.js";
import type { ApplicationAgentToolDeclaration } from "./application-agent-tools.js";
import type { ApplicationConfigurationFieldDeclaration } from "./application-configuration.js";

export const APPLICATION_MANIFEST_VERSION = "5" as const;

export type ApplicationSupportedAgentLaunchConfigDeclaration = {
  llmModelIdentifier?: boolean | null;
  runtimeKind?: boolean | null;
  llmConfig?: boolean | null;
  workspaceRootPath?: boolean | null;
};

export type ApplicationSupportedTeamMemberOverrideDeclaration = {
  llmModelIdentifier?: boolean | null;
  runtimeKind?: boolean | null;
  llmConfig?: boolean | null;
};

export type ApplicationSupportedTeamLaunchConfigDeclaration = {
  llmModelIdentifier?: boolean | null;
  runtimeKind?: boolean | null;
  llmConfig?: boolean | null;
  workspaceRootPath?: boolean | null;
  memberOverrides?: ApplicationSupportedTeamMemberOverrideDeclaration | null;
};

export type ApplicationSupportedLaunchConfigDeclaration = {
  AGENT?: ApplicationSupportedAgentLaunchConfigDeclaration | null;
  AGENT_TEAM?: ApplicationSupportedTeamLaunchConfigDeclaration | null;
};

export type ApplicationExecutionResourceSlotDeclaration = {
  slotKey: string;
  name: string;
  description?: string | null;
  allowedExecutionResourceKinds: ApplicationExecutionResourceKind[];
  allowedExecutionResourceSources?: ApplicationExecutionResourceSource[] | null;
  required?: boolean | null;
  supportedLaunchConfig?: ApplicationSupportedLaunchConfigDeclaration | null;
  defaultExecutionResourceRef?: ApplicationExecutionResourceRef | null;
};

export type ApplicationManifest = {
  manifestVersion: typeof APPLICATION_MANIFEST_VERSION;
  id: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  ui: {
    entryHtml: string;
    frontendSdkContractVersion: "6";
  };
  backend: {
    bundleManifest: string;
  };
  executionResourceSlots?: ApplicationExecutionResourceSlotDeclaration[] | null;
  agentTools?: readonly ApplicationAgentToolDeclaration[] | null;
  configurationFields?: readonly ApplicationConfigurationFieldDeclaration[] | null;
};
