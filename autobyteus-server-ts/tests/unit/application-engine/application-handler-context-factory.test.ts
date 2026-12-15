import { describe, expect, it, vi } from "vitest";
import { ApplicationAgentEventStreamSubscribeError, ApplicationConfigurationError } from "@autobyteus/application-sdk-contracts";
import { ApplicationHandlerContextFactory } from "../../../src/application-engine/worker/application-handler-context-factory.js";
import { ApplicationAgentStreamObserverRegistry } from "../../../src/application-engine/worker/application-agent-stream-observer-registry.js";

const address = { bindingId: "binding-1", memberAddress: null };
const storage = {
  rootPath: "/tmp/app",
  runtimePath: "/tmp/app/runtime",
  logsPath: "/tmp/app/logs",
  appDatabasePath: "/tmp/app/app.sqlite",
  appDatabaseUrl: "file:/tmp/app/app.sqlite",
  assetsPath: null,
};

describe("ApplicationHandlerContextFactory agent event observer", () => {
  it("rejects an abort while host attachment is pending and dispatches no callback", async () => {
    const registry = new ApplicationAgentStreamObserverRegistry();
    let resolveSubscribe!: () => void;
    const invokeContextCapability = vi.fn(async (input: any) => {
      if (input.operation === "subscribeEventStream") {
        await new Promise<void>((resolve) => { resolveSubscribe = resolve; });
      }
      return input.operation === "unsubscribeEventStream" ? { unsubscribed: true } : { subscriptionId: input.input.subscriptionId };
    });
    const context = new ApplicationHandlerContextFactory({
      storage,
      supportedNotifications: false,
      publishNotification: vi.fn(),
      invokeContextCapability,
      observerRegistry: registry,
      rememberSecret: vi.fn(),
    }).create(null);
    const controller = new AbortController();
    const onEvent = vi.fn();

    const pending = context.agentExecution.subscribeEventStream(address, { onEvent }, { signal: controller.signal });
    controller.abort();
    resolveSubscribe();

    const error = await pending.catch((caught) => caught);
    expect(error).toBeInstanceOf(ApplicationAgentEventStreamSubscribeError);
    expect(error).toEqual(expect.objectContaining({
      name: "ApplicationAgentEventStreamSubscribeError",
      code: "SUBSCRIPTION_ABORTED",
      recoverable: true,
    }));
    expect(invokeContextCapability).toHaveBeenCalledWith(expect.objectContaining({
      operation: "unsubscribeEventStream",
      input: expect.objectContaining({ reason: "ABORTED" }),
    }));
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("settles the public subscription promise before draining a pending event", async () => {
    const registry = new ApplicationAgentStreamObserverRegistry();
    const order: string[] = [];
    const event = {
      sequence: 1,
      observedAt: "2026-07-21T00:00:00.000Z",
      applicationId: "app-1",
      address,
      runtimeSubject: "AGENT_RUN" as const,
      producer: null,
      event: { source: "AGENT" as const, type: "TURN_STARTED" as const, data: { turnId: "turn-1" } },
    };
    const context = new ApplicationHandlerContextFactory({
      storage,
      supportedNotifications: false,
      publishNotification: vi.fn(),
      invokeContextCapability: vi.fn(async (input: any) => {
        if (input.operation === "subscribeEventStream") registry.dispatchEvent(input.input.subscriptionId, event);
        return { subscriptionId: input.input.subscriptionId };
      }),
      observerRegistry: registry,
      rememberSecret: vi.fn(),
    }).create(null);

    const pending = context.agentExecution.subscribeEventStream(address, {
      onEvent: async () => { order.push("event"); },
    });
    pending.then(() => { order.push("resolved"); });
    await pending;
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(order).toEqual(["resolved", "event"]);
  });
});

describe("ApplicationHandlerContextFactory configuration", () => {
  const createContext = (invokeContextCapability: (input: any) => Promise<unknown>, rememberSecret = vi.fn()) => ({
    rememberSecret,
    context: new ApplicationHandlerContextFactory({
      storage,
      supportedNotifications: false,
      publishNotification: vi.fn(),
      invokeContextCapability,
      observerRegistry: new ApplicationAgentStreamObserverRegistry(),
      rememberSecret,
    }).create(null),
  });

  it("reads the snapshot through the configuration capability with no input", async () => {
    const snapshot = { values: { draftTone: "friendly" }, secrets: { apiKey: "SET" } };
    const invoke = vi.fn(async () => snapshot);
    const { context } = createContext(invoke);

    await expect(context.configuration.read()).resolves.toBe(snapshot);
    expect(invoke).toHaveBeenCalledWith({ capability: "configuration", operation: "read", input: null });
  });

  it("sends only the key to resolve, remembers the value before returning, and wraps it", async () => {
    const order: string[] = [];
    const invoke = vi.fn(async () => ({ value: "dummy-secret-value" }));
    const { context, rememberSecret } = createContext(invoke, vi.fn(() => { order.push("remembered"); }));

    const secret = await context.configuration.resolveSecret("apiKey");
    order.push("returned");

    expect(invoke).toHaveBeenCalledWith({ capability: "configuration", operation: "resolveSecret", input: { key: "apiKey" } });
    expect(rememberSecret).toHaveBeenCalledWith("dummy-secret-value");
    expect(order).toEqual(["remembered", "returned"]);
    expect(secret.reveal()).toBe("dummy-secret-value");
    expect(String(secret)).toBe("<redacted-secret>");
    expect(JSON.stringify({ secret })).toBe('{"secret":"<redacted-secret>"}');
    expect(`${secret}`).toBe("<redacted-secret>");
  });

  it("remembers nothing and rethrows the typed error when the host refuses", async () => {
    const refusal = new ApplicationConfigurationError("NOT_SET", "The secret is not set.");
    const { context, rememberSecret } = createContext(async () => { throw refusal; });

    await expect(context.configuration.resolveSecret("apiKey")).rejects.toBe(refusal);
    expect(rememberSecret).not.toHaveBeenCalled();
  });

  it("switches a conversation's model and continues its failed turn through the agent execution capability (autobyteus-844)", async () => {
    const invoke = vi.fn(async (input: { operation: string }) => ({ outcome: input.operation === "switchModel" ? "SWITCHED" : "ACCEPTED", reason: null }));
    const { context } = createContext(invoke as never);
    const address = { bindingId: "b1", memberAddress: null };
    const change = { address, from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" },
      to: { runtimeKind: "autobyteus", llmModelIdentifier: "qwen3", llmConfig: null }, turnId: null };

    await expect(context.agentExecution.switchModel!(change)).resolves.toEqual({ outcome: "SWITCHED", reason: null });
    await expect(context.agentExecution.continueTurn!({ address, turnId: "t1" })).resolves.toEqual({ outcome: "ACCEPTED", reason: null });
    expect(invoke.mock.calls).toEqual([
      [{ capability: "agentExecution", operation: "switchModel", input: change }],
      [{ capability: "agentExecution", operation: "continueTurn", input: { address, turnId: "t1" } }],
    ]);
  });

  it("lists and removes the application's computers through the computers capability (autobyteus-752)", async () => {
    const computers = [{ computerId: "cmp_0123456789", state: "ready", kind: "plain", agentRunId: "run-1", bindingId: "binding-1" }];
    const invoke = vi.fn(async (input: { operation: string }) => (input.operation === "list" ? computers : null));
    const { context } = createContext(invoke as never);

    await expect(context.computers.list()).resolves.toBe(computers);
    await expect(context.computers.remove("cmp_0123456789")).resolves.toBeUndefined();
    expect(invoke.mock.calls).toEqual([
      [{ capability: "computers", operation: "list", input: null }],
      [{ capability: "computers", operation: "remove", input: { computerId: "cmp_0123456789" } }],
    ]);
  });
});
