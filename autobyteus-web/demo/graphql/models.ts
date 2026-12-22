/**
 * The demo's runtimes and models (autobyteus-279), as the node's model answers give them: each run's options per scope
 * (`run-model-selection-service.ts`: the current model, and the runtime's other models as replacements), the runtime
 * catalogs (one ready, static catalog per runtime), and every runtime the demo offers enabled.
 */
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts';
import { SwitchProposalStatus, type GetProviderModelCatalogSnapshotsQuery } from '~/generated/graphql';
import { DEMO_MODELS, DEMO_PROVIDER, DEMO_RUNTIME_KINDS, demoModel, demoModelsOf, type DemoModel } from '../world/content/models';
import { runLaunchOf, type DemoLaunch, type DemoRun, type DemoWorld } from '../world/DemoWorld';
import { addressOf } from '../world/projections';
import { DEMO_USAGE_LIMIT } from '../world/content/runs';
import type { DemoGraphqlHandlers } from './operations';

type Snapshot = GetProviderModelCatalogSnapshotsQuery['providerModelCatalogSnapshots'][number];

const providerTypeOf = (runtimeKind: string): string => (runtimeKind === 'claude_agent_sdk' ? 'ANTHROPIC' : 'OPENAI');

const choice = (model: DemoModel) => ({
  __typename: 'RunModelOptionObject' as const, llmModelIdentifier: model.identifier, providerName: DEMO_PROVIDER.name,
  displayName: model.name, canonicalName: model.identifier, description: model.description, configSchema: model.configSchema,
  recommended: model.recommended,
});

/** One scope's options: its current model and the runtime's other sample models. */
const optionsOf = (launch: DemoLaunch) => {
  const current = demoModel(launch.runtimeKind, launch.llmModelIdentifier);
  return {
    currentModelIdentifier: launch.llmModelIdentifier, modelListReadable: true, unavailableReason: null,
    currentModel: current ? choice(current) : null,
    replacements: demoModelsOf(launch.runtimeKind).filter((model) => model.identifier !== launch.llmModelIdentifier).map(choice),
  };
};

const runOf = (world: DemoWorld, runId: string, kind: DemoRun['kind']): DemoRun => {
  const run = world.run(runId);
  if (!run || run.kind !== kind) throw new Error(`Run '${runId}' was not found.`);
  return run;
};

const detail = (model: DemoModel) => ({
  __typename: 'ModelDetail' as const, modelIdentifier: model.identifier, name: model.name, description: model.description, value: model.identifier,
  canonicalName: model.identifier, providerId: DEMO_PROVIDER.id, providerName: DEMO_PROVIDER.name, providerType: providerTypeOf(model.runtimeKind),
  runtime: model.runtimeKind, hostUrl: null, configSchema: model.configSchema, maxContextTokens: 128_000, activeContextTokens: 128_000,
  maxInputTokens: 128_000, maxOutputTokens: 16_000, metadataProvenance: null,
  selectionPresentation: { __typename: 'ModelSelectionPresentation' as const, recommended: model.recommended },
});

/** A runtime's catalog: the demo's one provider, static and read, with its sample models. */
const snapshotOf = (runtimeKind: string): Snapshot => {
  const models = demoModelsOf(runtimeKind);
  return {
    __typename: 'ProviderModelCatalogSnapshotObject', runtimeKind,
    ownerProvider: { __typename: 'CatalogProviderObject', id: DEMO_PROVIDER.id, name: DEMO_PROVIDER.name, providerType: providerTypeOf(runtimeKind), isCustom: false, baseUrl: null, catalogMode: 'STATIC' },
    sources: [{ __typename: 'ModelSourceStatusObject', state: 'READY', modelCount: models.length, successfulUnitCount: 1, failedUnitCount: 0, safeMessage: null }],
    llmModels: models.map(detail), audioModels: [], imageModels: [], videoModels: [],
  };
};

const isDemoRuntime = (runtimeKind: string): boolean => (DEMO_RUNTIME_KINDS as readonly string[]).includes(runtimeKind);

/**
 * The node's reading of what each runtime can run now (autobyteus-83: the failed-turn card's reset time, its picker's
 * options): every sample model can run, except the one a usage limit holds, with when the limit resets.
 */
const runtimesReport = (world: DemoWorld) => {
  const modelsOf = (runtimeKind: string) => demoModelsOf(runtimeKind).map((model) => {
    const blocked = world.usageLimitBlockOf(runtimeKind, model.identifier);
    return { id: model.identifier, name: model.name, ...(blocked ? { blocked } : {}) };
  });
  return {
    checkedAt: new Date().toISOString(),
    agentRuntimes: DEMO_RUNTIME_KINDS.map((runtime) => runtime === 'autobyteus'
      ? { runtime, name: 'AutoByteus', providers: [{ provider: DEMO_PROVIDER.name, models: modelsOf(runtime) }] }
      : { runtime, name: agentRuntimeName(runtime), limits: 'not reported', models: modelsOf(runtime) }),
  };
};

/**
 * Where the failed turn's agent could continue (the picker's preselection, autobyteus-771): a sample model of another runtime
 * that can run now, else another model of the same runtime; never the failed model or one a usage limit holds. The demo's
 * failed turns all failed on the sample usage limit, and its node has no Model Router: the history pick, ready at once.
 */
const suggestionFor = (world: DemoWorld, failedRuntimeKind: string, failedModel: string) => {
  const usable = DEMO_MODELS.filter((model) => !(model.runtimeKind === failedRuntimeKind && model.identifier === failedModel)
    && !world.usageLimitBlockOf(model.runtimeKind, model.identifier));
  const chosen = usable.find((model) => model.runtimeKind !== failedRuntimeKind) ?? usable[0];
  return chosen ? { __typename: 'ProposedLaunch' as const, runtimeKind: chosen.runtimeKind, llmModelIdentifier: chosen.identifier, llmConfig: {} } : null;
};

export const modelHandlers = {
  AgentRuntimeAccountIdentities: () => ({ __typename: 'Query', agentRuntimeAccountIdentities: [] }),
  AvailableAgentRuntimes: (_variables, world) => ({ __typename: 'Query', availableAgentRuntimes: runtimesReport(world) }),
  SwitchProposal: (_variables, world) => {
    const proposal = suggestionFor(world, DEMO_USAGE_LIMIT.runtimeKind, DEMO_USAGE_LIMIT.llmModelIdentifier);
    return {
      __typename: 'Query',
      switchProposal: { __typename: 'SwitchProposal', status: SwitchProposalStatus.Ready, askMsLeft: null, revision: 0, proposal,
        proposedBy: proposal ? 'agent_history' : null, reason: null, routerFailure: null },
    };
  },
  AgentRunModelOptions: ({ agentRunId }, world) => ({
    __typename: 'Query', agentRunModelOptions: { __typename: 'RunModelOptionsObject', ...optionsOf(runOf(world, agentRunId, 'agent').coordinator.launch) },
  }),
  TeamRunModelOptions: ({ teamRunId }, world) => {
    const run = runOf(world, teamRunId, 'team');
    return {
      __typename: 'Query',
      teamRunModelOptions: [
        { __typename: 'TeamScopeModelOptionsObject', scopeKind: 'CONFIGURED_TEAM', scopeAddress: '/', ...optionsOf(runLaunchOf(run)) },
        ...run.agents.map((agent) => ({ __typename: 'TeamScopeModelOptionsObject' as const, scopeKind: 'CONFIGURED_AGENT', scopeAddress: addressOf(agent), ...optionsOf(agent.launch) })),
      ],
    };
  },
  AgentOrgRunModelOptions: ({ orgRunId }, world) => {
    const run = runOf(world, orgRunId, 'org');
    return {
      __typename: 'Query',
      agentOrgRunModelOptions: [
        { __typename: 'AgentOrgRunModelOptionObject', scopeKind: 'CONFIGURED_ORG', scopeAddress: '/', ...optionsOf(runLaunchOf(run)) },
        ...run.agents.map((agent) => ({ __typename: 'AgentOrgRunModelOptionObject' as const, scopeKind: 'CONFIGURED_AGENT', scopeAddress: addressOf(agent), ...optionsOf(agent.launch) })),
      ],
    };
  },

  GetProviderModelCatalogSnapshots: ({ runtimeKind }) => ({
    __typename: 'Query',
    providerModelCatalogSnapshots: (runtimeKind ? [runtimeKind] : [...DEMO_RUNTIME_KINDS]).filter(isDemoRuntime).map(snapshotOf),
  }),
  EnsureProviderModelCatalog: ({ providerId, runtimeKind }) => {
    const runtime = runtimeKind ?? 'autobyteus';
    if (providerId !== DEMO_PROVIDER.id || !isDemoRuntime(runtime)) throw new Error(`Provider '${providerId}' was not found.`);
    return { __typename: 'Mutation', ensureProviderModelCatalog: snapshotOf(runtime) };
  },
  RuntimeCurrentModelDescriptors: ({ runtimeKind, identifiers }) => {
    if (!isDemoRuntime(runtimeKind)) throw new Error(`Unsupported runtime: ${runtimeKind}`);
    const ids = [...new Set(Array.isArray(identifiers) ? identifiers : [identifiers])];
    return {
      __typename: 'Query',
      runtimeCurrentModelDescriptors: ids.map((identifier) => {
        const model = demoModel(runtimeKind, identifier);
        return {
          __typename: 'RuntimeCurrentModelDescriptorObject' as const, identifier,
          model: model ? { __typename: 'ModelDetail' as const, modelIdentifier: model.identifier, name: model.name, canonicalName: model.identifier,
            providerName: DEMO_PROVIDER.name, providerType: providerTypeOf(model.runtimeKind), description: model.description, configSchema: model.configSchema } : null,
        };
      }),
    };
  },
  GetRuntimeAvailabilityKinds: () => ({ __typename: 'Query', runtimeAvailabilityKinds: [...DEMO_RUNTIME_KINDS] }),
  GetRuntimeAvailability: ({ runtimeKind }) => ({
    __typename: 'Query',
    runtimeAvailability: { __typename: 'RuntimeAvailabilityObject', runtimeKind, enabled: isDemoRuntime(runtimeKind), reason: isDemoRuntime(runtimeKind) ? null : `Runtime '${runtimeKind}' is not part of the demo.` },
  }),
} satisfies Partial<DemoGraphqlHandlers>;
