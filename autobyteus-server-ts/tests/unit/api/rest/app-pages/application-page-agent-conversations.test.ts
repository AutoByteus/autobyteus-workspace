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
});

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
      agentConversations: service as never,
    });
    await app.ready();
    expect((await app.inject({ method: "GET", url: "/_autobyteus/agent-conversations/b1" })).json()).toEqual(PAGE);
    expect(service.read).toHaveBeenCalledWith("app-a", { bindingId: "b1", memberAddress: null }, { before: null });
    expect((await app.inject({ method: "POST", url: "/_autobyteus/agent-conversations/b1/interrupt?member=%2Flead" })).statusCode).toBe(200);
    expect(service.interrupt).toHaveBeenCalledWith("app-a", { bindingId: "b1", memberAddress: "/lead" });
  });
});
