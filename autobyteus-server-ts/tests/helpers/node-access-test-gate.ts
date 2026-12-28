import type { FastifyInstance } from "fastify";
import { createTestOwnerCredential } from "../../../test-support/node-access/owner-credential-attachment.mjs";
import { NodeAccessGate } from "../../src/api/security/node-access-gate.js";
import { registerNodeAccessPlugin } from "../../src/api/security/node-access-plugin.js";
import { OpenSocketRegistry } from "../../src/api/security/open-socket-registry.js";
import type {
  BearerCredentialVerifier,
  ClientRevocationSource,
  PeerRequestVerifier,
} from "../../src/node-access/domain/credential-verification.js";
import { NODE_ACCESS_REFUSALS } from "../../src/node-access/domain/node-access-refusal.js";
import type { NetworkAdmissionCheck } from "../../src/node-access/domain/network-admission-facts.js";
import { NodeCredentialResolver, type PhonePagePassForm } from "../../src/node-access/services/node-credential-resolver.js";
import { OwnerCredentialService } from "../../src/node-access/services/owner-credential-service.js";
import type { OwnerCredentialStore } from "../../src/node-access/stores/owner-credential-store.js";
import { NodeKeyPeerVerifier } from "../../src/remote-collaboration/channel/node-key-peer-verifier.js";

/** No phone page passes: a page token is never a pass, and no device is admitted by one. */
export const NO_PHONE_PAGE_PASSES: PhonePagePassForm = Object.freeze({
  passes: { readPhonePass: () => null },
  devices: { verifyDevice: async () => ({ ok: false as const, refusal: NODE_ACCESS_REFUSALS.credentialInvalid }) },
});

/** An in-memory owner credential store: a test's owner credentials live only as long as the test. */
export const memoryOwnerCredentialStore = (): OwnerCredentialStore => {
  let rows: Parameters<OwnerCredentialStore["write"]>[0] = [];
  return {
    filePath: () => "memory",
    read: async () => [...rows],
    write: async (records: Parameters<OwnerCredentialStore["write"]>[0]) => { rows = [...records]; },
  } as unknown as OwnerCredentialStore;
};

export type TestNodeAccess = Readonly<{
  gate: NodeAccessGate;
  openSockets: OpenSocketRegistry;
  ownerCredentials: OwnerCredentialService;
}>;

/**
 * Registers the real node access plugin and gate on a test's Fastify app (node access model §2): the real resolver
 * with an owner credential service holding `launchCredential`, the real node-key peer verifier over `peerKeys`
 * (node ID → the peer's public node key, paired by plain address), and any further verifiers. Admission admits every connection unless the test gives one.
 * Phone page passes are read only when the test gives them (autobyteus-781).
 */
export const registerTestNodeAccess = async (app: FastifyInstance, options: Readonly<{
  launchCredential?: string;
  ownNodeId?: string;
  peerKeys?: Readonly<Record<string, string>>;
  verifiers?: readonly (BearerCredentialVerifier & Partial<ClientRevocationSource>)[];
  peerVerifier?: PeerRequestVerifier;
  admission?: NetworkAdmissionCheck;
  revocationSources?: readonly ClientRevocationSource[];
  phonePages?: PhonePagePassForm;
}> = {}): Promise<TestNodeAccess> => {
  const ownerCredentials = new OwnerCredentialService(memoryOwnerCredentialStore(), options.launchCredential ?? null);
  const peerVerifier = options.peerVerifier ?? new NodeKeyPeerVerifier({
    ownNodeId: async () => options.ownNodeId ?? "srv_test_node",
    peerKey: async (nodeId) => (options.peerKeys?.[nodeId] ? { publicKey: options.peerKeys[nodeId]!, provider: null, machine: null } : null),
  });
  const resolver = new NodeCredentialResolver([ownerCredentials, ...(options.verifiers ?? [])], peerVerifier,
    options.phonePages ?? NO_PHONE_PAGE_PASSES);
  const openSockets = new OpenSocketRegistry();
  const gate = new NodeAccessGate(
    options.admission ?? { admits: async () => true },
    resolver,
    openSockets,
    [ownerCredentials, ...(options.revocationSources ?? [])],
  );
  await registerNodeAccessPlugin(app, gate);
  return Object.freeze({ gate, openSockets, ownerCredentials });
};

/**
 * The real gate for a test that calls its own app as the node's owner: a request that carries no credential gets the
 * launch owner's, as the desktop attaches it (a GraphQL operation needs a client identity, NA-7). Register it before
 * the routes.
 */
export const registerTestOwnerAccess = async (app: FastifyInstance): Promise<TestNodeAccess> => {
  const credential = createTestOwnerCredential();
  app.addHook("onRequest", async (request) => { request.headers.authorization ??= `Bearer ${credential}`; });
  return registerTestNodeAccess(app, { launchCredential: credential });
};
