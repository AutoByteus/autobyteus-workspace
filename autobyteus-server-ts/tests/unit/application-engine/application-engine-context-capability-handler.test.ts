import { describe, expect, it, vi } from "vitest";
import { ApplicationConfigurationError } from "@autobyteus/application-sdk-contracts";
import { ApplicationEngineContextCapabilityHandler } from "../../../src/application-engine/services/application-engine-context-capability-handler.js";

const createHandler = () => {
  const applicationConfiguration = {
    readForBackend: vi.fn(async () => ({ values: { draftTone: "friendly" }, secrets: { apiKey: "SET" as const } })),
    resolveSecretForBackend: vi.fn(async () => "dummy-secret-value"),
  };
  const handler = new ApplicationEngineContextCapabilityHandler({
    orchestrationHostService: {} as never,
    agentStreamingService: {} as never,
    applicationConfiguration,
  });
  return { handler, applicationConfiguration };
};

describe("ApplicationEngineContextCapabilityHandler configuration capability", () => {
  it("reads with the host's own application ID", async () => {
    const { handler, applicationConfiguration } = createHandler();

    await expect(handler.handle("pkg::app-a", { capability: "configuration", operation: "read", input: null }, {} as never))
      .resolves.toEqual({ values: { draftTone: "friendly" }, secrets: { apiKey: "SET" } });
    expect(applicationConfiguration.readForBackend).toHaveBeenCalledExactlyOnceWith("pkg::app-a");
  });

  it("resolves a secret for the host's application ID and the worker's key only; an application ID in the input is ignored", async () => {
    const { handler, applicationConfiguration } = createHandler();

    const result = await handler.handle(
      "pkg::app-a",
      { capability: "configuration", operation: "resolveSecret", input: { key: "apiKey", applicationId: "pkg::other" } as never },
      {} as never,
    );

    expect(result).toEqual({ value: "dummy-secret-value" });
    expect(applicationConfiguration.resolveSecretForBackend).toHaveBeenCalledExactlyOnceWith("pkg::app-a", "apiKey");
  });

  it("lets the service's typed refusal through", async () => {
    const { handler, applicationConfiguration } = createHandler();
    const refusal = new ApplicationConfigurationError("NOT_DECLARED", "'x' is not a declared secret field.");
    applicationConfiguration.resolveSecretForBackend.mockRejectedValueOnce(refusal);

    await expect(handler.handle("pkg::app-a", { capability: "configuration", operation: "resolveSecret", input: { key: "x" } }, {} as never))
      .rejects.toBe(refusal);
  });
});
