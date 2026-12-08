import { describe, expect, it, vi } from "vitest";
import { ApplicationComputersError, ApplicationConfigurationError } from "@autobyteus/application-sdk-contracts";
import { ApplicationEngineContextCapabilityHandler } from "../../../src/application-engine/services/application-engine-context-capability-handler.js";

const createHandler = () => {
  const applicationConfiguration = {
    readForBackend: vi.fn(async () => ({ values: { draftTone: "friendly" }, secrets: { apiKey: "SET" as const } })),
    resolveSecretForBackend: vi.fn(async () => "dummy-secret-value"),
  };
  const computers = {
    list: vi.fn(async (applicationId: string) => [
      { computerId: "cmp_0123456789", state: "ready" as const, kind: "plain" as const, agentRunId: "run-1", bindingId: `binding-of-${applicationId}` },
    ]),
    remove: vi.fn(async (_applicationId: string, _computerId: string) => undefined),
  };
  const handler = new ApplicationEngineContextCapabilityHandler({
    orchestrationHostService: {} as never,
    agentStreamingService: {} as never,
    applicationConfiguration,
    computers,
  });
  return { handler, applicationConfiguration, computers };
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

describe("ApplicationEngineContextCapabilityHandler computers capability (autobyteus-752, DS-005)", () => {
  it("lists the host's own application's computers", async () => {
    const { handler, computers } = createHandler();

    await expect(handler.handle("pkg::app-a", { capability: "computers", operation: "list", input: null }, {} as never))
      .resolves.toEqual([{ computerId: "cmp_0123456789", state: "ready", kind: "plain", agentRunId: "run-1", bindingId: "binding-of-pkg::app-a" }]);
    expect(computers.list).toHaveBeenCalledExactlyOnceWith("pkg::app-a");
  });

  it("removes for the host's application ID only (an application ID in the input is ignored) and answers null", async () => {
    const { handler, computers } = createHandler();

    await expect(handler.handle(
      "pkg::app-a",
      { capability: "computers", operation: "remove", input: { computerId: "cmp_0123456789", applicationId: "pkg::other" } as never },
      {} as never,
    )).resolves.toBeNull();
    expect(computers.remove).toHaveBeenCalledExactlyOnceWith("pkg::app-a", "cmp_0123456789");
  });

  it("lets the service's typed refusal through (COMPUTER_NOT_FOUND, COMPUTERS_NEED_STUDIO)", async () => {
    const { handler, computers } = createHandler();
    const notFound = new ApplicationComputersError("COMPUTER_NOT_FOUND", "This application has no computer cmp_x.");
    computers.remove.mockRejectedValueOnce(notFound);
    const needStudio = new ApplicationComputersError("COMPUTERS_NEED_STUDIO", "Computers need AutoByteus Studio.");
    computers.list.mockRejectedValueOnce(needStudio);

    await expect(handler.handle("pkg::app-a", { capability: "computers", operation: "remove", input: { computerId: "cmp_x" } }, {} as never))
      .rejects.toBe(notFound);
    await expect(handler.handle("pkg::app-a", { capability: "computers", operation: "list", input: null }, {} as never))
      .rejects.toBe(needStudio);
  });
});
