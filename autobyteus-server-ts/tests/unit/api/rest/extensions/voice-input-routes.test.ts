import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EXTENSION_ACTION_BODY_LIMIT_BYTES, registerExtensionRoutes } from "../../../../../src/api/rest/extensions.js";
import { routeAccessFor } from "../../../../../src/api/security/node-route-permissions.js";
import { composeExtensions } from "../../../../../src/compositions/extensions-composition.js";
import { PEER_BODY_SHA256_HEADER, type PeerRequestVerifier } from "../../../../../src/node-access/domain/credential-verification.js";
import type { ExtensionManager } from "../../../../../src/extensions/services/extension-manager.js";
import { registerTestNodeAccess } from "../../../../helpers/node-access-test-gate.js";
import {
  CATALOG_URL,
  describeTestExtension,
  TEST_PLATFORM,
  TestCatalogPublisher,
  TestWeb,
} from "../../../../fixtures/extension-packages.js";

/**
 * autobyteus-848 N-1/N-2: the dictation routes. Owners and phones read whether this node can dictate and transcribe
 * one WAV recording through Voice Input's `transcribe`; a peer is refused; a phone stays refused on every other
 * extension route (AC-007).
 */
const OWNER = `own_${"o".repeat(43)}`;
const PHONE = `mra_${"p".repeat(43)}`;
const PEER = "srv_cmp_node_000000000000000000000000000";
const owner = { authorization: `Bearer ${OWNER}` };
const phone = { authorization: `Bearer ${PHONE}` };
const wav = (headers: Record<string, string>) => ({ ...headers, "content-type": "audio/wav" });

/** Admits a request carrying `x-test-peer` as that peer (the real node-key check is the gate's own tests' subject). */
const testPeers: PeerRequestVerifier = {
  isSigned: (request) => typeof request.headers["x-test-peer"] === "string",
  verify: (request) => ({ ok: true, identity: { kind: "peer", nodeId: String(request.headers["x-test-peer"]) } }),
};
const peerHeaders = (body: Buffer | string) => ({
  "x-test-peer": PEER, [PEER_BODY_SHA256_HEADER]: createHash("sha256").update(body).digest("hex"),
});

/** A stand-in Voice Input: `transcribe` answers the byte count; `__voiceTest` steers readiness and failure. */
const voiceInputServerPart = `
const steer = () => (globalThis.__voiceTest ??= { ready: true, fail: false });
export default {
  async install() {},
  async start() {},
  async status() { return steer().ready ? { ready: true, message: "Ready." } : { ready: false, message: "Loading the model." }; },
  async stop() {},
  actions: {
    async transcribe(ctx, input) {
      if (steer().fail) throw new Error("the model failed");
      return { text: "heard " + (input.bytes ? input.bytes.length : 0) + " bytes", noSpeech: false, detectedLanguage: "en" };
    },
    async setLanguage(ctx, input) { return input.json; },
  },
};
`;

const steer = () => (globalThis as unknown as { __voiceTest: { ready: boolean; fail: boolean } }).__voiceTest;

describe("the dictation routes (N-1, N-2)", () => {
  let root: string;
  let app: FastifyInstance;
  let manager: ExtensionManager;

  const available = async (headers: Record<string, string>) => {
    const response = await app.inject({ method: "GET", url: "/rest/voice-input", headers });
    return [response.statusCode, response.json()];
  };

  beforeAll(async () => {
    (globalThis as Record<string, unknown>).__voiceTest = { ready: true, fail: false };
    root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-voice-input-routes-"));
    const web = new TestWeb();
    const publisher = new TestCatalogPublisher(web);
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension({ id: "voice-input", name: "Voice Input" }), { serverSource: voiceInputServerPart }),
      await publisher.publishPackage(describeTestExtension()),
    ]);
    manager = composeExtensions({
      dataDir: root, platform: TEST_PLATFORM, isDesktopNode: false,
      catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, fetch: web.fetch,
      readUserDesktop: async () => null,
    });
    app = fastify();
    await registerTestNodeAccess(app, {
      launchCredential: OWNER,
      peerVerifier: testPeers,
      verifiers: [{ prefix: "mra_", verify: (credential) => credential === PHONE
        ? { ok: true, identity: { kind: "phone", deviceId: "phone-1" } }
        : { ok: false, refusal: { code: "NODE_CREDENTIAL_INVALID", message: "no" } as never } }],
    });
    await app.register(async (rest) => registerExtensionRoutes(rest, { extensions: manager }), { prefix: "/rest" });
    await app.ready();
    await manager.list({ refreshCatalog: true });
  });

  afterAll(async () => {
    await app.close();
    await manager.stopAll();
    await fs.rm(root, { recursive: true, force: true });
    delete (globalThis as Record<string, unknown>).__voiceTest;
  });

  const installed = async (id: string) => {
    const before = (await manager.list({ refreshCatalog: false })).extensions.find((entry) => entry.id === id);
    if (before?.state === "notInstalled") await manager.install(id);
    const deadline = Date.now() + 5_000;
    for (;;) {
      const item = (await manager.list({ refreshCatalog: false })).extensions.find((entry) => entry.id === id);
      if (item?.state === "installed" && item.ready === true) return;
      if (Date.now() > deadline) throw new Error(`${id} still ${item?.state}`);
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  };

  it("classifies the dictation routes as owner and phone, by the phone list (NA-7)", () => {
    for (const [method, route] of [["GET", "/rest/voice-input"], ["POST", "/rest/voice-input/transcribe"]] as const) {
      const access = routeAccessFor({ method, route, isWebSocketUpgrade: false });
      expect(access.kind === "clients" ? [...access.permitted].sort() : access.kind).toEqual(["owner", "phone"]);
    }
  });

  it("answers not available, and refuses a transcription, while Voice Input is not installed", async () => {
    expect(await available(owner)).toEqual([200, { available: false }]);
    expect(await available(phone)).toEqual([200, { available: false }]);
    const response = await app.inject({ method: "POST", url: "/rest/voice-input/transcribe", headers: wav(phone), payload: Buffer.alloc(64, 1) });
    expect([response.statusCode, response.json().code]).toEqual([404, "EXTENSION_NOT_INSTALLED"]);
  });

  it("NAS-79/NAS-80 an owner and a phone read availability and transcribe a WAV through Voice Input", async () => {
    await installed("voice-input");
    expect(await available(owner)).toEqual([200, { available: true }]);
    expect(await available(phone)).toEqual([200, { available: true }]);
    for (const headers of [owner, phone]) {
      const response = await app.inject({ method: "POST", url: "/rest/voice-input/transcribe", headers: wav(headers), payload: Buffer.alloc(3 * 1024 * 1024, 1) });
      expect([response.statusCode, response.json()]).toEqual([200, { output: { text: `heard ${3 * 1024 * 1024} bytes`, noSpeech: false, detectedLanguage: "en" } }]);
    }
  });

  it("answers not available while Voice Input is not ready, and when it is off; a transcription while off is EXTENSION_OFF", async () => {
    await installed("voice-input");
    steer().ready = false;
    expect(await available(phone)).toEqual([200, { available: false }]);
    steer().ready = true;
    await manager.setEnabled("voice-input", false);
    expect(await available(phone)).toEqual([200, { available: false }]);
    const off = await app.inject({ method: "POST", url: "/rest/voice-input/transcribe", headers: wav(phone), payload: Buffer.alloc(64, 1) });
    expect([off.statusCode, off.json().code]).toEqual([409, "EXTENSION_OFF"]);
    await manager.setEnabled("voice-input", true);
    expect(await available(phone)).toEqual([200, { available: true }]);
  });

  it("answers the generic codes: a failed transcription is ACTION_FAILED, a recording over the limit RECORDING_TOO_LONG", async () => {
    await installed("voice-input");
    steer().fail = true;
    const failed = await app.inject({ method: "POST", url: "/rest/voice-input/transcribe", headers: wav(phone), payload: Buffer.alloc(64, 1) });
    expect([failed.statusCode, failed.json()]).toEqual([500, { code: "ACTION_FAILED", message: "the model failed" }]);
    steer().fail = false;
    const tooLong = await app.inject({
      method: "POST", url: "/rest/voice-input/transcribe", headers: wav(phone), payload: Buffer.alloc(EXTENSION_ACTION_BODY_LIMIT_BYTES + 1),
    });
    expect([tooLong.statusCode, tooLong.json().code]).toEqual([413, "RECORDING_TOO_LONG"]);
  });

  it("NAS-82 a peer is refused on both dictation routes", async () => {
    const read = await app.inject({ method: "GET", url: "/rest/voice-input", headers: peerHeaders("") });
    expect([read.statusCode, read.json().code]).toEqual([403, "NODE_ROUTE_NOT_PERMITTED"]);
    const body = Buffer.alloc(64, 1);
    const transcribe = await app.inject({
      method: "POST", url: "/rest/voice-input/transcribe", headers: { ...peerHeaders(body), "content-type": "audio/wav" }, payload: body,
    });
    expect([transcribe.statusCode, transcribe.json().code]).toEqual([403, "NODE_ROUTE_NOT_PERMITTED"]);
  });

  it("NAS-81 a phone stays refused on Voice Input's other actions and its generic transcribe action (AC-007)", async () => {
    await installed("voice-input");
    for (const url of ["/rest/extensions/voice-input/actions/setLanguage", "/rest/extensions/voice-input/actions/transcribe"]) {
      const response = await app.inject({ method: "POST", url, headers: phone, payload: { language: "en" } });
      expect([response.statusCode, response.json().code]).toEqual([403, "NODE_ROUTE_NOT_PERMITTED"]);
    }
    const owners = await app.inject({ method: "POST", url: "/rest/extensions/voice-input/actions/setLanguage", headers: owner, payload: { language: "en" } });
    expect([owners.statusCode, owners.json()]).toEqual([200, { output: { language: "en" } }]);
  });
});
