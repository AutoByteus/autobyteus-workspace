import "reflect-metadata";
import fs from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import fastify, { type FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerPrivateNetworkRoutes } from "../../../src/api/rest/private-network.js";
import { registerRemoteAccessRoutes } from "../../../src/api/rest/remote-access.js";
import { routeAccessFor } from "../../../src/api/security/node-route-permissions.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { PrivateNetworkListener } from "../../../src/private-network/private-network-listener.js";
import { ADDED_PHONE_WINDOW_MS, PrivateNetworkPhones } from "../../../src/private-network/private-network-phones.js";
import type { PairingExchangeResult } from "../../../src/remote-access/domain/models.js";
import {
  configureNodeIdentityCapability, resetNodeIdentityServiceForTests,
} from "../../../src/remote-access/services/node-identity-service.js";
import { getPairedDeviceService, resetPairedDeviceServiceForTests } from "../../../src/remote-access/services/paired-device-service.js";
import { PhoneCredentialVerifier } from "../../../src/remote-access/services/phone-credential-verifier.js";
import { getRemoteAccessPairingService, resetRemoteAccessPairingServiceForTests } from "../../../src/remote-access/services/remote-access-pairing-service.js";
import { getRemoteAccessSettingsService, resetRemoteAccessSettingsServiceForTests } from "../../../src/remote-access/services/remote-access-settings-service.js";
import { resetPairedDeviceStoreForTests } from "../../../src/remote-access/stores/paired-device-store.js";
import { resetRemoteAccessSettingsStoreForTests } from "../../../src/remote-access/stores/remote-access-settings-store.js";
import { registerTestNodeAccess } from "../../helpers/node-access-test-gate.js";

/**
 * autobyteus-945 C-6 (node access model NA-6): the two exempt routes of a phone just added to this computer's VPN, the
 * owner's phone routes, and the device a phone's pairing keeps. The requests arrive on a real socket, directly or over
 * the private network's listener, which alone says which device of the network a caller is.
 */

const PROVIDER = "private-network-autobyteus";
const PHONE_DEVICE = "dev_phone0001";
const OTHER_DEVICE = "dev_laptop0002";
const OWNER = "own_added_phone_routes_owner";
const NODE_ADDRESS = "http://10.94.0.1:8000";

type Answer = Readonly<{ status: number; body: any; cacheControl: string | null }>;

const resetSingletons = () => {
  resetPairedDeviceServiceForTests();
  resetRemoteAccessPairingServiceForTests();
  resetRemoteAccessSettingsServiceForTests();
  resetPairedDeviceStoreForTests();
  resetRemoteAccessSettingsStoreForTests();
  resetNodeIdentityServiceForTests();
};

describe.skipIf(process.platform === "win32")("the phone just added to this computer's VPN", () => {
  let app: FastifyInstance;
  let listener: PrivateNetworkListener;
  let appDataDir: string;
  let socketDir: string;
  let now: number;
  const provider = { current: PROVIDER };
  const namePhone = vi.fn(async (_device: string, _name: string) => undefined);
  let phones: PrivateNetworkPhones;

  beforeEach(async () => {
    appDataDir = await mkdtemp(path.join(os.tmpdir(), "autobyteus-added-phone-"));
    socketDir = fs.mkdtempSync(path.join("/tmp", "ab-ap-"));
    resetSingletons();
    appConfigProvider.resetForTests();
    appConfigProvider.initialize({ appDataDir });
    configureNodeIdentityCapability(true);
    await getRemoteAccessSettingsService().setPhoneAccessEnabled(true);
    now = Date.now();
    provider.current = PROVIDER;
    namePhone.mockClear();
    phones = new PrivateNetworkPhones({
      role: {
        providerId: async () => provider.current,
        ownerRunProvider: async () => provider.current === PROVIDER ? PROVIDER : null,
        status: async () => ({ state: "joined", message: "", machine: { name: "Home Mac", ip: "10.94.0.1", id: "server", account: null },
          range: "10.94.0.0/24", server: { name: "Home Mac", here: true, port: 51820, devices: [] }, problem: null }),
        ownAddress: async () => NODE_ADDRESS,
        addPhone: async () => ({ device: PHONE_DEVICE, qrText: "[Interface]\nPrivateKey = test-only\n" }),
        phones: async () => [{ device: PHONE_DEVICE, name: "Phone", onNetwork: true }],
        namePhone,
      },
      pairing: getRemoteAccessPairingService(),
      devices: getPairedDeviceService(),
      phoneAccessEnabled: async () => (await getRemoteAccessSettingsService().getSettings()).phoneAccessEnabled,
      ownName: async () => "Home Mac",
      now: () => now,
    });

    app = fastify();
    const verifier = new PhoneCredentialVerifier();
    await registerTestNodeAccess(app, { launchCredential: OWNER, verifiers: [verifier], revocationSources: [verifier] });
    await app.register(async (rest) => {
      await registerRemoteAccessRoutes(rest, { addedPhones: phones });
      await registerPrivateNetworkRoutes(rest, {
        info: { answer: async () => null } as never,
        role: { relay: async () => { throw new Error("not asked"); } },
        providerSwitch: { preview: async () => { throw new Error("not asked"); }, start: async () => { throw new Error("not asked"); } },
        phones,
      });
    }, { prefix: "/rest" });
    await app.listen({ host: "127.0.0.1", port: 0 });
    listener = new PrivateNetworkListener({ dataDir: socketDir, httpServer: () => app.server, providerId: async () => provider.current });
    await listener.start();
  });

  afterEach(async () => {
    await listener.close();
    await app.close();
    fs.rmSync(socketDir, { recursive: true, force: true });
    // A phone's last-seen is written in the background (at most once a minute); retry while it finishes.
    await rm(appDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 20 });
    resetSingletons();
    appConfigProvider.resetForTests();
  });

  /** One HTTP request on a new connection: from the network's device `machine`, or directly on this computer. */
  const send = (method: string, url: string, options: { machine?: string; authorization?: string; body?: unknown } = {}): Promise<Answer> =>
    new Promise((resolve, reject) => {
      const socket = options.machine
        ? net.createConnection(listener.socketPath()!)
        : net.createConnection((app.server.address() as net.AddressInfo).port, "127.0.0.1");
      const body = options.body === undefined ? "" : JSON.stringify(options.body);
      const head = [
        `${method} ${url} HTTP/1.1`, "Host: 10.94.0.1:8000", "Connection: close",
        ...(options.body === undefined ? [] : ["Content-Type: application/json"]),
        ...(options.authorization ? [`Authorization: Bearer ${options.authorization}`] : []),
        `Content-Length: ${Buffer.byteLength(body)}`,
      ].join("\r\n");
      const preamble = options.machine
        ? `AUTOBYTEUS-CALLER ${JSON.stringify({ machine: options.machine, account: null, ip: "10.94.0.2" })}\n`
        : "";
      let received = "";
      socket.on("connect", () => socket.write(`${preamble}${head}\r\n\r\n${body}`));
      socket.on("data", (chunk) => { received += chunk.toString("utf8"); });
      socket.on("error", reject);
      socket.on("close", () => {
        const headers = received.slice(0, received.indexOf("\r\n\r\n"));
        const text = received.slice(received.indexOf("\r\n\r\n") + 4);
        const json = text.match(/\{.*\}/s);
        resolve({
          status: Number(received.slice(9, 12)), body: json ? JSON.parse(json[0]) : null,
          cacheControl: /cache-control: ([^\r\n]+)/i.exec(headers)?.[1] ?? null,
        });
      });
    });

  const ADDED = "/rest/remote-access/added-phone";
  const absent = (method: string) => ({ status: 404, body: { message: `Route ${method}:${ADDED} not found`, error: "Not Found", statusCode: 404 } });
  const showCode = () => send("POST", "/rest/private-network/phones", { authorization: OWNER, body: {} });
  const pairingCodeOf = (mobileUrl: string): { pairingCode: string; serverBaseUrl: string } =>
    JSON.parse(Buffer.from(new URL(mobileUrl).searchParams.get("pairing") ?? "", "base64url").toString("utf8"));

  it("NAS-102 gets this node's name and an ordinary pairing link over the VPN, and its paired record ends with its device", async () => {
    for (const method of ["GET", "POST"] as const) {
      expect(routeAccessFor({ method, route: ADDED, isWebSocketUpgrade: false }).kind).toBe("exempt");
    }
    const code = await showCode();
    expect(code).toMatchObject({ status: 200, cacheControl: "no-store", body: { device: PHONE_DEVICE, qrText: expect.stringContaining("[Interface]") } });
    expect(Date.parse(code.body.expiresAt)).toBe(now + ADDED_PHONE_WINDOW_MS);

    await expect(send("GET", ADDED, { machine: PHONE_DEVICE })).resolves.toEqual({ status: 200, body: { name: "Home Mac" }, cacheControl: "no-store" });
    const link = await send("POST", ADDED, { machine: PHONE_DEVICE, body: {} });
    expect(link).toMatchObject({ status: 200, cacheControl: "no-store" });
    const payload = pairingCodeOf(link.body.mobileUrl);
    expect(payload).toMatchObject({ serverBaseUrl: NODE_ADDRESS });

    const exchange = await send("POST", "/rest/remote-access/pairing-exchanges", {
      machine: PHONE_DEVICE, body: { pairingCode: payload.pairingCode, deviceName: "Sam's iPhone" },
    });
    expect(exchange.status).toBe(201);
    const { credential, device } = exchange.body as PairingExchangeResult;
    expect(device).toMatchObject({ connectionWay: "vpn" });
    expect(namePhone).toHaveBeenCalledExactlyOnceWith(PHONE_DEVICE, "Sam's iPhone");
    await expect(getPairedDeviceService().privateNetworkDevicesOf(PROVIDER)).resolves.toEqual(new Set([PHONE_DEVICE]));
    await expect(send("GET", "/rest/private-network/phones", { authorization: OWNER })).resolves.toMatchObject({
      status: 200, cacheControl: "no-store",
      body: { server: { name: "Home Mac", here: true, port: 51820 }, phones: [{ device: PHONE_DEVICE, paired: true }] },
    });
    // Paired: it no longer counts as just added, and a new code for it opens nothing.
    await expect(send("GET", ADDED, { machine: PHONE_DEVICE })).resolves.toMatchObject(absent("GET"));
    await expect(showCode()).resolves.toMatchObject({ status: 200, body: { expiresAt: null } });
    await expect(send("POST", ADDED, { machine: PHONE_DEVICE, body: {} })).resolves.toMatchObject(absent("POST"));

    await phones.removed(PROVIDER, PHONE_DEVICE);
    await expect(send("GET", "/rest/node-desktop", { machine: PHONE_DEVICE, authorization: credential })).resolves.toMatchObject({
      status: 403, body: { code: "REMOTE_ACCESS_DEVICE_REVOKED" },
    });
  });

  it("NAS-103 answers everyone else as a server without the route: before a code, another device, this computer, late, Phone Access off, another provider", async () => {
    await expect(send("GET", ADDED, { machine: PHONE_DEVICE })).resolves.toMatchObject(absent("GET"));
    await showCode();
    for (const method of ["GET", "POST"]) {
      await expect(send(method, ADDED, { machine: OTHER_DEVICE, ...(method === "POST" ? { body: {} } : {}) })).resolves.toMatchObject(absent(method));
      await expect(send(method, ADDED, method === "POST" ? { body: {} } : {})).resolves.toMatchObject(absent(method));
    }
    await getRemoteAccessSettingsService().setPhoneAccessEnabled(false);
    await expect(send("GET", ADDED, { machine: PHONE_DEVICE })).resolves.toMatchObject(absent("GET"));
    await getRemoteAccessSettingsService().setPhoneAccessEnabled(true);
    provider.current = "private-network-tailscale";
    await expect(send("GET", ADDED, { machine: PHONE_DEVICE })).resolves.toMatchObject(absent("GET"));
    provider.current = PROVIDER;
    now += ADDED_PHONE_WINDOW_MS - 1;
    await expect(send("GET", ADDED, { machine: PHONE_DEVICE })).resolves.toMatchObject({ status: 200 });
    now += 1;
    await expect(send("POST", ADDED, { machine: PHONE_DEVICE, body: {} })).resolves.toMatchObject(absent("POST"));
  });

  it("keeps no network device for a phone that pairs any other way, so removing a device never revokes it", async () => {
    const session = await getRemoteAccessPairingService().createPairingSession({
      serverBaseUrl: "http://192.168.1.25:29695", connectionWay: "local_network", trustedPrivateHttpAcknowledged: true,
    });
    const payload = pairingCodeOf(session.mobileUrl);
    const exchange = await send("POST", "/rest/remote-access/pairing-exchanges", { body: { pairingCode: payload.pairingCode } });
    expect(exchange.status).toBe(201);
    await expect(getPairedDeviceService().privateNetworkDevicesOf(PROVIDER)).resolves.toEqual(new Set());
    await phones.removed(PROVIDER, PHONE_DEVICE);
    await expect(getPairedDeviceService().listActiveDeviceSummaries()).resolves.toHaveLength(1);
    expect(namePhone).not.toHaveBeenCalled();
  });

  it("the owner's phone routes are the owner's, and refuse a computer that is not the server", async () => {
    await expect(send("GET", "/rest/private-network/phones", { machine: PHONE_DEVICE })).resolves.toMatchObject({ status: 401 });
    await expect(showCode()).resolves.toMatchObject({ status: 200 });
    provider.current = "private-network-tailscale";
    await expect(showCode()).resolves.toMatchObject({ status: 409, body: { code: "notServer" } });
    await expect(send("GET", "/rest/private-network/phones", { authorization: OWNER })).resolves.toMatchObject({
      status: 200, body: { server: null, phones: [] },
    });
  });
});
