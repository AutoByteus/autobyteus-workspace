export const RUN_MODEL_CONFIG_UPDATE_OUTCOMES = [
  "UPDATED",
  "UNCHANGED",
  "RUN_ACTIVE",
  "RUN_ARCHIVED",
  "NOT_FOUND",
  "MODEL_UNAVAILABLE",
  "MODEL_LIST_UNAVAILABLE",
  "SCHEMA_UNAVAILABLE",
  "VALIDATION_FAILED",
  "PERSISTENCE_FAILED",
  "PERSISTENCE_INDETERMINATE",
  "INTERNAL_ERROR",
  // Server-only results of a delegated runtime change, never a Settings Save.
  "MEMBERS_RUNNING",
  "STOP_FAILED",
] as const;

export type RunModelConfigUpdateOutcome = typeof RUN_MODEL_CONFIG_UPDATE_OUTCOMES[number];

export type RunModelConfigFieldError = Readonly<{
  path: string;
  message: string;
}>;

export type RunModelConfigEditability = Readonly<{
  editable: boolean;
  reason: string | null;
}>;

export type RunModelConfigUpdateResult<TCanonical> = Readonly<{
  success: boolean;
  outcome: RunModelConfigUpdateOutcome;
  message: string;
  isActive: boolean;
  editability: RunModelConfigEditability;
  canonical: TCanonical;
  fieldErrors: readonly RunModelConfigFieldError[];
}>;

export const runModelConfigEditability = (input: {
  isActive: boolean;
  archived: boolean;
  available?: boolean;
}): RunModelConfigEditability => Object.freeze({
  editable: input.available !== false && !input.isActive && !input.archived,
  reason: input.available === false
    ? "NOT_FOUND"
    : input.archived
    ? "RUN_ARCHIVED"
    : input.isActive
      ? "RUN_ACTIVE"
      : null,
});

/**
 * A Team run's model settings are editable live or stopped (autobyteus-729 REQ-006); not when archived or not found. A
 * live application's Team is locked by its Studio wrapper (`StudioRunModelConfigService`), not here.
 */
export const teamRunModelConfigEditability = (input: { archived: boolean; available: boolean }): RunModelConfigEditability =>
  runModelConfigEditability({ isActive: false, ...input });
