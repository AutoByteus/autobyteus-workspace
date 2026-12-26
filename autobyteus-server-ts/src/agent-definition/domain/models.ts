import type { DefaultLaunchConfig } from "../../launch-preferences/default-launch-config.js";
import type { PackageAvatar } from "../../agent-package-definitions/domain/definition-avatar-file.js";

export type AgentDefinitionOwnershipScope = "shared" | "team_local" | "agent_org_owned" | "application_owned";

export type AgentDefinitionDefaultLaunchConfig = DefaultLaunchConfig;

/** Which skills an agent definition runs with: its configured names, or every installed, enabled skill. */
export type AgentSkillScope = "CONFIGURED" | "ALL_INSTALLED";

export const DEFAULT_AGENT_SKILL_SCOPE: AgentSkillScope = "CONFIGURED";

export const normalizeAgentSkillScope = (value: unknown): AgentSkillScope =>
  value === "ALL_INSTALLED" ? "ALL_INSTALLED" : DEFAULT_AGENT_SKILL_SCOPE;

export type AgentDefinitionSourceInfo = {
  agentDirPath: string;
  teamDirPath?: string | null;
};

export class AgentDefinition {
  id?: string | null;
  name: string;
  role?: string;
  description: string;
  instructions: string;
  category?: string;
  avatarUrl?: string | null;
  toolNames: string[];
  inputProcessorNames: string[];
  llmResponseProcessorNames: string[];
  toolExecutionResultProcessorNames: string[];
  toolInvocationPreprocessorNames: string[];
  lifecycleProcessorNames: string[];
  skillNames: string[];
  skillScope: AgentSkillScope;
  /** The ticked extensions, in the order ticked: the agent gets their tools and skills. Ids of extensions not there stay. */
  extensionIds: string[];
  ownershipScope: AgentDefinitionOwnershipScope;
  ownerTeamId?: string | null;
  ownerTeamName?: string | null;
  ownerOrgId?: string | null;
  ownerOrgName?: string | null;
  ownerApplicationId?: string | null;
  ownerApplicationName?: string | null;
  ownerPackageId?: string | null;
  ownerLocalApplicationId?: string | null;
  defaultLaunchConfig: AgentDefinitionDefaultLaunchConfig | null;
  /**
   * An internal agent: the system's own helper (`"internal": true` in `agent-config.json`). Hidden from browsing,
   * picking and delegation while "Show internal agents" is off (`InternalAgentVisibility`); opening it by ID works.
   */
  internal: boolean;
  sourceInfo?: AgentDefinitionSourceInfo | null;
  /** The picture file in its folder (autobyteus-669), read with it; never stored. */
  packageAvatar: PackageAvatar | null;

  constructor(options: {
    name: string;
    role?: string;
    description: string;
    instructions: string;
    category?: string;
    avatarUrl?: string | null;
    id?: string | null;
    toolNames?: string[];
    inputProcessorNames?: string[];
    llmResponseProcessorNames?: string[];
    toolExecutionResultProcessorNames?: string[];
    toolInvocationPreprocessorNames?: string[];
    lifecycleProcessorNames?: string[];
    skillNames?: string[];
    skillScope?: AgentSkillScope;
    extensionIds?: string[];
    ownershipScope?: AgentDefinitionOwnershipScope;
    ownerTeamId?: string | null;
    ownerTeamName?: string | null;
    ownerOrgId?: string | null;
    ownerOrgName?: string | null;
    ownerApplicationId?: string | null;
    ownerApplicationName?: string | null;
    ownerPackageId?: string | null;
    ownerLocalApplicationId?: string | null;
    defaultLaunchConfig?: AgentDefinitionDefaultLaunchConfig | null;
    internal?: boolean;
    sourceInfo?: AgentDefinitionSourceInfo | null;
    packageAvatar?: PackageAvatar | null;
  }) {
    this.name = options.name;
    this.role = options.role;
    this.description = options.description;
    this.instructions = options.instructions;
    this.category = options.category;
    this.avatarUrl = options.avatarUrl ?? null;
    this.id = options.id ?? null;
    this.toolNames = options.toolNames ?? [];
    this.inputProcessorNames = options.inputProcessorNames ?? [];
    this.llmResponseProcessorNames = options.llmResponseProcessorNames ?? [];
    this.toolExecutionResultProcessorNames = options.toolExecutionResultProcessorNames ?? [];
    this.toolInvocationPreprocessorNames = options.toolInvocationPreprocessorNames ?? [];
    this.lifecycleProcessorNames = options.lifecycleProcessorNames ?? [];
    this.skillNames = options.skillNames ?? [];
    this.skillScope = options.skillScope ?? DEFAULT_AGENT_SKILL_SCOPE;
    this.extensionIds = options.extensionIds ?? [];
    this.ownershipScope = options.ownershipScope ?? "shared";
    this.ownerTeamId = options.ownerTeamId ?? null;
    this.ownerTeamName = options.ownerTeamName ?? null;
    this.ownerOrgId = options.ownerOrgId ?? null;
    this.ownerOrgName = options.ownerOrgName ?? null;
    this.ownerApplicationId = options.ownerApplicationId ?? null;
    this.ownerApplicationName = options.ownerApplicationName ?? null;
    this.ownerPackageId = options.ownerPackageId ?? null;
    this.ownerLocalApplicationId = options.ownerLocalApplicationId ?? null;
    this.defaultLaunchConfig = options.defaultLaunchConfig ?? null;
    this.internal = options.internal === true;
    this.sourceInfo = options.sourceInfo ?? null;
    this.packageAvatar = options.packageAvatar ?? null;
  }
}

export type AgentDefinitionUpdate = {
  name?: string;
  role?: string;
  description?: string;
  instructions?: string;
  category?: string;
  avatarUrl?: string | null;
  toolNames?: string[];
  inputProcessorNames?: string[];
  llmResponseProcessorNames?: string[];
  toolExecutionResultProcessorNames?: string[];
  toolInvocationPreprocessorNames?: string[];
  lifecycleProcessorNames?: string[];
  skillNames?: string[];
  skillScope?: AgentSkillScope;
  extensionIds?: string[];
  defaultLaunchConfig?: AgentDefinitionDefaultLaunchConfig | null;
};
