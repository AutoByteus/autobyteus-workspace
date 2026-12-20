import { AgentToolsMcpMethodDispatcher } from "../../../../src/agent-tools/mcp/agent-tools-mcp-method-dispatcher.js";
import { AgentToolsMcpToolListReads } from "../../../../src/agent-tools/mcp/agent-tools-mcp-tool-list-reads.js";
import { describe, expect, it, vi } from "vitest";
import { buildAgentRunMessageSenderContext } from "../../../../src/agent-communication/domain/agent-run-message-sender.js";
import { buildRuntimeAgentToolExposure } from "../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { AgentToolMcpCatalog } from "../../../../src/agent-tools/mcp/agent-tool-mcp-catalog.js";
import type { AgentToolMcpToolAdapter } from "../../../../src/agent-tools/mcp/agent-tool-mcp-adapter.js";
import { AgentToolMcpSessionRegistry } from "../../../../src/agent-tools/mcp/agent-tool-mcp-session-registry.js";
import { createAgentToolMcpSessionAuthorityFactory } from "../../../../src/agent-tools/mcp/scoped-agent-tool-mcp-session-authority.js";
import { AgentToolsMcpSessionStreams } from "../../../../src/agent-tools/mcp/agent-tools-mcp-session-streams.js";

const TOOL_NAME = "test_tool";
const publisher = { publishManyForRun: vi.fn().mockResolvedValue([]) };
const adapter: AgentToolMcpToolAdapter = {
  definition: {
    name: TOOL_NAME,
    description: "Test tool",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  isAvailable: () => true,
  execute: vi.fn(async () => ({
    kind: "operation_result" as const,
    result: { accepted: true, message: "ok" },
  })),
};

const activationInput = (runId: string, exposed = true) => ({
  owner: { runId },
  sender: buildAgentRunMessageSenderContext({
    senderRunId: runId,
    senderName: runId,
  }),
  runtimeExposure: buildRuntimeAgentToolExposure(exposed ? [TOOL_NAME] : []),
});

const createFixture = () => {
  const registry = new AgentToolMcpSessionRegistry();
  const toolListReads = new AgentToolsMcpToolListReads();
  const catalog = new AgentToolMcpCatalog({ adapters: [adapter] });
  const dispatcher = new AgentToolsMcpMethodDispatcher({ catalog, toolListReads });
  const streams = new AgentToolsMcpSessionStreams();
  const assertHostOpen = vi.fn();
  return {
    registry, dispatcher, toolListReads,
    streams,
    assertHostOpen,
    factory: createAgentToolMcpSessionAuthorityFactory({
      toolListReads,
      registry,
      catalog,
      streams,
      getLocalBaseUrl: () => "http://127.0.0.1:43124",
      assertHostOpen,
    }),
  };
};

describe("ScopedAgentToolMcpSessionAuthority", () => {
  it("counts only a valid tools/list for the scoped run and forgets the pending read on close", async () => {
    const { registry, dispatcher, toolListReads, factory } = createFixture();
    const authority = factory.begin({ scopeIdentity: "test" }).complete({
      executionCapabilities: { publishedArtifactPublisher: publisher, applicationAgentTools: null },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const runs = authority.runSessions;
    const { sessionId } = runs.activateForRun(activationInput("r", false));
    const list = (params: unknown) => dispatcher.dispatch({
      session: registry.getSession(sessionId)!, protocolVersion: "2025-03-26",
      payload: { jsonrpc: "2.0", id: 1, method: "tools/list", params },
    });
    expect(() => runs.nextToolListRead("other")).toThrow();
    await list({});
    const first = runs.nextToolListRead("r");
    await list("invalid");
    expect(runs.nextToolListRead("r")).toBe(first);
    await list({});
    await first;
    const reopened = runs.nextToolListRead("r");
    expect(reopened).not.toBe(first);
    expect(runs.nextToolListRead("r")).toBe(reopened);
    runs.deactivateForRun("r");
    runs.activateForRun(activationInput("r"));
    const next = runs.nextToolListRead("r");
    expect(next).not.toBe(reopened);
    authority.close();
    expect(() => runs.nextToolListRead("r")).toThrow("closed");
    expect(toolListReads.next(sessionId)).not.toBe(next);
  });

  it("enforces assembly state and exposes only deactivation before completion", () => {
    const { factory } = createFixture();
    const assembly = factory.begin({ scopeIdentity: "application:test" });
    expect(assembly.runSessions).not.toHaveProperty("activateForRun");
    const authority = assembly.complete({
      executionCapabilities: {
        publishedArtifactPublisher: publisher,
        applicationAgentTools: null,
      },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    expect(authority.runSessions.activateForRun).toBeTypeOf("function");
    expect(() => assembly.complete({
      executionCapabilities: {
        publishedArtifactPublisher: publisher,
        applicationAgentTools: null,
      },
      assertExecutionCapabilitiesReady: () => undefined,
    })).toThrow("completed");
    authority.close();

    const aborted = factory.begin({ scopeIdentity: "application:aborted" });
    aborted.abort();
    expect(() => aborted.complete({
      executionCapabilities: {
        publishedArtifactPublisher: publisher,
        applicationAgentTools: null,
      },
      assertExecutionCapabilitiesReady: () => undefined,
    })).toThrow("aborted");
  });

  it("reactivates the same deterministic ID after active-only deactivation", () => {
    const { factory, registry } = createFixture();
    const authority = factory.begin({ scopeIdentity: "application:test" }).complete({
      executionCapabilities: {
        publishedArtifactPublisher: publisher,
        applicationAgentTools: null,
      },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const first = authority.runSessions.activateForRun(activationInput("run-a"));
    if (first.kind !== "active") throw new Error("Expected active result.");
    expect(() => authority.runSessions.activateForRun(activationInput("run-a")))
      .toThrow("already active");
    expect(authority.runSessions.deactivateForRun("run-a")).toBe(1);
    expect(registry.resolveSession(first.sessionId)).toEqual({
      ok: false,
      reason: "missing_session",
    });

    const restored = authority.runSessions.activateForRun(activationInput(" run-a "));
    if (restored.kind !== "active") throw new Error("Expected restored active result.");
    expect(restored.sessionId).toBe(first.sessionId);
    expect(restored.descriptor.serverUrl).toBe(first.descriptor.serverUrl);
  });

  it("retains the exact failed per-run session for retry while protecting another run", () => {
    const { factory, registry } = createFixture();
    const authority = factory.begin({ scopeIdentity: "application:test" }).complete({
      executionCapabilities: { publishedArtifactPublisher: publisher, applicationAgentTools: null },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const a = authority.runSessions.activateForRun(activationInput("owned-A"));
    const b = authority.runSessions.activateForRun(activationInput("protected-B"));
    if (a.kind !== "active" || b.kind !== "active") throw new Error("Expected active sessions.");
    const actual = registry.deactivateSession.bind(registry);
    const deactivate = vi.spyOn(registry, 'deactivateSession').mockImplementationOnce(() => { throw new Error('exact session close failed'); });
    expect(() => authority.runSessions.deactivateForRun("owned-A")).toThrow('deactivation failed');
    expect(registry.resolveSession(a.sessionId).ok).toBe(true);
    expect(registry.resolveSession(b.sessionId).ok).toBe(true);
    deactivate.mockImplementation(actual);
    expect(authority.runSessions.deactivateForRun("owned-A")).toBe(1);
    expect(deactivate.mock.calls).toEqual([[a.sessionId], [a.sessionId]]);
    expect(authority.runSessions.deactivateForRun("owned-A")).toBe(0);
    expect(registry.resolveSession(b.sessionId).ok).toBe(true);
    deactivate.mockRestore(); authority.close();
  });

  it("ledgers and registers a run with zero exposed tools", () => {
    const { factory, registry } = createFixture();
    const authority = factory.begin({ scopeIdentity: "application:test" }).complete({
      executionCapabilities: {
        publishedArtifactPublisher: publisher,
        applicationAgentTools: null,
      },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const result = authority.runSessions.activateForRun(activationInput("empty", false));
    expect(result).toMatchObject({ kind: "active", descriptor: { enabledTools: [] } });
    expect(registry.listSessions()).toHaveLength(1);
    expect(authority.runSessions.deactivateForRun("empty")).toBe(1);
    expect(registry.listSessions()).toEqual([]);
  });

  it("replaces and describes only the runs it owns, and closes their streams on deactivation", () => {
    const { factory, registry, streams } = createFixture();
    const complete = (scopeIdentity: string) => factory.begin({ scopeIdentity }).complete({
      executionCapabilities: {
        publishedArtifactPublisher: publisher,
        applicationAgentTools: null,
      },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const owner = complete("application:owner");
    const other = complete("application:other");
    const activated = owner.runSessions.activateForRun(activationInput("owned", false));

    const replaced = owner.runSessions.replaceForRun({
      runId: "owned",
      runtimeExposure: buildRuntimeAgentToolExposure([TOOL_NAME]),
    });
    expect(replaced.enabledTools).toEqual([TOOL_NAME]);
    expect(owner.runSessions.describeForRun("owned")).toEqual(replaced);
    expect(registry.getSession(activated.sessionId)?.enabledTools).toEqual([TOOL_NAME]);
    expect(() => other.runSessions.describeForRun("owned")).toThrow("has no session");
    expect(() => other.runSessions.replaceForRun({
      runId: "owned",
      runtimeExposure: buildRuntimeAgentToolExposure([]),
    })).toThrow("has no session");

    owner.blockNewSessions();
    expect(owner.runSessions.describeForRun("owned")).toEqual(replaced);

    const closeSession = vi.spyOn(streams, "closeSession");
    expect(owner.runSessions.deactivateForRun("owned")).toBe(1);
    expect(closeSession).toHaveBeenCalledWith(activated.sessionId);
    expect(() => owner.runSessions.describeForRun("owned")).toThrow("has no session");
    owner.close();
    expect(() => owner.runSessions.describeForRun("owned")).toThrow("is closed");
    other.close();
  });

  it("compensates an activated record when ledger admission fails", () => {
    const { factory, registry } = createFixture();
    const authority = factory.begin({ scopeIdentity: "application:test" }).complete({
      executionCapabilities: {
        publishedArtifactPublisher: publisher,
        applicationAgentTools: null,
      },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const originalActivate = registry.activateSession.bind(registry);
    let sessionId = "";
    vi.spyOn(registry, "activateSession").mockImplementationOnce((input) => {
      const session = originalActivate(input);
      sessionId = session.sessionId;
      authority.blockNewSessions();
      return session;
    });
    expect(() => authority.runSessions.activateForRun(activationInput("run-new")))
      .toThrow("is closing");
    expect(registry.resolveSession(sessionId)).toEqual({
      ok: false,
      reason: "missing_session",
    });
  });

  it("checks readiness, closes every active record, and is idempotent", () => {
    const { factory, registry } = createFixture();
    let ready = true;
    const authority = factory.begin({ scopeIdentity: "application:test" }).complete({
      executionCapabilities: {
        publishedArtifactPublisher: publisher,
        applicationAgentTools: null,
      },
      assertExecutionCapabilitiesReady: () => {
        if (!ready) throw new Error("publication unavailable");
      },
    });
    const first = authority.runSessions.activateForRun(activationInput("run-a"));
    const second = authority.runSessions.activateForRun(activationInput("run-b"));
    if (first.kind !== "active" || second.kind !== "active") {
      throw new Error("Expected active results.");
    }
    ready = false;
    expect(() => authority.assertReady()).toThrow("publication unavailable");
    ready = true;
    authority.close();
    authority.close();
    expect(registry.resolveSession(first.sessionId).ok).toBe(false);
    expect(registry.resolveSession(second.sessionId).ok).toBe(false);
    expect(() => authority.runSessions.activateForRun(activationInput("late")))
      .toThrow("is closing");
  });
});
