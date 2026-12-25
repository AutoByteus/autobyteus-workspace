import fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApplicationAgentTargetError } from "@autobyteus/application-sdk-contracts";
import { registerApplicationPageAgentConversationRoutes } from "../../../../../src/api/rest/application-page-agent-conversations.js";
import { registerStandaloneApplicationRest } from "../../../../../src/standalone-application-host/api/register-standalone-application-rest.js";
import { ApplicationAgentTargetAuthorizationError } from "../../../../../src/application-orchestration/services/application-agent-target-authorization-service.js";
import { ApplicationUnavailableError } from "../../../../../src/application-orchestration/services/application-availability-service.js";
import { HistoryCursorExpiredError } from "../../../../../src/run-history/projection/history-window.js";

const PAGE = { applicationId: "app-a", entries: [], earlier: null, working: false, ended: true };

const conversations = () => ({
  read: vi.fn(async () => PAGE),
  reopen: vi.fn(async () => ({ status: "ATTACHED" as const })),
  interrupt: vi.fn(async () => undefined),
  readWithSwitching: vi.fn(async () => ({ ...PAGE, version: 2, model: null })),
  switchOptions: vi.fn(async () => ({ models: [], suggested: null })),
  switchModel: vi.fn(async () => ({ outcome: "SWITCHED" as const, reason: null })),
  continueTurn: vi.fn(async () => ({ outcome: "ACCEPTED" as const, reason: null })),
});

const CHANGE = { from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" },
  to: { runtimeKind: "autobyteus", llmModelIdentifier: "qwen3", llmConfig: null }, turnId: "t1" };

describe("application page agent conversation routes (autobyteus-789 DS-F3)", () => {
  let app: FastifyInstance | null = null;
  afterEach(async () => { await app?.close(); app = null; });

  const studio = async (service: ReturnType<typeof conversations>) => {
    app = fastify();
    await app.register(async (rest) => registerApplicationPageAgentConversationRoutes(rest, {
      conversations: service as never, lifecycle: { awaitReady: async () => undefined } as never,
    }), { prefix: "/rest" });
    await app.ready();
    return app;
  };

  it("reads a page with its member and cursor, and forwards reopen and interrupt", async () => {
    const service = conversations();
    const server = await studio(service);
    const base = "/rest/application-pages/app-a/token/agent-conversations/b1";
    const read = await server.inject({ method: "GET", url: `${base}?member=%2Flead&before=c1` });
    expect(read.statusCode).toBe(200);
    expect(read.json()).toEqual(PAGE);
    expect(service.read).toHaveBeenCalledWith("app-a", { bindingId: "b1", memberAddress: "/lead" }, { before: "c1" });
    expect((await server.inject({ method: "POST", url: `${base}/reopen` })).json()).toEqual({ status: "ATTACHED" });
    expect(service.reopen).toHaveBeenCalledWith("app-a", { bindingId: "b1", memberAddress: null });
    expect((await server.inject({ method: "POST", url: `${base}/interrupt` })).json()).toEqual({});
    expect(service.interrupt).toHaveBeenCalledWith("app-a", { bindingId: "b1", memberAddress: null });
  });

  it.each(["/rest/application-pages/app-a/token/agent-conversations/b1", "/_autobyteus/agent-conversations/b1"])(
    "answers the switching read, the options, the switch and the Continue at %s (autobyteus-844)", async (base) => {
      const service = conversations();
      let server: FastifyInstance;
      if (base.startsWith("/rest")) server = await studio(service);
      else {
        app = fastify();
        await registerStandaloneApplicationRest(app, {
          selection: { applicationId: "app-a" } as never,
          lifecycle: { getState: () => "ready", getFailure: () => null, awaitReady: async () => undefined } as never,
          gateway: {} as never, computers: {} as never, requiredExtensions: {} as never, agentConversations: service as never,
        });
        await app.ready();
        server = app;
      }
      const address = { bindingId: "b1", memberAddress: "/lead" };

      expect((await server.inject({ method: "GET", url: `${base}?member=%2Flead&version=2&before=c1` })).json()).toMatchObject({ version: 2 });
      expect(service.readWithSwitching).toHaveBeenCalledWith("app-a", address, { before: "c1" });
      expect(service.read).not.toHaveBeenCalled();

      expect((await server.inject({ method: "GET", url: `${base}/switch-options?member=%2Flead&turn=t1` })).json())
        .toEqual({ models: [], suggested: null });
      expect(service.switchOptions).toHaveBeenLastCalledWith("app-a", address, "t1");
      await server.inject({ method: "GET", url: `${base}/switch-options` });
      expect(service.switchOptions).toHaveBeenLastCalledWith("app-a", { bindingId: "b1", memberAddress: null }, null);

      expect((await server.inject({ method: "POST", url: `${base}/model?member=%2Flead`, payload: CHANGE })).json())
        .toEqual({ outcome: "SWITCHED", reason: null });
      expect(service.switchModel).toHaveBeenCalledWith("app-a", address, CHANGE);
      expect((await server.inject({ method: "POST", url: `${base}/continue?member=%2Flead`, payload: { turnId: "t1" } })).json())
        .toEqual({ outcome: "ACCEPTED", reason: null });
      expect(service.continueTurn).toHaveBeenCalledWith("app-a", address, "t1");
    });

  it.each([
    [new ApplicationAgentTargetError("RUN_NOT_RESTORED", "Codex isn't signed in."), "RUN_NOT_RESTORED", "Codex isn't signed in."],
    [new ApplicationAgentTargetAuthorizationError("TARGET_NOT_AVAILABLE"), "TARGET_NOT_AVAILABLE", "The application agent target is not available."],
    [new HistoryCursorExpiredError(), "HISTORY_PAGE_EXPIRED", new HistoryCursorExpiredError().message],
    [new ApplicationUnavailableError("app-a", "QUARANTINED", "updating"), "APPLICATION_NOT_AVAILABLE", null],
  ])("answers a refusal 409 with its code and text (%s)", async (error, code, message) => {
    const service = conversations();
    service.reopen.mockRejectedValueOnce(error);
    const server = await studio(service);
    const response = await server.inject({ method: "POST", url: "/rest/application-pages/app-a/token/agent-conversations/b1/reopen" });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject(message === null ? { code } : { code, message });
  });

  it("answers any other failure 500 without a code", async () => {
    const service = conversations();
    service.read.mockRejectedValueOnce(new Error("disk read failed"));
    const server = await studio(service);
    const response = await server.inject({ method: "GET", url: "/rest/application-pages/app-a/token/agent-conversations/b1" });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ code: null, message: "disk read failed" });
  });

  it("the standalone host answers the same routes for its one application", async () => {
    const service = conversations();
    app = fastify();
    await registerStandaloneApplicationRest(app, {
      selection: { applicationId: "app-a" } as never,
      lifecycle: { getState: () => "ready", getFailure: () => null, awaitReady: async () => undefined } as never,
      gateway: {} as never,
      computers: {} as never,
      requiredExtensions: {} as never,
      agentConversations: service as never,
    });
    await app.ready();
    expect((await app.inject({ method: "GET", url: "/_autobyteus/agent-conversations/b1" })).json()).toEqual(PAGE);
    expect(service.read).toHaveBeenCalledWith("app-a", { bindingId: "b1", memberAddress: null }, { before: null });
    expect((await app.inject({ method: "POST", url: "/_autobyteus/agent-conversations/b1/interrupt?member=%2Flead" })).statusCode).toBe(200);
    expect(service.interrupt).toHaveBeenCalledWith("app-a", { bindingId: "b1", memberAddress: "/lead" });
  });
});
