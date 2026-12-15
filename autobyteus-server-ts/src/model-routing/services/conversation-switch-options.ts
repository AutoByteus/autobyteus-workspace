import { agentRuntimeName, switchableModels } from "@autobyteus/agent-presentation-contracts";
import type { ApplicationAgentModelChoice, ApplicationAgentModelRef, ApplicationAgentSwitchOptions } from "@autobyteus/application-sdk-contracts";
import type {
  AvailableAgentRuntimesReport, AvailableModel, ExternalAgentRuntimeEntry,
} from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import type { PersonSwitchRecorder } from "./person-switch-recorder.js";
import { SwitchingNotComposed } from "./switch-proposals-binding.js";
import type { RunRootRef } from "./switch-proposals.js";

type FailedConversationTurn = Readonly<{
  root: RunRootRef;
  agentRunId: string;
  turnId: string;
  agentDefinitionId: string;
  failed: ApplicationAgentModelRef;
}>;

/** What switching reads from the node; each composition root says where from. */
export type ConversationSwitchSources = Readonly<{
  runtimes: Readonly<{
    /** The whole report, with each model's settings. */
    readWithSettings(): Promise<AvailableAgentRuntimesReport>;
    /** One agent runtime's entry; `null` when it is unknown, not installed or signed out. */
    readRuntime(runtimeKind: string): Promise<ExternalAgentRuntimeEntry | null>;
  }>;
  /** The product's pick of where a failed turn's agent could continue; `null` when nothing fits. */
  proposals: Readonly<{ proposalFor(turn: FailedConversationTurn): Promise<ApplicationAgentModelChoice | null> }>;
  switchRecorder: Pick<PersonSwitchRecorder, "record">;
}>;

const modelsOfEntry = (entry: AvailableAgentRuntimesReport["agentRuntimes"][number]): readonly AvailableModel[] =>
  ("providers" in entry ? entry.providers.map((provider) => provider.models) : [entry.models])
    .flatMap((models) => typeof models === "string" ? [] : models);

const keyOf = (runtimeKind: string, llmModelIdentifier: string): string => `${runtimeKind}\n${llmModelIdentifier}`;

/**
 * What a conversation's model picker offers, and when a failed model's limit resets (autobyteus-844 DS-002): the node's
 * reading, by the product's one rule of what can run (`switchableModels`), with the product's suggestion for a failed turn.
 * Read when asked; it holds nothing.
 */
export class ConversationSwitchOptions {
  constructor(private readonly sources: ConversationSwitchSources) {}

  /**
   * `failed`: the failed turn's launch, left out of the list, and what the suggestion is for; `null`: nothing failed, so the
   * current model is listed and nothing is suggested. A suggestion that is not in the list is not given.
   */
  async read(input: FailedConversationTurn | Readonly<{ failed: null }>): Promise<ApplicationAgentSwitchOptions> {
    const [report, suggestion] = await Promise.all([
      this.sources.runtimes.readWithSettings(),
      input.failed ? this.suggestionFor(input) : null,
    ]);
    const settings = new Map(report.agentRuntimes.flatMap((entry) =>
      modelsOfEntry(entry).map((model) => [keyOf(entry.runtime, model.id), model.settings] as const)));
    const models = switchableModels(report, input.failed).map((model) => {
      const own = settings.get(keyOf(model.runtimeKind, model.llmModelIdentifier));
      return {
        runtimeKind: model.runtimeKind,
        llmModelIdentifier: model.llmModelIdentifier,
        runtimeName: agentRuntimeName(model.runtimeKind),
        providerName: model.providerName,
        modelName: model.name,
        settings: own?.length ? own.map((setting) => ({ ...setting })) : null,
      };
    });
    const listed = suggestion && models.some((model) =>
      keyOf(model.runtimeKind, model.llmModelIdentifier) === keyOf(suggestion.runtimeKind, suggestion.llmModelIdentifier));
    return {
      models,
      suggested: listed ? suggestion : null,
    };
  }

  /** ISO time the model's used-up limit resets, or `null` when the node does not know it; never rejects. */
  async resetsAtOf(runtimeKind: string, llmModelIdentifier: string): Promise<string | null> {
    try {
      const entry = await this.sources.runtimes.readRuntime(runtimeKind);
      return (entry && modelsOfEntry(entry).find((model) => model.id === llmModelIdentifier)?.blocked?.until) ?? null;
    } catch (error) {
      console.warn(`[conversation-switch] the reset time of ${llmModelIdentifier} could not be read: ${String(error)}`);
      return null;
    }
  }

  /** The list is still worth showing without a suggestion. */
  private async suggestionFor(turn: FailedConversationTurn): Promise<ApplicationAgentModelChoice | null> {
    try {
      return await this.sources.proposals.proposalFor(turn);
    } catch (error) {
      if (error instanceof SwitchingNotComposed) throw error;
      console.warn(`[conversation-switch] no model could be suggested: ${String(error)}`);
      return null;
    }
  }
}
