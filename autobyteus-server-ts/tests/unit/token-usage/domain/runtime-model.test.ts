import { describe, expect, it } from "vitest";
import { isBilling, runtimeModelKey, type RuntimeModelIdentity } from "../../../../src/token-usage/domain/runtime-model.js";

const identity: RuntimeModelIdentity = {
  runtimeKind: "autobyteus", modelProvider: "ANTHROPIC", providerName: "Anthropic",
  modelIdentifier: "made-up-model", modelValue: "made-up-model", billing: "per_token", providerOrganizationId: "key-1",
};

describe("runtimeModelKey", () => {
  it("is the same for the same runtime model, whatever empty form a part has", () => {
    expect(runtimeModelKey({ ...identity })).toBe(runtimeModelKey(identity));
    expect(runtimeModelKey({ ...identity, providerOrganizationId: " " })).toBe(runtimeModelKey({ ...identity, providerOrganizationId: null }));
  });

  it("differs when any one of the seven parts differs", () => {
    const variants: Partial<RuntimeModelIdentity>[] = [
      {}, { runtimeKind: "other" }, { modelProvider: "other" }, { providerName: "other" }, { modelIdentifier: "other" },
      { modelValue: "other" }, { billing: "subscription" }, { providerOrganizationId: "key-2" }, { providerOrganizationId: null },
    ];
    expect(new Set(variants.map((change) => runtimeModelKey({ ...identity, ...change }))).size).toBe(variants.length);
  });

  it("keeps a value apart from the same value in the neighbouring part", () => {
    expect(runtimeModelKey({ ...identity, modelProvider: "x", providerName: null }))
      .not.toBe(runtimeModelKey({ ...identity, modelProvider: null, providerName: "x" }));
  });
});

describe("isBilling", () => {
  it("admits only the four contract values", () => {
    expect(["per_token", "subscription", "local", "unknown"].every(isBilling)).toBe(true);
    expect([null, "", "api_key"].some(isBilling)).toBe(false);
  });
});
