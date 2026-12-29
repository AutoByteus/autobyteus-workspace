// A paired phone and the node's computers on the real studio server (autobyteus-996, node access model NA-7, NAS-68,
// NAS-69, NAS-77): the list, Start of a computer that stays and a computer's screen are the phone's; removing the phone
// or turning Phone Access off ends the screen's stream and refuses its next request. Every other computer route is swept
// by phone-list-surface.e2e.test.ts. The screen is a stand-in TCP server that only greets as an RFB server
// (`ComputerManager.desktopTarget` answers it for one computer ID); a real computer's screen is proven by
// ../computers/computer-desktop-live.e2e.test.ts (DSK-04). No Computer Engine is installed on this test-owned node.
// Run: pnpm -C autobyteus-server-ts exec vitest run tests/e2e/node-access/phone-computers-access.e2e.test.ts --no-watch
import "reflect-metadata";
import fs from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";
import { ComputerManager } from "../../../src/computers/computer-manager.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer, type StartedStudioE2eRuntimeServer } from "../helpers/studio-runtime-test-server.js";
import { openFixtureKeyrings } from "../helpers/test-keyrings.js";

const COMPUTER = "cmp_0000000996";
const GREETING = "RFB 003.008\n";

describe("A paired phone and the node's computers (autobyteus-996)", () => {
  let root: string;
  let started: StartedStudioE2eRuntimeServer;
  let closeKeyrings: (() => Promise<void>) | undefined;
  let screen: net.Server;
  const screenSockets = new Set<net.Socket>();
  const savedEnvironment: Record<string, string | undefined> = {};

  const request = async (credential: string, method: string, route: string, body?: unknown) => {
    const response = await fetch(new URL(route, started.mainUrl), {
      method,
      headers: { authorization: `Bearer ${credential}`, ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    let json: any = null;
    try { json = JSON.parse(text); } catch { json = null; }
    return { status: response.status, json };
  };
  const asOwner = (method: string, route: string, body?: unknown) => request(started.ownerCredential, method, route, body);

  const pairPhone = async (deviceName: string): Promise<{ credential: string; deviceId: string }> => {
    const session = await asOwner("POST", "/rest/remote-access/pairing-sessions",
      { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "996 Node" });
    expect(session.status).toBe(201);
    const exchange = await request(started.ownerCredential, "POST", "/rest/remote-access/pairing-exchanges", {
      pairingCode: session.json.payload.pairingCode,
      serverBaseUrl: String(session.json.mobileUrl).split("?", 1)[0],
      deviceName,
    });
    expect(exchange.status).toBe(201);
    return { credential: exchange.json.credential as string, deviceId: exchange.json.device.deviceId as string };
  };

  /** A computer's screen as the phone opens it: the first bytes of the picture, then how the stream ends. */
  const openScreen = async (credential: string) => {
    const url = new URL(`/ws/computer-desktop?computerId=${COMPUTER}&mode=view`, started.mainUrl);
    url.protocol = "ws:";
    url.searchParams.set("access_token", credential);
    const socket = new WebSocket(url);
    const ended = new Promise<{ code: number; reason: string }>((resolve) =>
      socket.once("close", (code, reason) => resolve({ code, reason: String(reason) })));
    const first = await new Promise<string>((resolve, reject) => {
      socket.once("message", (data: Buffer) => resolve(data.toString("latin1")));
      socket.once("error", reject);
      void ended.then((end) => reject(new Error(`the stream ended first: ${end.code} ${end.reason}`)));
    });
    return { socket, first, ended };
  };

  beforeAll(async () => {
    // Model hosts and the extensions catalog (Start asks it whether the Computer Engine could be installed): closed ports.
    for (const [name, value] of Object.entries({
      OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
      AUTOBYTEUS_EXTENSIONS_CATALOG_URL: "http://127.0.0.1:9/extensions-catalog.json",
    })) {
      savedEnvironment[name] = process.env[name];
      process.env[name] = value;
    }
    screen = net.createServer((socket) => {
      screenSockets.add(socket);
      socket.on("close", () => screenSockets.delete(socket));
      socket.on("error", () => undefined);
      socket.write(GREETING);
    });
    await new Promise<void>((resolve) => screen.listen(0, "127.0.0.1", resolve));
    const port = (screen.address() as net.AddressInfo).port;
    const desktopTarget = ComputerManager.prototype.desktopTarget;
    vi.spyOn(ComputerManager.prototype, "desktopTarget").mockImplementation(async function (this: ComputerManager, computerId: string) {
      return computerId === COMPUTER ? { host: "127.0.0.1", port } : desktopTarget.call(this, computerId);
    });
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "pca-")));
    await fs.writeFile(path.join(root, ".env"), "AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(root);
    closeKeyrings = await openFixtureKeyrings();
    started = await startStudioE2eRuntimeServer("127.0.0.1");
    expect((await asOwner("PUT", "/rest/remote-access/settings", { phoneAccessEnabled: true })).status).toBe(200);
  }, 120_000);

  afterAll(async () => {
    await started?.fastify.close();
    await closeKeyrings?.();
    for (const socket of screenSockets) socket.destroy();
    await new Promise<void>((resolve) => screen.close(() => resolve()));
    vi.restoreAllMocks();
    for (const [name, value] of Object.entries(savedEnvironment)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await fs.rm(root, { recursive: true, force: true });
  });

  it("NAS-68 NAS-69 NAS-77 a paired phone reads the computers list, reaches Start and watches a computer's screen", async () => {
    const phone = await pairPhone("996 Phone");

    const list = await request(phone.credential, "GET", "/rest/computers");
    expect({ status: list.status, body: list.json }).toEqual({ status: 200, body: (await asOwner("GET", "/rest/computers")).json });
    expect(list.json.computers).toEqual([]);

    // Start reaches the computer manager: it is refused for the state of this node (no Computer Engine), not for who asks.
    const start = await request(phone.credential, "POST", "/rest/computers/cmp_0000000000/start");
    expect(start.status).toBe(409);
    expect(start.json.code).toMatch(/^COMPUTER_ENGINE_/);

    const watched = await openScreen(phone.credential);
    expect(watched.first).toBe(GREETING);
    watched.socket.close();
    await watched.ended;

    // A computer that is not there: the route let the phone in and looked it up.
    const unknown = new URL("/ws/computer-desktop?computerId=cmp_0000000000&mode=view", started.mainUrl);
    unknown.protocol = "ws:";
    unknown.searchParams.set("access_token", phone.credential);
    const code = await new Promise<number>((resolve) => new WebSocket(unknown).once("close", resolve));
    expect(code).toBe(4404);
  }, 60_000);

  it("NAS-69 removing the phone ends its computer screen and refuses its next request; another phone's stays", async () => {
    const removed = await pairPhone("996 Removed Phone");
    const kept = await pairPhone("996 Kept Phone");
    const watched = await openScreen(removed.credential);
    const other = await openScreen(kept.credential);

    expect((await asOwner("DELETE", `/rest/remote-access/devices/${encodeURIComponent(removed.deviceId)}`)).status).toBe(200);
    expect(await watched.ended).toEqual({ code: 4403, reason: "REMOTE_ACCESS_DEVICE_REVOKED" });
    expect(other.socket.readyState).toBe(WebSocket.OPEN);
    const next = await request(removed.credential, "GET", "/rest/computers");
    expect({ status: next.status, code: next.json.code }).toEqual({ status: 403, code: "REMOTE_ACCESS_DEVICE_REVOKED" });
    other.socket.close();
    await other.ended;
  }, 60_000);

  it("NAS-69 turning Phone Access off ends a phone's computer screen and refuses its next request", async () => {
    const phone = await pairPhone("996 Off Phone");
    const watched = await openScreen(phone.credential);

    expect((await asOwner("PUT", "/rest/remote-access/settings", { phoneAccessEnabled: false })).status).toBe(200);
    expect(await watched.ended).toEqual({ code: 4403, reason: "PHONE_ACCESS_DISABLED" });
    const next = await request(phone.credential, "POST", "/rest/computers/cmp_0000000000/start");
    expect({ status: next.status, code: next.json.code }).toEqual({ status: 403, code: "PHONE_ACCESS_DISABLED" });
  }, 60_000);
});
