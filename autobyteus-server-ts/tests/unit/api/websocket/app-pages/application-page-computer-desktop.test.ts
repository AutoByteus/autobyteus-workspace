/**
 * autobyteus-752 C3, DS-002, UC-009: an application page's desktop stream of one of its computers,
 * `/ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop`, behind the node access gate and the
 * page token hook. The query (only `mode` and the gate's token), the application's ready computer only (4404 alike for
 * unknown, not ready, removed and another application's), one viewer count with the node desktop and Studio's
 * computer screens, Control input as use, the shared close codes.
 */
import { EventEmitter } from "node:events";
import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";

import { registerApplicationPageComputerDesktopWebsocket } from "../../../../../src/api/websocket/application-page-computer-desktop.js";
import { registerComputerDesktopWebsocket } from "../../../../../src/api/websocket/computer-desktop.js";
import { admitRequest, setWebSocketRefusal } from "../../../../../src/api/security/node-access-gate.js";
import { OpenSocketRegistry } from "../../../../../src/api/security/open-socket-registry.js";
import { DesktopStream } from "../../../../../src/desktop-streams/desktop-stream.js";
import { DesktopViewers } from "../../../../../src/desktop-streams/desktop-viewers.js";
import { NODE_ACCESS_REFUSALS } from "../../../../../src/node-access/domain/node-access-refusal.js";

type Request = { url: string; raw: object; params: Record<string, string> };
type Handler = (socket: unknown, request: Request) => void;

const ROUTE = "/ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop";
const APP = "pkg::app-a";
const TOKEN = "t".repeat(43);

class FakeSocket extends EventEmitter {
  bufferedAmount = 0;
  close = vi.fn();
  send = vi.fn();
  pause = vi.fn();
  resume = vi.fn();
}

const fakeApp = (handlers: Map<string, Handler>) => ({
  get: (path: string, _options: unknown, route: Handler) => { handlers.set(path, route); },
  addHook: () => undefined,
}) as unknown as FastifyInstance;

const desktopWith = (target: { host: string; port: number } | null) => {
  const noteControlInput = vi.fn();
  return {
    noteControlInput,
    desktopOf: vi.fn(async (_applicationId: string, _computerId: string) => (target ? { target, noteControlInput } : null)),
  };
};

const routes = async (computers: ReturnType<typeof desktopWith>, lifecycle = { awaitReady: async () => undefined }) => {
  const handlers = new Map<string, Handler>();
  const viewers = new DesktopViewers();
  await registerApplicationPageComputerDesktopWebsocket(fakeApp(handlers), { viewers, computers, lifecycle: lifecycle as never });
  await registerComputerDesktopWebsocket(fakeApp(handlers), {
    viewers, computers: { desktopTarget: async () => ({ host: "127.0.0.1", port: 47_600 }), noteControlInput: () => undefined },
  });
  return { page: handlers.get(ROUTE)!, studio: handlers.get("/ws/computer-desktop")! };
};

const pageRequest = (query: string, computerId = "cmp_0a1b2c3d4e"): Request => {
  const request = {
    url: `/ws/application-pages/${encodeURIComponent(APP)}/${TOKEN}/computers/${computerId}/desktop${query}`,
    raw: {},
    params: { applicationId: APP, pageToken: TOKEN, computerId },
  };
  admitRequest(request as never, { kind: "owner", credentialId: "launch" }, new OpenSocketRegistry());
  return request;
};

const settle = () => new Promise((resolve) => setImmediate(resolve));

afterEach(() => { vi.restoreAllMocks(); });

describe("an application page's computer desktop stream", () => {
  it("a refused upgrade (a revoked phone's page pass) is closed with the gate's code before the route reads anything", async () => {
    const computers = desktopWith({ host: "127.0.0.1", port: 47_581 });
    const socket = new FakeSocket();
    const request = { url: `/ws/application-pages/a/${TOKEN}/computers/cmp_1/desktop?mode=view`, raw: {}, params: { applicationId: APP, pageToken: TOKEN, computerId: "cmp_1" } };
    setWebSocketRefusal(request as never, NODE_ACCESS_REFUSALS.deviceRevoked);
    (await routes(computers)).page(socket, request);
    expect(socket.close).toHaveBeenCalledWith(4403, "REMOTE_ACCESS_DEVICE_REVOKED");
    expect(computers.desktopOf).not.toHaveBeenCalled();
  });

  it("validates the query (only mode and the gate's token) before it looks the computer up", async () => {
    const computers = desktopWith({ host: "127.0.0.1", port: 47_581 });
    const { page } = await routes(computers);
    for (const query of ["?mode=view&computerId=cmp_other", "?mode=view&port=5901", "?mode=edit", "", "?mode=view&mode=control"]) {
      const socket = new FakeSocket();
      page(socket, pageRequest(query));
      expect(socket.close, query).toHaveBeenCalledWith(4400, "COMPUTER_DESKTOP_INVALID_REQUEST");
    }
    expect(computers.desktopOf).not.toHaveBeenCalled();
  });

  it("asks for the path's application's computer, after the platform is ready; 4404 when it is not this application's (or unknown, not ready, removed) or the lookup fails", async () => {
    let ready!: () => void;
    const lifecycle = { awaitReady: () => new Promise<void>((resolve) => { ready = resolve; }) };
    const computers = desktopWith(null);
    const socket = new FakeSocket();
    (await routes(computers, lifecycle as never)).page(socket, pageRequest("?mode=view&access_token=mra_x"));
    await settle();
    expect(computers.desktopOf).not.toHaveBeenCalled();
    ready();
    await settle();
    expect(computers.desktopOf).toHaveBeenCalledExactlyOnceWith(APP, "cmp_0a1b2c3d4e");
    expect(socket.close).toHaveBeenCalledWith(4404, "COMPUTER_DESKTOP_UNAVAILABLE");

    computers.desktopOf.mockRejectedValueOnce(new Error("lookup failed"));
    const failed = new FakeSocket();
    (await routes(computers)).page(failed, pageRequest("?mode=view"));
    await settle();
    expect(failed.close).toHaveBeenCalledWith(4404, "COMPUTER_DESKTOP_UNAVAILABLE");
  });

  it("counts its streams with Studio's computer screens: the fifth is refused 4429", async () => {
    const start = vi.spyOn(DesktopStream.prototype, "start").mockImplementation(() => undefined);
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const { page, studio } = await routes(desktopWith({ host: "127.0.0.1", port: 47_581 }));
    for (let index = 0; index < 2; index += 1) page(new FakeSocket(), pageRequest("?mode=view"));
    for (let index = 0; index < 2; index += 1) {
      const request = { url: "/ws/computer-desktop?computerId=cmp_1&mode=view", raw: {}, params: {} };
      admitRequest(request as never, { kind: "owner", credentialId: "launch" }, new OpenSocketRegistry());
      studio(new FakeSocket(), request);
    }
    await settle();
    expect(start).toHaveBeenCalledTimes(4);
    const fifth = new FakeSocket();
    page(fifth, pageRequest("?mode=control"));
    await settle();
    expect(fifth.close).toHaveBeenCalledWith(4429, "COMPUTER_DESKTOP_TOO_MANY_VIEWERS");
  });

  it("starts a stream to the computer's screen with the shared closes, its log label and fields (no page token), Control input as use", async () => {
    let options: ConstructorParameters<typeof DesktopStream>[0] | null = null;
    vi.spyOn(DesktopStream.prototype, "start").mockImplementation(function (this: DesktopStream) {
      options = (this as unknown as { options: ConstructorParameters<typeof DesktopStream>[0] }).options;
    });
    const computers = desktopWith({ host: "127.0.0.1", port: 47_581 });
    (await routes(computers)).page(new FakeSocket(), pageRequest("?mode=control"));
    await settle();
    expect(options).toMatchObject({
      target: { host: "127.0.0.1", port: 47_581 }, mode: "control", viewerKind: "owner", logLabel: "application-computer-desktop",
      logFields: { applicationId: APP, computerId: "cmp_0a1b2c3d4e" },
      closes: { viewerProtocol: { code: 4400, reason: "COMPUTER_DESKTOP_VIEWER_PROTOCOL" }, disconnected: { code: 4502, reason: "COMPUTER_DESKTOP_DISCONNECTED" } },
    });
    expect(JSON.stringify(options!.logFields)).not.toContain(TOKEN);
    options!.onInput!();
    expect(computers.noteControlInput).toHaveBeenCalledOnce();
  });

  it("opens nothing for a viewer that left while the computer was looked up", async () => {
    const start = vi.spyOn(DesktopStream.prototype, "start").mockImplementation(() => undefined);
    const socket = new FakeSocket();
    (await routes(desktopWith({ host: "127.0.0.1", port: 47_581 }))).page(socket, pageRequest("?mode=view"));
    socket.emit("close");
    await settle();
    expect(start).not.toHaveBeenCalled();
    expect(socket.close).not.toHaveBeenCalled();
  });
});
