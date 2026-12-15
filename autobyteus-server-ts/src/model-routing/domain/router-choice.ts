/** A launch's model settings (`llmConfig`): `{}` for a model with none or its defaults (contract § 1). */
export type LaunchSettings = Readonly<Record<string, unknown>>;

/**
 * The router's launch for one agent, checked (contract § 6). Not the delegator's `RuntimeChoice` (`runtime_model`,
 * GLOSSARY): this one the Model Router proposes.
 */
export type RouterChoice = Readonly<{
  address: string;
  runtimeKind: string;
  llmModelIdentifier: string;
  /** The checked settings, as the model's schema normalized them; `{}` when it has none. */
  llmConfig: LaunchSettings;
  /** The router's short free-text label, trimmed, 1–40 characters. */
  taskKind: string;
  /** One sentence. */
  reason: string;
}>;
