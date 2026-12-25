import "reflect-metadata";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RemoteCollaborationSettingsResolver } from "../../../../src/api/graphql/types/remote-collaboration-settings.js";
import { RemoteCollaborationSettingsError } from "../../../../src/remote-collaboration/domain/remote-collaboration-settings-error.js";
import {
  bindProcessRemoteCollaboration,
  releaseProcessRemoteCollaboration,
  type RemoteCollaborationServices,
} from "../../../../src/remote-collaboration/remote-collaboration-services.js";

/**
 * autobyteus-661 contract §3: the pairing API of the Nodes tab. A Pair outcome is `paired` with the peer or `waiting`
 * with this node's request ID; a refusal is a GraphQL error with the settings code and its details. Who may call these
 * operations is decided by the GraphQL permission check, proven over `/graphql` (autobyteus-782, phone-list-surface E2E).
 */

let bound: RemoteCollaborationServices | null = null;
afterEach(() => { if (bound) releaseProcessRemoteCollaboration(bound); bound = null; });

const PEER = { nodeId: "srv_b", name: "docker", address: "http://localhost:8001", machine: null, account: null, relation: "own" as const,
  computer: false, addedAt: "2026-11-27T09:00:00.000Z", paired: true };

const withPairing = (pairing: Record<string, unknown>) => {
  bound = { pairing } as unknown as RemoteCollaborationServices;
  bindProcessRemoteCollaboration(bound);
};

describe("pairing GraphQL (autobyteus-661)", () => {
  it("a grant for a known relation only; Pair answers paired with the peer, or waiting with the request ID", async () => {
    const pair = vi.fn()
      .mockResolvedValueOnce({ state: "paired", peer: PEER })
      .mockResolvedValueOnce({ state: "waiting", requestId: "req-1" });
    const createGrant = vi.fn(() => ({ grant: "g", expiresAt: "2026-11-27T09:10:00.000Z", addresses: ["http://192.168.1.10:29695"] }));
    withPairing({ pair, createGrant });
    const resolver = new RemoteCollaborationSettingsResolver();
    expect(resolver.createPairingGrant("own", "srv_a", null, "host")).toEqual({ grant: "g", expiresAt: "2026-11-27T09:10:00.000Z",
      addresses: ["http://192.168.1.10:29695"] });
    expect(createGrant).toHaveBeenCalledWith({ relation: "own", forNodeId: "srv_a", forMachine: null, nameForAsker: "host" });
    expect(() => resolver.createPairingGrant("admin", "srv_a", null, null)).toThrow(expect.objectContaining({ extensions: { code: "BAD_USER_INPUT" } }));
    await expect(resolver.pairWithNode("http://localhost:8001", ["http://192.168.1.10:8001"], "g", "srv_b", "docker", null)).resolves.toEqual({ state: "paired", peer: PEER, requestId: null });
    expect(pair).toHaveBeenCalledWith({ address: "http://localhost:8001", addresses: ["http://192.168.1.10:8001"], grant: "g", nodeId: "srv_b", name: "docker", machine: null });
    await expect(resolver.pairWithNode("http://192.168.1.20:8000", null, null, null, null, null)).resolves.toEqual({ state: "waiting", peer: null, requestId: "req-1" });
  });

  it("a refused pair is a GraphQL error with the settings code and details", async () => {
    withPairing({ pair: vi.fn(async () => { throw new RemoteCollaborationSettingsError("PEER_HOST_REFUSED", "refused", { address: "http://lvh.me:1", host: "lvh.me" }); }) });
    await expect(new RemoteCollaborationSettingsResolver().pairWithNode("http://lvh.me:1", null, null, null, null, null))
      .rejects.toMatchObject({ message: "refused", extensions: { code: "PEER_HOST_REFUSED", address: "http://lvh.me:1", host: "lvh.me" } });
  });

  it("autobyteus-27: a pair the other node refused carries its code and why each address did not answer", async () => {
    const details = { address: "http://localhost:8001", refusedCode: "PAIR_ADDRESS_UNREACHABLE",
      addresses: [{ address: "http://192.168.1.10:29695", code: "PEER_UNREACHABLE" as const, reason: "timeout" as const, message: "late" }] };
    withPairing({ pair: vi.fn(async () => { throw new RemoteCollaborationSettingsError("PEER_PAIRING_REFUSED", "No.", details); }) });
    await expect(new RemoteCollaborationSettingsResolver().pairWithNode("http://localhost:8001", null, "g", null, null, null))
      .rejects.toMatchObject({ message: "No.", extensions: { code: "PEER_PAIRING_REFUSED", ...details } });
  });

  it("autobyteus-950: markPeerNodeOwn answers the peer as it is now; an unknown node is PEER_NOT_FOUND", async () => {
    const markOwn = vi.fn()
      .mockResolvedValueOnce(PEER)
      .mockRejectedValueOnce(new RemoteCollaborationSettingsError("PEER_NOT_FOUND", "No peer node 'srv_x' is paired."));
    bound = { peers: { markOwn } } as unknown as RemoteCollaborationServices;
    bindProcessRemoteCollaboration(bound);
    const resolver = new RemoteCollaborationSettingsResolver();
    await expect(resolver.markPeerNodeOwn("srv_b")).resolves.toEqual(PEER);
    expect(markOwn).toHaveBeenCalledWith("srv_b");
    await expect(resolver.markPeerNodeOwn("srv_x")).rejects.toMatchObject({ extensions: { code: "PEER_NOT_FOUND" } });
  });
});
