import { continueTurnSwitchToSchema, type ContinueTurnSwitchTo as SwitchWire } from '@autobyteus/agent-presentation-contracts';

/** The picked launch. Null settings ask for this model's defaults. */
export interface ContinueTurnSwitchTo {
  runtimeKind: string;
  llmModelIdentifier: string;
  llmConfig: Record<string, unknown> | null;
}

export const switchToWire = (choice: ContinueTurnSwitchTo | null): SwitchWire | null =>
  choice ? continueTurnSwitchToSchema.parse({
    runtime_kind: choice.runtimeKind, llm_model_identifier: choice.llmModelIdentifier, llm_config: choice.llmConfig,
  }) : null;
