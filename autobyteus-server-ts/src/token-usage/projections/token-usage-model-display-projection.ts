import { getLlmProviderDisplayName, isBuiltInLlmProviderId } from "autobyteus-ts/llm/provider-display-names.js";
import { LLMProvider } from "autobyteus-ts/llm/providers.js";
import type { RuntimeModelIdentity } from "../domain/runtime-model.js";

/** Only AutoByteus's own runtime calls custom providers; the other runtimes name their models themselves. */
export const isAutobyteusRuntime = ({ runtimeKind }: Pick<RuntimeModelIdentity, "runtimeKind">): boolean =>
  runtimeKind?.trim().toLowerCase() === "autobyteus";

const COMPOSITE_MODEL_PREFIX = "openai-compatible:";
const COMPOSITE_MODEL_PATTERN = /^openai-compatible:([^:]+):(.+)$/;
const UNKNOWN_PROVIDER = "Unknown Provider";
const UNKNOWN_MODEL = "Unknown Model";

export interface TokenUsageCompositeModelValue {
  providerId: string;
  modelName: string;
}

export interface TokenUsageModelDisplayContext {
  customProviderNames: ReadonlyMap<string, string>;
  providerMapLoadFailed?: boolean;
}

export const EMPTY_TOKEN_USAGE_MODEL_DISPLAY_CONTEXT: TokenUsageModelDisplayContext = {
  customProviderNames: new Map(),
  providerMapLoadFailed: false,
};

const compact = (value: string | null | undefined): string | null => {
  const normalized = value?.trim();
  return normalized || null;
};

/**
 * Parses only the canonical custom-provider identity shape. The suffix is not
 * split again, so model names containing `:` remain intact.
 */
export const parseTokenUsageCompositeModelValue = (
  value: string | null | undefined,
): TokenUsageCompositeModelValue | null => {
  const normalized = compact(value);
  if (!normalized) return null;
  const match = COMPOSITE_MODEL_PATTERN.exec(normalized);
  if (!match) return null;
  const providerId = match[1]?.trim() ?? "";
  const modelName = match[2]?.trim() ?? "";
  return providerId && modelName ? { providerId, modelName } : null;
};

const hasCompositeMarker = (value: string | null): boolean => Boolean(value?.startsWith(COMPOSITE_MODEL_PREFIX));

const resolveProviderLabel = (
  providerId: string | null,
  modelProvider: string | null | undefined,
  providerName: string | null | undefined,
  context: TokenUsageModelDisplayContext,
): string => {
  const snapshotName = compact(providerName);
  if (snapshotName) return snapshotName;

  if (providerId) {
    if (!context.providerMapLoadFailed) {
      const savedName = compact(context.customProviderNames.get(providerId));
      if (savedName) return savedName;
    }
    return `OpenAI-Compatible (${providerId})`;
  }

  const normalizedProvider = compact(modelProvider);
  if (normalizedProvider) {
    const builtInProvider = normalizedProvider.toUpperCase();
    if (isBuiltInLlmProviderId(builtInProvider)) {
      return getLlmProviderDisplayName(builtInProvider);
    }
    if (builtInProvider === LLMProvider.OPENAI_COMPATIBLE) return UNKNOWN_PROVIDER;
    return `Unknown Provider (${normalizedProvider})`;
  }
  return UNKNOWN_PROVIDER;
};

type ProviderIdentity = Pick<RuntimeModelIdentity, "modelProvider" | "providerName" | "modelIdentifier" | "modelValue">;
type ModelIdentity = ProviderIdentity & Pick<RuntimeModelIdentity, "runtimeKind">;

export const resolveTokenUsageProviderDisplayName = (
  identity: ProviderIdentity,
  context: TokenUsageModelDisplayContext = EMPTY_TOKEN_USAGE_MODEL_DISPLAY_CONTEXT,
): string => {
  const composite = parseTokenUsageCompositeModelValue(identity.modelIdentifier)
    ?? parseTokenUsageCompositeModelValue(identity.modelValue);
  return resolveProviderLabel(composite?.providerId ?? null, identity.modelProvider, identity.providerName, context);
};

const resolveAutobyteusDisplayName = (
  identity: ProviderIdentity,
  context: TokenUsageModelDisplayContext,
): string => {
  const modelIdentifier = compact(identity.modelIdentifier);
  const modelValue = compact(identity.modelValue);
  const rawComposite = parseTokenUsageCompositeModelValue(modelIdentifier);
  const valueComposite = parseTokenUsageCompositeModelValue(modelValue);
  const rawIsMalformedComposite = hasCompositeMarker(modelIdentifier) && !rawComposite;
  const valueIsMalformedComposite = hasCompositeMarker(modelValue) && !valueComposite;

  let providerId: string | null = rawComposite?.providerId ?? null;
  let modelName: string | null = null;
  let providerForDisplay = identity.modelProvider;
  let providerNameForDisplay = identity.providerName;

  if (valueIsMalformedComposite) {
    if (rawComposite) {
      modelName = rawComposite.modelName;
    } else {
      // A malformed composite value must not leak a non-composite raw
      // identifier or infer a provider from metadata. Only a valid raw
      // composite may supply the fallback provider/model pair.
      providerForDisplay = null;
      providerNameForDisplay = null;
    }
  } else if (valueComposite) {
    if (rawComposite) {
      // Matching and conflicting composites both use the canonical raw
      // identity. The raw identity is the accounting authority.
      providerId = rawComposite.providerId;
      modelName = rawComposite.modelName;
    } else if (!modelIdentifier) {
      providerId = valueComposite.providerId;
      modelName = valueComposite.modelName;
    } else if (!rawIsMalformedComposite) {
      // A composite value cannot override a non-composite raw identity.
      modelName = modelIdentifier;
    }
  } else if (modelValue) {
    // Ordinary model values, including values containing additional colons,
    // are already the preferred concise model label.
    modelName = modelValue;
  } else if (rawComposite) {
    providerId = rawComposite.providerId;
    modelName = rawComposite.modelName;
  } else if (!rawIsMalformedComposite) {
    modelName = modelIdentifier;
  }

  // A provider of the catalog is known from its model; a custom one is what tells two equal model names apart.
  if (modelName && !providerId && isBuiltInLlmProviderId(compact(providerForDisplay)?.toUpperCase() ?? "")) return modelName;
  const providerLabel = resolveProviderLabel(providerId, providerForDisplay, providerNameForDisplay, context);
  return `${providerLabel}:${modelName ?? UNKNOWN_MODEL}`;
};

/** A runtime model's name as it is shown; null for earlier usage of several runtimes or models, which has none. */
export const resolveTokenUsageModelDisplayName = (
  identity: ModelIdentity,
  context: TokenUsageModelDisplayContext = EMPTY_TOKEN_USAGE_MODEL_DISPLAY_CONTEXT,
): string | null => {
  const model = compact(identity.modelIdentifier) ?? compact(identity.modelValue);
  if (!compact(identity.runtimeKind) && !model) return null;
  return isAutobyteusRuntime(identity) ? resolveAutobyteusDisplayName(identity, context) : model ?? UNKNOWN_MODEL;
};
