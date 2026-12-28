import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NodeAccessGate } from "../../../../../src/api/security/node-access-gate.js";
import { OpenSocketRegistry } from "../../../../../src/api/security/open-socket-registry.js";

let mediaRoot = "";
vi.mock("../../../../../src/services/media-storage-service.js", () => ({
  getMediaStorageService: () => ({ getMediaRoot: () => mediaRoot }),
}));
const { registerFileRoutes } = await import("../../../../../src/api/rest/files.js");

/** A synthetic 1×1 PNG: no picture of anyone. */
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==", "base64");

// autobyteus-674 REQ-005 (AC-004): the person's picture is an uploaded media file, served only to the node's owner and
// its paired phone (credential in a header); a peer node's credential gets 403. No new route: `/rest/files/*`.
describe("the person's picture behind the node's request gate", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    mediaRoot = fs.mkdtempSync(path.join(os.tmpdir(), "person-picture-"));
    fs.mkdirSync(path.join(mediaRoot, "images"));
    fs.writeFileSync(path.join(mediaRoot, "images", "you.png"), PNG);
    const identities: Record<string, unknown> = {
      "Bearer owner": { kind: "owner", credentialId: "owner-1" },
      "Bearer phone": { kind: "phone", deviceId: "phone-1" },
      "Bearer peer": { kind: "peer", nodeId: "node-b" },
    };
    const gate = new NodeAccessGate(
      { admits: async () => true },
      { identify: async ({ headers }: { headers: Record<string, unknown> }) => {
        const identity = identities[String(headers.authorization ?? "")];
        return identity ? { ok: true, identity } : { ok: false, refusal: { statusCode: 401, code: "NODE_CREDENTIAL_REQUIRED", message: "Sign in." } };
      } } as never,
      new OpenSocketRegistry(),
      [],
    );
    app = fastify();
    app.addHook("onRequest", async (request, reply) => {
      const decision = await gate.decide(request);
      if (!decision.ok) return reply.code(decision.refusal.statusCode).send({ code: decision.refusal.code });
    });
    await app.register(async (rest) => registerFileRoutes(rest), { prefix: "/rest" });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    fs.rmSync(mediaRoot, { recursive: true, force: true });
  });

  const get = (authorization: string) => app.inject({ method: "GET", url: "/rest/files/images/you.png", headers: authorization ? { authorization } : {} });

  it.each(["Bearer owner", "Bearer phone"])("sends the picture to %s", async (authorization) => {
    const response = await get(authorization);
    expect(response.statusCode).toBe(200);
    expect(response.rawPayload.equals(PNG)).toBe(true);
    expect(response.headers["content-type"]).toBe("image/png");
  });

  it("refuses a peer node's credential (403) and a request with none (401)", async () => {
    expect((await get("Bearer peer")).statusCode).toBe(403);
    expect((await get("")).statusCode).toBe(401);
  });
});
