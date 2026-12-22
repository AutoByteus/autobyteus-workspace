import type { RunModelSelectionValidator } from "../../src/llm-management/services/run-model-selection-service.js";

type ValidationInput = Readonly<{ selection: Readonly<{ llmModelIdentifier: string; llmConfig: Readonly<Record<string, unknown>> | null }> }>;

/** autobyteus-646: a model-selection validator that accepts every selection as given, continuing by hand-over. */
export const ACCEPTING_MODEL_SELECTION_VALIDATOR = {
  validate: async (input: ValidationInput) => ({ kind: "valid" as const, selection: input.selection, continuation: "hand_over" as const }),
  validateMany: async (inputs: readonly ValidationInput[]) => inputs.map((input) =>
    ({ kind: "valid" as const, selection: input.selection, continuation: "hand_over" as const })),
} as unknown as RunModelSelectionValidator;

/** What a standalone root asks its agent's backend besides start and end, in a test that never reaches it; a call fails loudly. */
export const UNUSED_IN_PLACE_SWITCH = Object.freeze({
  checkInPlaceRuntimeSwitch: async (): Promise<never> => { throw new Error("unexpected automatic runtime switch check"); },
  switchRuntimeInPlace: async (): Promise<never> => { throw new Error("unexpected automatic runtime switch"); },
  stopForAccountChange: async (): Promise<never> => { throw new Error("unexpected stop after an account change"); },
});
