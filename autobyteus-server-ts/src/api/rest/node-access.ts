import type { FastifyInstance } from "fastify";
import type { LaunchControllerFacts, OwnerCredentialService } from "../../node-access/services/owner-credential-service.js";
import { getClientIdentity } from "../security/node-access-gate.js";
import { SetupCodeInvalidError, type SetupCodeService } from "../../node-access/services/setup-code-service.js";
import { NoReachableAddressError, type AccessCodeService } from "../../node-access/services/access-code-service.js";
import type { LocalNetworkAnswer } from "../../node-access/services/network-admission.js";

export type NodeAccessRouteServices = Readonly<{
  setupCodes: SetupCodeService;
  accessCodes: AccessCodeService;
  /** autobyteus-944: whether an address is on a local network of this node, and whether it admits from there. */
  localNetworkOf(address: string): Promise<LocalNetworkAnswer>;
  ownerCredentials: OwnerCredentialService;
  /** The launch credential's "Controlled by" entry: this node's name, and since when its identity exists (REQ-022). */
  launchController(): Promise<LaunchControllerFacts>;
}>;

/**
 * `/rest/node-access/*` (node access model NA-5, NA-11): the setup exchange (exempt), and the owner routes for a setup
 * code or an access code (autobyteus-661) for another desktop, whether an address is on this node's local network
 * (autobyteus-944), the node's owner credentials, and revoking one ("Disconnect" revokes the desktop's own).
 */
export async function registerNodeAccessRoutes(app: FastifyInstance, services: NodeAccessRouteServices): Promise<void> {
  app.post<{ Body: { setupCode?: unknown; desktopName?: unknown } }>("/node-access/setup-exchanges", async (request, reply) => {
    try {
      const issued = await services.setupCodes.exchange({
        setupCode: request.body?.setupCode,
        desktopName: request.body?.desktopName,
      });
      return reply.code(201).send(issued);
    } catch (error) {
      if (error instanceof SetupCodeInvalidError) {
        return reply.code(error.statusCode).send({ error: error.code, code: error.code, message: error.message });
      }
      throw error;
    }
  });

  app.post("/node-access/setup-codes", async (_request, reply) => reply.code(201).send(services.setupCodes.create()));

  // autobyteus-661 pairing-contract §6 (REQ-021): Create access code; where the code would point decides whether it is shown.
  app.get("/node-access/access-codes/address", async () => ({ address: await services.accessCodes.address() }));
  app.post("/node-access/access-codes", async (_request, reply) => {
    try {
      return reply.code(201).send(await services.accessCodes.create());
    } catch (error) {
      if (error instanceof NoReachableAddressError) return reply.code(error.statusCode).send({ code: error.code, message: error.message });
      throw error;
    }
  });

  // autobyteus-944: how a pair with a node at `address` (a URL or `host[:port]`) would go; asked by the owner's window.
  app.get<{ Querystring: { address?: string } }>("/node-access/local-network", async (request) =>
    ({ localNetwork: await services.localNetworkOf(String(request.query.address ?? "")) }));

  // autobyteus-661 REQ-022 (Controlled by): the caller's own entry is `current`; the launch credential is listed for its holder.
  app.get("/node-access/owner-credentials", async (request) => {
    const identity = getClientIdentity(request);
    const caller = identity?.kind === "owner" ? identity.credentialId : null;
    return { credentials: await services.ownerCredentials.controllers(caller, () => services.launchController()) };
  });

  app.delete<{ Params: { credentialId: string } }>("/node-access/owner-credentials/:credentialId", async (request, reply) => {
    if (!(await services.ownerCredentials.revoke(request.params.credentialId))) {
      return reply.code(404).send({ code: "NODE_CREDENTIAL_NOT_FOUND", message: "This owner credential does not exist." });
    }
    return reply.code(204).send();
  });
}
