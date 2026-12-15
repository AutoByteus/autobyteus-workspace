import { agentRuntimeName } from './agent-runtime-names.js';
/**
 * The models that can run now, in the reading's order: without a model it reports blocked, without `exclude` (the launch a
 * turn failed on; `null`: nothing is left out), and without a runtime or provider whose models it could not read.
 */
export const switchableModels = (reading, exclude) => reading.agentRuntimes.flatMap((entry) => {
    const pools = 'providers' in entry
        ? entry.providers.map((provider) => ({ providerName: provider.provider, models: provider.models }))
        : [{ providerName: agentRuntimeName(entry.runtime), models: entry.models }];
    return pools.flatMap(({ providerName, models }) => typeof models === 'string' ? [] : models
        .filter((model) => !model.blocked && !(entry.runtime === exclude?.runtimeKind && model.id === exclude.llmModelIdentifier))
        .map((model) => ({ runtimeKind: entry.runtime, providerName, llmModelIdentifier: model.id, name: model.name })));
});
//# sourceMappingURL=switchable-models.js.map