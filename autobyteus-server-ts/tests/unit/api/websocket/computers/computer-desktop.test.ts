/**
 * autobyteus-739 data-contract §2.1 (DS-005): `/ws/computer-desktop` behind the node access gate. The query (exactly
 * one computerId and mode), a computer that is not ready (4404), the node's one viewer count shared with the node
 * desktop (4429 with this route's reason), and Control input reported as the computer's use.
 */
import { EventEmitter } from "node:events";
import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";

import { parseComputerDesktopStreamQuery, registerComputerDesktopWebsocket } from "../../../../../src/api/websocket/computer-desktop.js";
import { registerNodeDesktopWebsocket } from "../../../../../src/api/websocket/node-desktop.js";
import { admitRequest, setWebSocketRefusal } from "../../../../../src/api/security/node-access-gate.js";
import { OpenSocketRegistry } from "../../../../../src/api/security/open-socket-registry.js";
import { DesktopStream } from "../../../../../src/desktop-streams/desktop-stream.js";
import { DesktopViewers } from "../../../../../src/desktop-streams/desktop-viewers.js";
import { NODE_ACCESS_REFUSALS } from "../../../../../src/node-access/domain/node-access-refusal.js";

type Handler = (socket: unknown, request: { url: string; raw: object }) => void;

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

const routes = async (computers: { desktopTarget: ReturnType<typeof vi.fn>; noteControlInput: ReturnType<typeof vi.fn> }) => {
  const handlers = new Map<string, Handler>();
  const viewers = new DesktopViewers();
  await registerComputerDesktopWebsocket(fakeApp(handlers), { viewers, computers: computers as unknown as Parameters<typeof registerComputerDesktopWebsocket>[1]["computers"] });
  await registerNodeDesktopWebsocket(fakeApp(handlers), { viewers, resolveTarget: () => ({ host: "127.0.0.1", port: 5900 }) });
  return { computer: handlers.get("/ws/computer-desktop")!, node: handlers.get("/ws/node-desktop")! };
};

const admitted = (url: string) => {
  const request = { url, raw: {} };
  admitRequest(request as never, { kind: "owner", credentialId: "launch" }, new OpenSocketRegistry());
  return request;
};

const computersWith = (target: { host: string; port: number } | null) => ({
  desktopTarget: vi.fn(async () => target),
  noteControlInput: vi.fn(),
});

const settle = () => new Promise((resolve) => setImmediate(resolve));

afterEach(() => { vi.restoreAllMocks(); });

describe("/ws/computer-desktop route (behind the node access gate)", () => {
  it("a refused upgrade is closed with the gate's code before the route reads anything", async () => {
    const computers = computersWith({ host: "127.0.0.1", port: 47_581 });
    const socket = new FakeSocket();
    const request = { url: "/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=view&access_token=mra_x", raw: {} };
    setWebSocketRefusal(request as never, NODE_ACCESS_REFUSALS.phoneRouteRefused);
    (await routes(computers)).computer(socket, request);
    expect(socket.close).toHaveBeenCalledWith(4403, "PHONE_ACCESS_ROUTE_REFUSED");
    expect(computers.desktopTarget).not.toHaveBeenCalled();
  });

  it("validates the query before it looks the computer up", async () => {
    const computers = computersWith({ host: "127.0.0.1", port: 47_581 });
    const socket = new FakeSocket();
    (await routes(computers)).computer(socket, admitted("/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=view&port=5901"));
    expect(socket.close).toHaveBeenCalledWith(4400, "COMPUTER_DESKTOP_INVALID_REQUEST");
    expect(computers.desktopTarget).not.toHaveBeenCalled();
  });

  it("closes 4404 for a computer that is unknown, not ready or removed", async () => {
    const computers = computersWith(null);
    const socket = new FakeSocket();
    (await routes(computers)).computer(socket, admitted("/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=view"));
    await settle();
    expect(computers.desktopTarget).toHaveBeenCalledWith("cmp_0a1b2c3d4e");
    expect(socket.close).toHaveBeenCalledWith(4404, "COMPUTER_DESKTOP_UNAVAILABLE");
  });

  it("opens nothing for a viewer that left while the computer was looked up", async () => {
    const start = vi.spyOn(DesktopStream.prototype, "start").mockImplementation(() => undefined);
    const computers = computersWith({ host: "127.0.0.1", port: 47_581 });
    const socket = new FakeSocket();
    (await routes(computers)).computer(socket, admitted("/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=view"));
    socket.emit("close");
    await settle();
    expect(start).not.toHaveBeenCalled();
    expect(socket.close).not.toHaveBeenCalled();
  });

  it("counts its streams with the node desktop's: the fifth of either is refused with its own route's reason", async () => {
    const start = vi.spyOn(DesktopStream.prototype, "start").mockImplementation(() => undefined);
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const computers = computersWith({ host: "127.0.0.1", port: 47_581 });
    const { computer, node } = await routes(computers);
    for (let index = 0; index < 2; index += 1) computer(new FakeSocket(), admitted("/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=control"));
    for (let index = 0; index < 2; index += 1) node(new FakeSocket(), admitted("/ws/node-desktop?mode=view"));
    await settle();
    expect(start).toHaveBeenCalledTimes(4);
    const fifthComputer = new FakeSocket();
    computer(fifthComputer, admitted("/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=view"));
    await settle();
    expect(fifthComputer.close).toHaveBeenCalledWith(4429, "COMPUTER_DESKTOP_TOO_MANY_VIEWERS");
    const fifthNode = new FakeSocket();
    node(fifthNode, admitted("/ws/node-desktop?mode=view"));
    expect(fifthNode.close).toHaveBeenCalledWith(4429, "NODE_DESKTOP_TOO_MANY_VIEWERS");
  });

  it("starts a stream to the computer's screen that reports Control input as the computer's use", async () => {
    let options: ConstructorParameters<typeof DesktopStream>[0] | null = null;
    vi.spyOn(DesktopStream.prototype, "start").mockImplementation(function (this: DesktopStream) {
      options = (this as unknown as { options: ConstructorParameters<typeof DesktopStream>[0] }).options;
    });
    const computers = computersWith({ host: "127.0.0.1", port: 47_581 });
    (await routes(computers)).computer(new FakeSocket(), admitted("/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=control"));
    await settle();
    expect(options).toMatchObject({
      target: { host: "127.0.0.1", port: 47_581 }, mode: "control", viewerKind: "owner", logLabel: "computer-desktop",
      logFields: { computerId: "cmp_0a1b2c3d4e" },
      closes: { viewerProtocol: { code: 4400, reason: "COMPUTER_DESKTOP_VIEWER_PROTOCOL" }, disconnected: { code: 4502, reason: "COMPUTER_DESKTOP_DISCONNECTED" } },
    });
    options!.onInput!();
    expect(computers.noteControlInput).toHaveBeenCalledWith("cmp_0a1b2c3d4e");
  });
});

describe("parseComputerDesktopStreamQuery", () => {
  it("accepts exactly one computerId and mode, and at most one access token", () => {
    expect(parseComputerDesktopStreamQuery("/ws/computer-desktop?computerId=cmp_1&mode=view"))
      .toEqual({ mode: "view", subject: { computerId: "cmp_1" } });
    expect(parseComputerDesktopStreamQuery("/ws/computer-desktop?mode=control&access_token=mra_x&computerId=cmp_1"))
      .toEqual({ mode: "control", subject: { computerId: "cmp_1" } });
  });

  it("refuses a missing, empty or repeated computerId or mode, and any other key", () => {
    for (const query of ["?mode=view", "?computerId=&mode=view", "?computerId=a&computerId=b&mode=view", "?computerId=a",
      "?computerId=a&mode=edit", "?computerId=a&mode=view&host=127.0.0.1", "?computerId=a&mode=view&access_token=x&access_token=y"]) {
      expect(parseComputerDesktopStreamQuery(`/ws/computer-desktop${query}`), query).toBeNull();
    }
  });
});
