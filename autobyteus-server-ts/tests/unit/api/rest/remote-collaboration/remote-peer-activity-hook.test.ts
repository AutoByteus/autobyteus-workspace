/**
 * autobyteus-739 DS-009: the remote routes report every admitted peer request's node to `notePeerActivity` (a
 * computer's node calling keeps its computer in use), after the gate decided, and never fail or delay the request.
 * An owner's request to a route beside them in the same `/rest` scope reports nothing.
 */
import { createHash } from "node:crypto";
import fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerRemoteCollaborationRoutes } from "../../../../../src/api/rest/remote.js";
import { PEER_BODY_SHA256_HEADER, type PeerRequestVerifier } from "../../../../../src/node-access/domain/credential-verification.js";
import { registerTestNodeAccess } from "../../../../helpers/node-access-test-gate.js";

const OWNER = "own_test_launch_credential";
const PEER = "srv_cmp_node_000000000000000000000000000";
const BODY = "{}";
/** A peer request's headers: who it is, and the body hash the gate checks as the body arrives. */
const peerHeaders = { "x-test-peer": PEER, "content-type": "application/json", [PEER_BODY_SHA256_HEADER]: createHash("sha256").update(BODY).digest("hex") };

/** Admits a request carrying `x-test-peer` as that peer (the real node-key check is the gate's own tests' subject). */
const testPeers: PeerRequestVerifier = {
  isSigned: (request) => typeof request.headers["x-test-peer"] === "string",
  verify: (request) => ({ ok: true, identity: { kind: "peer", nodeId: String(request.headers["x-test-peer"]) } }),
};

let app: FastifyInstance | null = null;
afterEach(async () => { await app?.close(); app = null; });

const serve = async (notePeerActivity: (nodeId: string) => void) => {
  const checkAvailability = vi.fn(async () => ({ status: 200, answer: { available: true } }));
  app = fastify();
  await registerTestNodeAccess(app, { launchCredential: OWNER, peerVerifier: testPeers });
  await app.register(async (rest) => {
    await registerRemoteCollaborationRoutes(rest, { gateway: { checkAvailability }, pairing: {} } as never, { handle: vi.fn() }, notePeerActivity);
    rest.get("/beside", async () => ({ ok: true }));
  }, { prefix: "/rest" });
  return checkAvailability;
};

describe("the remote routes' peer activity hook", () => {
  it("reports the peer's node ID for its request; an owner's request beside the remote routes reports nothing", async () => {
    const noted: string[] = [];
    const checkAvailability = await serve((nodeId) => { noted.push(nodeId); });
    const response = await app!.inject({ method: "POST", url: "/rest/remote/availability", headers: peerHeaders, payload: BODY });
    expect(response.statusCode).toBe(200);
    expect(checkAvailability).toHaveBeenCalledTimes(1);
    expect(noted).toEqual([PEER]);
    const beside = await app!.inject({ method: "GET", url: "/rest/beside", headers: { authorization: `Bearer ${OWNER}` } });
    expect(beside.statusCode).toBe(200);
    expect(noted).toEqual([PEER]);
  });

  it("a failing report never fails the request", async () => {
    await serve(() => { throw new Error("records unreadable"); });
    const response = await app!.inject({ method: "POST", url: "/rest/remote/availability", headers: peerHeaders, payload: BODY });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ available: true });
  });
});
