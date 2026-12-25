import { describe, expect, it } from "vitest";
import {
  parseTokenUsageCompositeModelValue,
  resolveTokenUsageModelDisplayName,
  resolveTokenUsageProviderDisplayName,
  type TokenUsageModelDisplayContext,
} from "../../../../src/token-usage/projections/token-usage-model-display-projection.js";

const context = (names: Record<string, string> = {}): TokenUsageModelDisplayContext => ({
  customProviderNames: new Map(Object.entries(names)),
});

const event = (input: Partial<{
  runtimeKind: string | null;
  modelProvider: string | null;
  providerName: string | null;
  modelIdentifier: string | null;
  modelValue: string | null;
}>) => ({
  runtimeKind: input.runtimeKind === undefined ? "autobyteus" : input.runtimeKind,
  modelProvider: input.modelProvider ?? "OPENAI_COMPATIBLE",
  providerName: input.providerName ?? null,
  modelIdentifier: input.modelIdentifier === undefined
    ? "openai-compatible:provider_A:qwen3.8-max-preview"
    : input.modelIdentifier,
  modelValue: input.modelValue === undefined ? "qwen3.8-max-preview" : input.modelValue,
});

describe("token usage model display projection", () => {
  it("parses the complete colon-containing suffix with the anchored grammar", () => {
    expect(parseTokenUsageCompositeModelValue(" openai-compatible:provider_A:org/model:tag ")).toEqual({
      providerId: "provider_A",
      modelName: "org/model:tag",
    });
    expect(parseTokenUsageCompositeModelValue("openai-compatible:provider_A")).toBeNull();
  });

  it("resolves custom, built-in, and non-AutoByteus labels without changing raw identity", () => {
    expect(resolveTokenUsageModelDisplayName(event({}), context({ provider_A: "alibaba_cloud" }))).toBe(
      "alibaba_cloud:qwen3.8-max-preview",
    );
    expect(resolveTokenUsageModelDisplayName(event({ providerName: "historical_provider" }), context({ provider_A: "renamed_provider" }))).toBe(
      "historical_provider:qwen3.8-max-preview",
    );
    expect(resolveTokenUsageModelDisplayName(event({
      modelProvider: "DEEPSEEK",
      modelIdentifier: "deepseek-v4-flash",
      modelValue: "deepseek-v4-flash",
    }), context())).toBe("deepseek-v4-flash");
    expect(resolveTokenUsageModelDisplayName(event({
      modelProvider: "GEMINI",
      modelIdentifier: "gemini-3.7-flash",
      modelValue: "gemini-3.7-flash",
    }), context())).toBe("gemini-3.7-flash");
    expect(resolveTokenUsageModelDisplayName(event({
      runtimeKind: "codex_app_server",
      modelProvider: "OPENAI",
      modelIdentifier: "gpt-5.6-luna",
      modelValue: "gpt-5.6-luna",
    }), context())).toBe("gpt-5.6-luna");
  });

  it("uses deterministic deleted-provider and malformed-value fallbacks", () => {
    expect(resolveTokenUsageModelDisplayName(event({}), context())).toBe(
      "OpenAI-Compatible (provider_A):qwen3.8-max-preview",
    );
    expect(resolveTokenUsageModelDisplayName(event({
      modelIdentifier: "openai-compatible:provider_A:qwen3",
      modelValue: "openai-compatible:provider_A",
    }), context())).toBe("OpenAI-Compatible (provider_A):qwen3");
    expect(resolveTokenUsageModelDisplayName(event({
      modelIdentifier: "legacy-model",
      modelValue: "openai-compatible:provider_A",
    }), context())).toBe("Unknown Provider:Unknown Model");
    expect(resolveTokenUsageModelDisplayName(event({
      modelProvider: "DEEPSEEK",
      providerName: "DeepSeek",
      modelIdentifier: "legacy-model",
      modelValue: "openai-compatible:provider_A",
    }), context())).toBe("Unknown Provider:Unknown Model");
    expect(resolveTokenUsageModelDisplayName(event({
      modelIdentifier: null,
      modelValue: null,
    }), context())).toBe("Unknown Provider:Unknown Model");
  });

  it("keeps displaying history recorded with the removed remote AutoByteus provider from its snapshot (REQ-008)", () => {
    const remoteRow = {
      modelProvider: "AUTOBYTEUS",
      modelIdentifier: "gpt-4o:autobyteus@remote-llm.example.invalid:8000",
      modelValue: "gpt-4o",
    };
    expect(resolveTokenUsageModelDisplayName(event({ ...remoteRow, providerName: "AutoByteus" }), context()))
      .toBe("AutoByteus:gpt-4o");
    // Accepted at design review: a row the backfill could never fill has no current display name.
    expect(resolveTokenUsageModelDisplayName(event({ ...remoteRow, providerName: null }), context()))
      .toBe("Unknown Provider (AUTOBYTEUS):gpt-4o");
  });

  it("names the provider on its own, and leaves earlier usage of several runtimes and models without a name", () => {
    expect(resolveTokenUsageProviderDisplayName(event({}), context({ provider_A: "alibaba_cloud" }))).toBe("alibaba_cloud");
    expect(resolveTokenUsageProviderDisplayName(event({ modelProvider: "DEEPSEEK", modelIdentifier: "deepseek-v4-flash" }))).toBe("DeepSeek");
    const earlier = event({ runtimeKind: null, modelIdentifier: null, modelValue: null });
    expect(resolveTokenUsageModelDisplayName(earlier)).toBeNull();
  });
});
