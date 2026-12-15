import { agentRuntimeName } from './agent-runtime-names.js';

/*
 * Which of the node's models a conversation can be switched to (autobyteus-83 REQ-009, autobyteus-844): one rule for the
 * main product's picker (the web) and an application's (the server).
 */

/** A model of a runtimes reading, as far as switching reads it. */
export type ReadingModel = Readonly<{ id: string; name: string; blocked?: unknown }>;

/**
 * The part of a node's runtimes reading the rule reads: each agent runtime with its models, or (AutoByteus) with its
 * providers' models. A text in place of a list says why they could not be read.
 */
export type RuntimeModelsReading = Readonly<{
  agentRuntimes: readonly (
    | Readonly<{ runtime: string; models: readonly ReadingModel[] | string }>
    | Readonly<{ runtime: string; providers: readonly Readonly<{ provider: string; models: readonly ReadingModel[] | string }>[] }>
  )[];
}>;

export type SwitchableModel = Readonly<{
  runtimeKind: string;
  /** The provider's name for an AutoByteus model, the runtime's name otherwise. */
  providerName: string;
  llmModelIdentifier: string;
  name: string;
}>;

/**
 * The models that can run now, in the reading's order: without a model it reports blocked, without `exclude` (the launch a
 * turn failed on; `null`: nothing is left out), and without a runtime or provider whose models it could not read.
 */
export const switchableModels = (
  reading: RuntimeModelsReading,
  exclude: Readonly<{ runtimeKind: string; llmModelIdentifier: string }> | null,
): SwitchableModel[] => reading.agentRuntimes.flatMap((entry) => {
  const pools = 'providers' in entry
    ? entry.providers.map((provider) => ({ providerName: provider.provider, models: provider.models }))
    : [{ providerName: agentRuntimeName(entry.runtime), models: entry.models }];
  return pools.flatMap(({ providerName, models }) => typeof models === 'string' ? [] : models
    .filter((model) => !model.blocked && !(entry.runtime === exclude?.runtimeKind && model.id === exclude.llmModelIdentifier))
    .map((model) => ({ runtimeKind: entry.runtime, providerName, llmModelIdentifier: model.id, name: model.name })));
});
