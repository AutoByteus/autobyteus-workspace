import type {
  ApplicationLaunchDefinitionValueSource,
  ApplicationResolvedLaunchBaselineLeaf,
  ApplicationResolvedResourceLaunchBaseline,
  ApplicationResolvedTeamLaunchBaselineScope,
  ApplicationExecutionResourceSlotDeclaration,
  ApplicationExecutionResourceSummary,
} from "@autobyteus/application-sdk-contracts";
import type { AgentDefinitionService } from "../../agent-definition/services/agent-definition-service.js";
import type { AgentTeamDefinitionService } from "../../agent-team-definition/services/agent-team-definition-service.js";
import {
  buildScopedMemberResolutionContext,
  resolveScopedAgentMemberRef,
} from "../../agent-team-definition/utils/scoped-team-member-resolution.js";
import type { DefaultLaunchConfig } from "../../launch-preferences/default-launch-config.js";
import { createAgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";

type LaunchLayer = {
  config: DefaultLaunchConfig | null;
  source: ApplicationLaunchDefinitionValueSource;
};

const definitionValueSource = (
  definitionKind: "AGENT" | "AGENT_TEAM",
  definitionId: string,
): ApplicationLaunchDefinitionValueSource => definitionKind === "AGENT"
  ? { kind: "PACKAGE_AGENT_DEFAULT", agentDefinitionId: definitionId }
  : { kind: "PACKAGE_TEAM_DEFAULT", teamDefinitionId: definitionId };

export class ApplicationLaunchResourceBaselineError extends Error {
  constructor(
    readonly code: "PACKAGE_TEAM_TOPOLOGY_INVALID",
    message: string,
  ) {
    super(message);
    this.name = "ApplicationLaunchResourceBaselineError";
  }
}

const cloneConfig = (
  value: Record<string, unknown> | null,
): Record<string, unknown> | null => value ? structuredClone(value) : null;

const resolveStringValue = (
  layers: LaunchLayer[],
  field: "runtimeKind" | "llmModelIdentifier",
): { value: string; source: ApplicationLaunchDefinitionValueSource } | null => {
  for (const layer of layers) {
    const value = layer.config?.[field]?.trim();
    if (value) return { value, source: structuredClone(layer.source) };
  }
  return null;
};

const resolveAtomicLlmConfig = (input: {
  layers: LaunchLayer[];
  runtimeKind: string;
  llmModelIdentifier: string;
}): { value: Record<string, unknown> | null; source: ApplicationLaunchDefinitionValueSource | null } => {
  const layer = input.layers.find((candidate) => candidate.config?.llmConfig != null) ?? null;
  if (!layer?.config?.llmConfig) return { value: null, source: null };
  const configuredRuntime = layer.config.runtimeKind?.trim() || null;
  const configuredModel = layer.config.llmModelIdentifier?.trim() || null;
  if (
    (configuredRuntime && configuredRuntime !== input.runtimeKind)
    || (configuredModel && configuredModel !== input.llmModelIdentifier)
  ) {
    return { value: null, source: null };
  }
  return {
    value: cloneConfig(layer.config.llmConfig),
    source: structuredClone(layer.source),
  };
};

const buildBaselineLeaf = (input: {
  memberAddress: string | null;
  displayName: string;
  agentDefinitionId: string;
  layers: LaunchLayer[];
}): ApplicationResolvedLaunchBaselineLeaf => {
  const runtime = resolveStringValue(input.layers, "runtimeKind");
  const model = resolveStringValue(input.layers, "llmModelIdentifier");
  const llmConfig = runtime && model
    ? resolveAtomicLlmConfig({
        layers: input.layers,
        runtimeKind: runtime.value,
        llmModelIdentifier: model.value,
      })
    : { value: null, source: null };
  return {
    memberAddress: input.memberAddress,
    displayName: input.displayName,
    agentDefinitionId: input.agentDefinitionId,
    runtimeKind: runtime?.value ?? null,
    llmModelIdentifier: model?.value ?? null,
    llmConfig: llmConfig.value,
    provenance: {
      runtimeKind: runtime?.source ?? null,
      llmModelIdentifier: model?.source ?? null,
      llmConfig: llmConfig.source,
    },
  };
};

const buildBaselineTeamScope = (input: {
  teamAddress: string;
  displayName: string;
  teamDefinitionId: string;
  layers: LaunchLayer[];
}): ApplicationResolvedTeamLaunchBaselineScope => {
  const runtime = resolveStringValue(input.layers, "runtimeKind");
  const model = resolveStringValue(input.layers, "llmModelIdentifier");
  const llmConfig = runtime && model
    ? resolveAtomicLlmConfig({
        layers: input.layers,
        runtimeKind: runtime.value,
        llmModelIdentifier: model.value,
      })
    : { value: null, source: null };
  return {
    teamAddress: input.teamAddress,
    displayName: input.displayName,
    teamDefinitionId: input.teamDefinitionId,
    runtimeKind: runtime?.value ?? null,
    llmModelIdentifier: model?.value ?? null,
    llmConfig: llmConfig.value,
    provenance: {
      runtimeKind: runtime?.source ?? null,
      llmModelIdentifier: model?.source ?? null,
      llmConfig: llmConfig.source,
    },
  };
};

type TeamBaselineTopology = {
  teamScopes: ApplicationResolvedTeamLaunchBaselineScope[];
  leaves: ApplicationResolvedLaunchBaselineLeaf[];
};

/**
 * Builds the application's own values for one entry from its agent or team definitions. The caller resolves the
 * entry's resource (`ApplicationExecutionResourceResolver`) and passes it in, so each entry is resolved once.
 */
export class ApplicationLaunchResourceBaselineBuilder {
  constructor(private readonly dependencies: {
    agentDefinitionService: AgentDefinitionService;
    agentTeamDefinitionService: AgentTeamDefinitionService;
  }) {}

  async build(input: {
    slot: ApplicationExecutionResourceSlotDeclaration;
    resource: ApplicationExecutionResourceSummary;
  }): Promise<ApplicationResolvedResourceLaunchBaseline> {
    const { resource } = input;
    if (resource.kind === "AGENT") {
      const leaves = [await this.buildAgentLeaf({
          agentDefinitionId: resource.definitionId,
          memberAddress: null,
          displayName: resource.name,
          parentLayers: [],
        })];
      return {
        slotKey: input.slot.slotKey,
        executionResourceRef: structuredClone(input.slot.defaultExecutionResourceRef),
        resourceDefinitionId: resource.definitionId,
        resourceKind: "AGENT",
        leaves,
      };
    }
    const topology = await this.buildTeamTopology({
      teamDefinitionId: resource.definitionId,
      memberPath: [],
      displayName: resource.name,
      parentLayers: [],
      visited: new Set(),
    });
    if (topology.leaves.length === 0) {
      throw new ApplicationLaunchResourceBaselineError(
        "PACKAGE_TEAM_TOPOLOGY_INVALID",
        `Application slot '${input.slot.slotKey}' team '${resource.name}' has no leaf agents.`,
      );
    }
    return {
      slotKey: input.slot.slotKey,
      executionResourceRef: structuredClone(input.slot.defaultExecutionResourceRef),
      resourceDefinitionId: resource.definitionId,
      resourceKind: "AGENT_TEAM",
      teamScopes: topology.teamScopes.sort((left, right) =>
        left.teamAddress.localeCompare(right.teamAddress)),
      leaves: topology.leaves.sort((left, right) =>
        (left.memberAddress ?? "").localeCompare(right.memberAddress ?? "")),
    };
  }

  private async buildAgentLeaf(input: {
    agentDefinitionId: string;
    memberAddress: string | null;
    displayName: string;
    parentLayers: LaunchLayer[];
  }): Promise<ApplicationResolvedLaunchBaselineLeaf> {
    const definition = await this.dependencies.agentDefinitionService
      .getAgentDefinitionById(input.agentDefinitionId);
    if (!definition) {
      throw new ApplicationLaunchResourceBaselineError(
        "PACKAGE_TEAM_TOPOLOGY_INVALID",
        `Agent definition '${input.agentDefinitionId}' was not found.`,
      );
    }
    return buildBaselineLeaf({
      ...input,
      displayName: input.displayName || definition.name,
      layers: [
        ...input.parentLayers,
        {
          config: definition.defaultLaunchConfig,
          source: definitionValueSource("AGENT", input.agentDefinitionId),
        },
      ],
    });
  }

  private async buildTeamTopology(input: {
    teamDefinitionId: string;
    memberPath: string[];
    displayName: string;
    parentLayers: LaunchLayer[];
    visited: Set<string>;
  }): Promise<TeamBaselineTopology> {
    if (input.visited.has(input.teamDefinitionId)) {
      throw new ApplicationLaunchResourceBaselineError(
        "PACKAGE_TEAM_TOPOLOGY_INVALID",
        `Circular team topology includes '${input.teamDefinitionId}'.`,
      );
    }
    const team = await this.dependencies.agentTeamDefinitionService
      .getDefinitionById(input.teamDefinitionId);
    if (!team) {
      throw new ApplicationLaunchResourceBaselineError(
        "PACKAGE_TEAM_TOPOLOGY_INVALID",
        `Team definition '${input.teamDefinitionId}' was not found.`,
      );
    }
    const teamLayers: LaunchLayer[] = [
      {
        config: team.defaultLaunchConfig,
        source: definitionValueSource("AGENT_TEAM", input.teamDefinitionId),
      },
      ...input.parentLayers,
    ];
    const resolutionContext = buildScopedMemberResolutionContext(team, input.teamDefinitionId);
    const teamScopes: ApplicationResolvedTeamLaunchBaselineScope[] = [buildBaselineTeamScope({
      teamAddress: createAgentTeamAddress(input.memberPath),
      displayName: input.displayName || team.name,
      teamDefinitionId: input.teamDefinitionId,
      layers: teamLayers,
    })];
    const leaves: ApplicationResolvedLaunchBaselineLeaf[] = [];
    for (const member of team.nodes) {
      const memberPath = [...input.memberPath, member.memberName.trim()];
      leaves.push(await this.buildAgentLeaf({
        agentDefinitionId: resolveScopedAgentMemberRef(resolutionContext, member),
        memberAddress: createAgentTeamAddress(memberPath),
        displayName: member.memberName.trim(),
        parentLayers: teamLayers,
      }));
    }
    return { teamScopes, leaves };
  }
}
