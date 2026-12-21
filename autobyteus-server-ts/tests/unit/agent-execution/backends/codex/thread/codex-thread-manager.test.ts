import { codexConversationProvider, type CodexConversationProvider } from "../../../../../../src/agent-execution/backends/codex/thread/codex-relay-provider.js";
import { testCodexLeaseManager } from "../../../../../fixtures/agent-run-preparation-fixtures.js";
import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../../src/agent-execution/domain/agent-run-context.js";
import { CodexAgentRunContext } from "../../../../../../src/agent-execution/backends/codex/backend/codex-agent-run-context.js";
import { CodexThreadManager } from "../../../../../../src/agent-execution/backends/codex/thread/codex-thread-manager.js";
import { CodexApprovalPolicy } from "../../../../../../src/agent-execution/backends/codex/thread/codex-thread-config.js";
import { RuntimeKind } from "../../../../../../src/runtime-management/runtime-kind-enum.js";
import { CodexAppServerRpcError, type CodexAppServerClient } from "../../../../../../src/runtime-management/codex/client/codex-app-server-client.js";
import { SavedRuntimeSessionMissingError } from "../../../../../../src/agent-execution/errors.js";
import type { CodexAppServerClientManager } from "../../../../../../src/runtime-management/codex/client/codex-app-server-client-manager.js";
import type { CodexClientThreadRouter } from "../../../../../../src/agent-execution/backends/codex/thread/codex-client-thread-router.js";
import { MemberExecutionContext } from "../../../../../../src/agent-collaboration/execution/domain/member-execution-context.js";
import { createTeamRootExecutionIdentity } from "../../../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import type { SystemInstructionCaptureService } from "../../../../../../src/agent-memory/services/system-instruction-capture-service.js";
import { testMemberTaskCapability } from "../../../../../fixtures/current-team-run-fixtures.js";
import { createTestRunWorkspaceSkills } from "../../../../../fixtures/run-workspace-skills-fixtures.js";

const createRunContext = (
  runId: string,
  workingDirectory: string,
  input: {
    provider?: CodexConversationProvider | null;
    autoExecuteTools?: boolean;
    approvalPolicy?: CodexApprovalPolicy;
    sandbox?: "read-only" | "workspace-write" | "danger-full-access";
    serviceTier?: string | null;
    threadId?: string | null;
    teamRunId?: string | null;
    appServerConfig?: Record<string, unknown> | null;
    baseInstructions?: string | null;
    memoryDir?: string | null;
  } = {},
) =>
  new AgentRunContext({
    runId,
    config: new AgentRunConfig({
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      agentDefinitionId: "agent-def",
      llmModelIdentifier: "",
      autoExecuteTools: input.autoExecuteTools ?? false,
      workspaceId: workingDirectory,
      memoryDir: input.memoryDir ?? null,
      llmConfig: null,
      memberExecutionContext: input.teamRunId
        ? new MemberExecutionContext({
            teamScoped: true, collaborationRole: "team_member", inOrganization: false,
            identity: {
              root: createTeamRootExecutionIdentity(input.teamRunId),
              memberAddress: `/${runId}`,
              agentRunId: runId,
            },
            collaboration: { outgoingHandoffs: () => [], deliverLogicalMessage: async () => ({ accepted: true }) },
            tasks: testMemberTaskCapability(input.teamRunId),
          })
        : null,
    }),
    runtimeContext: new CodexAgentRunContext({ workspaceSkills: createTestRunWorkspaceSkills(),
      codexThreadConfig: {
        provider: input.provider ?? null,
        model: null,
        workingDirectory,
        reasoningEffort: null,
        serviceTier: input.serviceTier ?? null,
        approvalPolicy: input.approvalPolicy ?? CodexApprovalPolicy.ON_REQUEST,
        sandbox: input.sandbox ?? "workspace-write",
        baseInstructions: input.baseInstructions ?? null,
        developerInstructions: null,
        appServerConfig: input.appServerConfig ?? null,
        dynamicTools: [],
      },
      threadId: input.threadId ?? null,
    }),
  });

describe("CodexThreadManager", () => {
  it("captures the exact baseInstructions after successful handoff and stages only created evidence", async () => {
    const order: string[] = [];
    const client = {
      request: vi.fn(async (_method: string, params: Record<string, unknown>) => {
        order.push(`handoff:${String(params.baseInstructions)}`);
        return { thread: { id: "thread-system" } };
      }),
    } as unknown as CodexAppServerClient;
    const clientManager = {
      beginAcquire: vi.fn(() => ({ isShared: () => false, acquire: vi.fn(async () => client), release: vi.fn(async () => undefined) })),
    } as unknown as CodexAppServerClientManager;
    const router = { registerThread: vi.fn(() => () => {}) } as unknown as CodexClientThreadRouter;
    const captureService = {
      capture: vi.fn((input) => {
        order.push(`persist:${input.content}`);
        return {
          created: true,
          trace: {
            id: "system-raw", ts: input.suppliedAt, trace_type: "system_instruction",
            content: input.content, source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED",
          },
        };
      }),
    } as SystemInstructionCaptureService;
    const manager = new CodexThreadManager(clientManager, router, captureService);

    const thread = await manager.createThread(createRunContext("run-system", "/tmp/workspace", {
      baseInstructions: " exact Codex instructions ", memoryDir: "/tmp/memory/run-system",
    }), () => undefined);

    expect(order).toEqual([
      "handoff: exact Codex instructions ",
      "persist: exact Codex instructions ",
    ]);
    expect(captureService.capture).toHaveBeenCalledWith(expect.objectContaining({
      memoryDir: "/tmp/memory/run-system",
      content: " exact Codex instructions ",
    }));
    expect(thread.takePendingSystemInstructionCapture()).toEqual(expect.objectContaining({
      id: "system-raw", content: " exact Codex instructions ",
    }));
    expect(thread.takePendingSystemInstructionCapture()).toBeNull();
  });

  it("registers the thread with the shared router before starting the remote thread", async () => {
    let routerRegistered = false;
    const request = vi.fn(async () => {
      expect(routerRegistered).toBe(true);
      return {
        thread: {
          id: "thread-live-1",
        },
      };
    });
    const client = {
      request,
      onNotification: vi.fn(() => () => {}),
      onServerRequest: vi.fn(() => () => {}),
      onClose: vi.fn(() => () => {}),
    } as unknown as CodexAppServerClient;

    const clientManager = testCodexLeaseManager({
      acquireClient: vi.fn(async () => client),
      releaseClient: vi.fn(async () => undefined),
    }) as unknown as CodexAppServerClientManager;
    const clientThreadRouter = {
      registerThread: vi.fn(() => {
        routerRegistered = true;
        return () => {
          routerRegistered = false;
        };
      }),
    } as unknown as CodexClientThreadRouter;

    const manager = new CodexThreadManager(
      clientManager,
      clientThreadRouter,
    );

    const thread = await manager.createThread(createRunContext("run-1", "/tmp/workspace", { serviceTier: "fast" }), () => undefined);

    expect(clientManager.acquireClient).toHaveBeenCalledWith(
      "/tmp/workspace",
    );
    expect(clientThreadRouter.registerThread).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      "thread/start",
      expect.objectContaining({
        cwd: "/tmp/workspace",
        serviceTier: "fast",
      }),
    );
    expect(thread.threadId).toBe("thread-live-1");
    expect(thread.startup.status).toBe("ready");
  });

  it("uses the workspace app-server client boundary for same-workspace standalone agent runs", async () => {
    const sharedClient = {
      request: vi.fn(async () => ({
        thread: { id: `thread-${sharedClient.request.mock.calls.length}` },
      })),
      onNotification: vi.fn(() => () => {}),
      onServerRequest: vi.fn(() => () => {}),
      onClose: vi.fn(() => () => {}),
    } as unknown as CodexAppServerClient;
    const clientManager = testCodexLeaseManager({
      acquireClient: vi.fn(async () => sharedClient),
      releaseClient: vi.fn(async () => undefined),
    }) as unknown as CodexAppServerClientManager;
    const clientThreadRouter = {
      registerThread: vi.fn(() => () => {}),
    } as unknown as CodexClientThreadRouter;
    const manager = new CodexThreadManager(
      clientManager,
      clientThreadRouter,
    );

    const firstThread = await manager.createThread(createRunContext("run-one", "/tmp/workspace"), () => undefined);
    const secondThread = await manager.createThread(createRunContext("run-two", "/tmp/workspace"), () => undefined);

    expect(firstThread.client).toBe(sharedClient);
    expect(secondThread.client).toBe(sharedClient);
    expect(clientManager.acquireClient).toHaveBeenNthCalledWith(1, "/tmp/workspace");
    expect(clientManager.acquireClient).toHaveBeenNthCalledWith(2, "/tmp/workspace");
    expect(clientThreadRouter.registerThread).toHaveBeenCalledTimes(2);
    expect(clientThreadRouter.registerThread).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ client: sharedClient }),
    );
    expect(clientThreadRouter.registerThread).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ client: sharedClient }),
    );
  });

  it("shares the cwd-scoped app-server client for team member runs", async () => {
    const sharedClient = {
      request: vi.fn(async (_method: string, params: { threadId?: string }) => ({
        thread: { id: params.threadId ? "thread-restored" : `thread-${sharedClient.request.mock.calls.length}` },
      })),
      onNotification: vi.fn(() => () => {}),
      onServerRequest: vi.fn(() => () => {}),
      onClose: vi.fn(() => () => {}),
    } as unknown as CodexAppServerClient;
    const clientManager = testCodexLeaseManager({
      acquireClient: vi.fn(async () => sharedClient),
      releaseClient: vi.fn(async () => undefined),
    }) as unknown as CodexAppServerClientManager;
    const clientThreadRouter = {
      registerThread: vi.fn(() => () => {}),
    } as unknown as CodexClientThreadRouter;
    const manager = new CodexThreadManager(
      clientManager,
      clientThreadRouter,
    );

    const firstThread = await manager.createThread(createRunContext("team-run-one", "/tmp/workspace", { teamRunId: "team-1" }), () => undefined);
    const secondThread = await manager.createThread(createRunContext("team-run-two", "/tmp/workspace", { teamRunId: "team-1" }), () => undefined);

    expect(firstThread.client).toBe(sharedClient);
    expect(secondThread.client).toBe(sharedClient);
    expect(clientManager.acquireClient).toHaveBeenCalledWith("/tmp/workspace");
    expect(clientManager.acquireClient).toHaveBeenCalledTimes(2);
    expect(clientThreadRouter.registerThread).toHaveBeenCalledTimes(2);
  });

  it("passes auto-approved access config to Codex thread start and resume", async () => {
    const request = vi.fn(async (method: string) => ({
      thread: {
        id: method === "thread/resume" ? "thread-auto-resumed" : "thread-auto-started",
      },
    }));
    const client = {
      request,
      onNotification: vi.fn(() => () => {}),
      onServerRequest: vi.fn(() => () => {}),
      onClose: vi.fn(() => () => {}),
    } as unknown as CodexAppServerClient;
    const clientManager = testCodexLeaseManager({
      acquireClient: vi.fn(async () => client),
      releaseClient: vi.fn(async () => undefined),
    }) as unknown as CodexAppServerClientManager;
    const clientThreadRouter = {
      registerThread: vi.fn(() => () => {}),
    } as unknown as CodexClientThreadRouter;
    const manager = new CodexThreadManager(
      clientManager,
      clientThreadRouter,
    );
    const autoConfig = {
      autoExecuteTools: true,
      approvalPolicy: CodexApprovalPolicy.NEVER,
      sandbox: "danger-full-access" as const,
    };

    await manager.createThread(createRunContext("run-auto-start", "/tmp/workspace", autoConfig), () => undefined);
    await manager.restoreThread(createRunContext("run-auto-resume", "/tmp/workspace", {
        ...autoConfig,
        threadId: "thread-existing-auto",
      }), () => undefined);

    expect(request).toHaveBeenCalledWith(
      "thread/start",
      expect.objectContaining({
        approvalPolicy: "never",
        sandbox: "danger-full-access",
      }),
    );
    expect(request).toHaveBeenCalledWith(
      "thread/resume",
      expect.objectContaining({
        threadId: "thread-existing-auto",
        approvalPolicy: "never",
        sandbox: "danger-full-access",
      }),
    );
  });

  it("passes serviceTier when resuming a remote Codex thread", async () => {
    const request = vi.fn(async () => ({
      thread: {
        id: "thread-restored-1",
      },
    }));
    const client = {
      request,
      onNotification: vi.fn(() => () => {}),
      onServerRequest: vi.fn(() => () => {}),
      onClose: vi.fn(() => () => {}),
    } as unknown as CodexAppServerClient;
    const clientManager = testCodexLeaseManager({
      acquireClient: vi.fn(async () => client),
      releaseClient: vi.fn(async () => undefined),
    }) as unknown as CodexAppServerClientManager;
    const clientThreadRouter = {
      registerThread: vi.fn(() => () => {}),
    } as unknown as CodexClientThreadRouter;
    const manager = new CodexThreadManager(
      clientManager,
      clientThreadRouter,
    );

    await manager.restoreThread(createRunContext("run-restore", "/tmp/workspace", {
        serviceTier: "fast",
        threadId: "thread-existing",
      }), () => undefined);

    expect(request).toHaveBeenCalledWith(
      "thread/resume",
      expect.objectContaining({
        threadId: "thread-existing",
        serviceTier: "fast",
      }),
    );
  });

  it("passes thread-scoped app-server config to thread start and resume", async () => {
    const request = vi.fn(async (method: string) => ({
      thread: {
        id: method === "thread/resume" ? "thread-resumed-config" : "thread-started-config",
      },
    }));
    const client = {
      request,
      onNotification: vi.fn(() => () => {}),
      onServerRequest: vi.fn(() => () => {}),
      onClose: vi.fn(() => () => {}),
    } as unknown as CodexAppServerClient;
    const clientManager = testCodexLeaseManager({
      acquireClient: vi.fn(async () => client),
      releaseClient: vi.fn(async () => undefined),
    }) as unknown as CodexAppServerClientManager;
    const clientThreadRouter = {
      registerThread: vi.fn(() => () => {}),
    } as unknown as CodexClientThreadRouter;
    const manager = new CodexThreadManager(
      clientManager,
      clientThreadRouter,
    );
    const appServerConfig = {
      mcp_servers: {
        autobyteus_agent_tools: {
          url: "http://127.0.0.1:3000/mcp/agent-tools/session-codex",
          http_headers: {
            Authorization: "Bearer unit-test-agent-tools-token",
          },
          enabled_tools: ["send_message_to"],
          startup_timeout_sec: 5,
        },
      },
    };

    await manager.createThread(createRunContext("run-start-config", "/tmp/workspace", { appServerConfig }), () => undefined);
    await manager.restoreThread(createRunContext("run-resume-config", "/tmp/workspace", {
        threadId: "thread-existing-config",
        appServerConfig,
      }), () => undefined);

    expect(request).toHaveBeenCalledWith(
      "thread/start",
      expect.objectContaining({
        config: appServerConfig,
      }),
    );
    expect(request).toHaveBeenCalledWith(
      "thread/resume",
      expect.objectContaining({
        threadId: "thread-existing-config",
        config: appServerConfig,
      }),
    );
  });

  it("surfaces a known-thread resume failure without starting a replacement thread", async () => {
    const request = vi.fn(async (method: string) => {
      if (method === "thread/resume") throw new Error("known thread unavailable");
      return { thread: { id: "replacement-must-not-start" } };
    });
    const client = {
      request,
      onNotification: vi.fn(() => () => {}),
      onServerRequest: vi.fn(() => () => {}),
      onClose: vi.fn(() => () => {}),
    } as unknown as CodexAppServerClient;
    const releaseClient = vi.fn(async () => undefined);
    const manager = new CodexThreadManager(
      testCodexLeaseManager({
        acquireClient: vi.fn(async () => client),
        releaseClient,
      }) as unknown as CodexAppServerClientManager,
      { registerThread: vi.fn(() => () => {}) } as unknown as CodexClientThreadRouter,
    );

    const context = createRunContext("run-known-resume", "/tmp/workspace", { threadId: "thread-known" });
    await expect(manager.restoreThread(context, () => undefined)).rejects.toThrow("known thread unavailable");
    expect(releaseClient).not.toHaveBeenCalled(); // exact preparation authority is retained
    await manager.releasePreparation(context);
    await manager.releasePreparation(context); // successful physical cleanup is idempotent

    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenNthCalledWith(1, "thread/unsubscribe", { threadId: "thread-known" });
    expect(request).toHaveBeenCalledWith(
      "thread/resume",
      expect.objectContaining({ threadId: "thread-known" }),
    );
    expect(request).not.toHaveBeenCalledWith("thread/start", expect.anything());
    expect(releaseClient).toHaveBeenCalledWith("/tmp/workspace");
  });

  describe("resuming with a provider on a shared app-server (DEC-039)", () => {
    const key = (keyId: string, pass = "rp_run") => codexConversationProvider({
      keyId, pass, baseUrl: "http://127.0.0.1:5000/relay/openai", relayCredentialKind: "apiKey",
    })!;
    const sharedProcess = (answer: string | Error) => {
      const request = vi.fn(async (method: string, params: Record<string, unknown>) => {
        if (method === "thread/unsubscribe") return { status: "unsubscribed" };
        if (method === "thread/resume" && answer instanceof Error) throw answer;
        return { thread: { id: params.threadId ?? "still-running" }, modelProvider: answer };
      });
      const client = { request } as unknown as CodexAppServerClient;
      const manager = new CodexThreadManager(
        testCodexLeaseManager({ acquireClient: vi.fn(async () => client), releaseClient: vi.fn(async () => undefined) }) as unknown as CodexAppServerClientManager,
        { registerThread: vi.fn(() => () => {}) } as unknown as CodexClientThreadRouter,
      );
      return { manager, request };
    };

    it("resumes with a fresh pass for the same key and sends it again when tools change", async () => {
      const provider = key("111111111111", "rp_fresh");
      const { manager, request } = sharedProcess(provider.name);
      const other = createRunContext("other", "/tmp/workspace", { provider: key("222222222222", "rp_other") });
      const run = createRunContext("run", "/tmp/workspace", { threadId: "saved", provider });
      await manager.createThread(other, () => undefined);
      await manager.restoreThread(run, () => undefined);
      await manager.reopenThread(run, { "mcp_servers.tool": { command: "synthetic" } });
      expect(request.mock.calls.map(([method]) => method)).toEqual([
        "thread/start", "thread/unsubscribe", "thread/resume", "thread/unsubscribe", "thread/resume",
      ]);
      for (const [, params] of request.mock.calls.filter(([method]) => method === "thread/resume")) {
        expect(params).toMatchObject({
          threadId: "saved", modelProvider: provider.name,
          config: { [`model_providers.${provider.name}`]: {
            experimental_bearer_token: "rp_fresh", base_url: "http://127.0.0.1:5000/relay/openai/v1",
          } },
        });
        expect(JSON.stringify(params)).not.toContain("rp_other");
      }
      expect(request.mock.calls.at(-1)?.[1].config).toMatchObject({ "mcp_servers.tool": { command: "synthetic" } });
      await manager.releasePreparation(run);
      await manager.releasePreparation(other);
    });

    it.each([
      ["key to sign-in: the old provider remains", null, key("111111111111").name],
      ["another key: provider change refused", key("222222222222"), new CodexAppServerRpcError("refused", "Cannot change this thread's model provider")],
      ["sign-in to key: provider not configured", key("111111111111"), new CodexAppServerRpcError("refused", null, "modelProviderNotConfigured")],
      ["another key: unexpected successful answer", key("222222222222"), key("111111111111").name],
    ] as const)("requests session renewal before a turn: %s", async (_label, provider, answer) => {
      const { manager, request } = sharedProcess(answer);
      const run = createRunContext("run", "/tmp/workspace", { threadId: "saved", provider });
      await expect(manager.restoreThread(run, () => undefined)).rejects.toBeInstanceOf(SavedRuntimeSessionMissingError);
      expect(request.mock.calls.map(([method]) => method)).toEqual(["thread/unsubscribe", "thread/resume"]);
      await manager.releasePreparation(run);
    });
  });

  // autobyteus-599 (REQ-002, AC-002, AC-003): a lost runtime session is Codex's own answer for exactly this thread (PRB-003).
  describe("a resume of a thread Codex has no rollout for", () => {
    const managerAnswering = (resumeError: unknown) => {
      const request = vi.fn(async (method: string) => {
        if (method === "thread/resume") throw resumeError;
        return { thread: { id: "replacement-must-not-start" } };
      });
      const client = { request, onNotification: vi.fn(() => () => {}), onServerRequest: vi.fn(() => () => {}), onClose: vi.fn(() => () => {}) } as unknown as CodexAppServerClient;
      const manager = new CodexThreadManager(
        testCodexLeaseManager({ acquireClient: vi.fn(async () => client), releaseClient: vi.fn(async () => undefined) }) as unknown as CodexAppServerClientManager,
        { registerThread: vi.fn(() => () => {}) } as unknown as CodexClientThreadRouter,
      );
      return { manager, request };
    };
    const rpc = (code: number, message: string) => new CodexAppServerRpcError(`Codex app server RPC error ${code}: ${message}`, message);

    it("is a lost runtime session: the typed error with the thread, and no replacement thread", async () => {
      const { manager, request } = managerAnswering(rpc(-32600, "no rollout found for thread id thread-gone"));
      const error = await manager.restoreThread(createRunContext("run-lost", "/tmp/workspace", { threadId: "thread-gone" }), () => undefined)
        .catch((cause: unknown) => cause);
      expect(error).toBeInstanceOf(SavedRuntimeSessionMissingError);
      expect(error).toMatchObject({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, platformAgentRunId: "thread-gone" });
      expect(request).not.toHaveBeenCalledWith("thread/start", expect.anything());
    });

    it.each([
      ["the same answer for another thread", rpc(-32600, "no rollout found for thread id thread-other")],
      ["an auth error", rpc(-32001, "unauthorized: please sign in")],
      ["a network error", new Error("connect ECONNREFUSED 127.0.0.1:443")],
      ["a plain error with the same words", new Error("no rollout found for thread id thread-gone")],
    ])("is not a lost session for %s: the original error", async (_label, resumeError) => {
      const { manager } = managerAnswering(resumeError);
      const error = await manager.restoreThread(createRunContext("run-not-lost", "/tmp/workspace", { threadId: "thread-gone" }), () => undefined)
        .catch((cause: unknown) => cause);
      expect(error).toBe(resumeError);
    });
  });

  it("writes one summary per pending rejection account when the thread is released (AC-005)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const client = {
        request: vi.fn(async () => ({ thread: { id: "thread-release-1" } })),
        onNotification: vi.fn(() => () => {}),
        onServerRequest: vi.fn(() => () => {}),
        onClose: vi.fn(() => () => {}),
      } as unknown as CodexAppServerClient;
      const manager = new CodexThreadManager(
        testCodexLeaseManager({
          acquireClient: vi.fn(async () => client),
          releaseClient: vi.fn(async () => undefined),
        }) as unknown as CodexAppServerClientManager,
        { registerThread: vi.fn(() => () => {}) } as unknown as CodexClientThreadRouter,
      );
      const summaries = () =>
        warn.mock.calls
          .filter((call) => call[0] === "[CodexSegmentTurnAdmissionRejectedSummary]")
          .map((call) => call[1]);

      const pendingContext = createRunContext("run-release-pending", "/tmp/workspace");
      const pendingThread = await manager.createThread(pendingContext, () => undefined);
      for (let index = 0; index < 6; index += 1) {
        pendingThread.handleAppServerNotification("item/completed", {
          turnId: "turn-t", item: { type: "commandExecution", id: "cmd-1" },
        });
      }
      pendingThread.handleAppServerNotification("item/agentMessage/delta", { itemId: "m-1", delta: "x" });
      pendingThread.handleAppServerNotification("item/agentMessage/delta", { itemId: "m-1", delta: "x" });
      expect(summaries()).toEqual([]);

      await manager.releasePreparation(pendingContext);

      expect(summaries()).toEqual([
        { runtimeKind: RuntimeKind.CODEX_APP_SERVER, runId: "run-release-pending", turnId: "turn-t", count: 5 },
        { runtimeKind: RuntimeKind.CODEX_APP_SERVER, runId: "run-release-pending", turnId: null, count: 1 },
      ]);

      const quietContext = createRunContext("run-release-quiet", "/tmp/workspace");
      const quietThread = await manager.createThread(quietContext, () => undefined);
      quietThread.handleAppServerNotification("item/completed", {
        turnId: "turn-q", item: { type: "commandExecution", id: "cmd-q" },
      });
      await manager.releasePreparation(quietContext);

      expect(summaries()).toHaveLength(2);
    } finally {
      warn.mockRestore();
    }
  });
});
