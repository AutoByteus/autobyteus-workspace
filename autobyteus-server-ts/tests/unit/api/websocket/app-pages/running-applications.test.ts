import { EventEmitter } from "node:events";
import type { FastifyInstance } from "fastify";
import { describe, expect, it, vi } from "vitest";

import { registerRunningApplicationsWebsocket } from "../../../../../src/api/websocket/running-applications.js";
import { admitRequest, setWebSocketRefusal } from "../../../../../src/api/security/node-access-gate.js";
import { OpenSocketRegistry } from "../../../../../src/api/security/open-socket-registry.js";
import { NODE_ACCESS_REFUSALS } from "../../../../../src/node-access/domain/node-access-refusal.js";
import type { RunningApplicationsMessage } from "../../../../../src/application-orchestration/services/running-applications-feed.js";

type Handler = (socket: unknown, request: { url: string; raw: object }) => void;

class FakeSocket extends EventEmitter {
  close = vi.fn();
  send = vi.fn();
}

const MESSAGE: RunningApplicationsMessage = {
  type: "RUNNING_APPLICATIONS",
  payload: { applications: [{ applicationId: "app", state: "RUNNING", workingAgentCount: 1, agentActivityRevision: 0 }], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId: "node-1" },
};

const routeHandler = async (feed: { subscribe: (listener: (message: RunningApplicationsMessage) => void) => () => void }) => {
  let path: string | null = null;
  let handler: Handler | null = null;
  const app = {
    get: (route: string, _options: unknown, routeHandler: Handler) => { path = route; handler = routeHandler; },
    addHook: () => undefined,
  };
  await registerRunningApplicationsWebsocket(app as unknown as FastifyInstance, feed);
  return { path, handler: handler! };
};

const admitted = () => {
  const request = { url: "/ws/applications/running", raw: {} };
  admitRequest(request as never, { kind: "owner", credentialId: "launch" }, new OpenSocketRegistry());
  return request;
};

describe("/ws/applications/running route (record F, autobyteus-732)", () => {
  it("sends the feed's messages as JSON and unsubscribes when the socket closes", async () => {
    const unsubscribe = vi.fn();
    let push: ((message: RunningApplicationsMessage) => void) | null = null;
    const { path, handler } = await routeHandler({
      subscribe: (listener) => { push = listener; listener(MESSAGE); return unsubscribe; },
    });
    const socket = new FakeSocket();
    handler(socket, admitted());

    expect(path).toBe("/ws/applications/running");
    expect(socket.send).toHaveBeenCalledWith(JSON.stringify(MESSAGE));
    push!({ ...MESSAGE, payload: { applications: [], stoppedApplicationIds: ["app"], installedApplicationsRevision: 0, nodeInstanceId: "node-1" } });
    expect(JSON.parse(socket.send.mock.calls[1]![0] as string).payload.stoppedApplicationIds).toEqual(["app"]);

    socket.emit("close");
    expect(unsubscribe).toHaveBeenCalled();
  });

  it("closes a refused upgrade with the gate's code before it subscribes", async () => {
    const subscribe = vi.fn(() => () => undefined);
    const { handler } = await routeHandler({ subscribe });
    const socket = new FakeSocket();
    const request = { url: "/ws/applications/running?access_token=mra_x", raw: {} };
    setWebSocketRefusal(request as never, NODE_ACCESS_REFUSALS.phoneRouteRefused);
    handler(socket, request);

    expect(socket.close).toHaveBeenCalledWith(4403, "PHONE_ACCESS_ROUTE_REFUSED");
    expect(subscribe).not.toHaveBeenCalled();
  });
});
