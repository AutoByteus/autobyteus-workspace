/** The model a user picked for "Switch and continue" (autobyteus-83): the runtime and the model, as the picker names them. */
export interface ContinueTurnSwitchTo {
  runtimeKind: string;
  llmModelIdentifier: string;
}

/** The wire form of a Continue's picked model (`switch_to`), or null for a plain Continue. */
export const switchToWire = (switchTo: ContinueTurnSwitchTo | null): { runtime_kind: string; llm_model_identifier: string } | null =>
  switchTo ? { runtime_kind: switchTo.runtimeKind, llm_model_identifier: switchTo.llmModelIdentifier } : null;
