import type { FastifyInstance, FastifyReply } from "fastify";
import { ExtensionError } from "../../extensions/domain/extension-error.js";
import type { NodeInfoResponder } from "../../private-network/node-info-responder.js";
import type { PrivateNetworkPhones } from "../../private-network/private-network-phones.js";
import { PrivateNetworkUnavailableError, type PrivateNetworkRole } from "../../private-network/private-network-role.js";
import { ProviderSwitchError, type ProviderSwitch } from "../../private-network/provider-switch.js";
import { getPrivateNetworkCaller } from "../security/node-access-gate.js";

/**
 * The private network's routes (autobyteus-661).
 *
 * - `POST /rest/remote/info` is exempt (a node that is not a peer asks it): a visible node answers `{nodeId, name}`; a
 *   node that is not visible answers exactly as a server without the route, so it cannot be told apart from a machine
 *   without AutoByteus (contract §2).
 * - `GET /rest/private-network/relay` is the owner's (route table): the network relay's port and credential, which the
 *   desktop's proxy uses to reach private addresses through this node (design DS-7). Without a private network: 409
 *   `PRIVATE_NETWORK_NOT_SET_UP`; an extension that cannot answer: 502 with its reason.
 * - `GET /rest/private-network/provider-switch?to=<id>` and `POST /rest/private-network/provider-switch {to, address?}`
 *   are the owner's (autobyteus-736 C-5, C-6): what a switch would change, with the last switch's result; and the switch,
 *   which answers 202 once started and finishes on the node. A refusal changes nothing: 409 with its code.
 * - `GET /rest/private-network/phones` and `POST /rest/private-network/phones {device?}` are the owner's
 *   (autobyteus-945 C-6): the phones of an owner-run network, and a new phone's code (or a new code for one). The code is
 *   a secret: never stored by a browser, never logged. Refused on a computer that is not the server, or whose address is
 *   not known: 409 `notServer` / `noAddress`.
 */
export async function registerPrivateNetworkRoutes(
  app: FastifyInstance,
  dependencies: Readonly<{
    info: NodeInfoResponder; role: Pick<PrivateNetworkRole, "relay">; providerSwitch: Pick<ProviderSwitch, "preview" | "start">;
    phones: Pick<PrivateNetworkPhones, "add" | "list">;
  }>,
): Promise<void> {
  app.post("/remote/info", async (request, reply) => {
    const answer = await dependencies.info.answer(getPrivateNetworkCaller(request), request.socket.remoteAddress ?? null);
    if (answer) return answer;
    return reply.code(404).send({ message: `Route POST:${request.url} not found`, error: "Not Found", statusCode: 404 });
  });

  app.get("/private-network/relay", async (_request, reply) => roleAnswer(reply, async () => {
    const relay = await dependencies.role.relay();
    reply.header("cache-control", "no-store");
    return { port: relay.port, credential: relay.credential };
  }));

  app.get("/private-network/phones", async (_request, reply) => roleAnswer(reply, async () => {
    reply.header("cache-control", "no-store");
    return dependencies.phones.list();
  }));

  app.post("/private-network/phones", async (request, reply) => {
    const device = ((request.body && typeof request.body === "object" ? request.body : {}) as { device?: unknown }).device ?? null;
    if (!(device === null || (typeof device === "string" && device.length > 0 && device.length <= 512))) {
      return reply.code(400).send({ code: "PHONE_INVALID", message: "Name the phone by its device id." });
    }
    return roleAnswer(reply, async () => {
      const code = await dependencies.phones.add(device);
      reply.header("cache-control", "no-store");
      if ("refused" in code) return reply.code(409).send({ code: code.refused });
      return code;
    });
  });

  app.get("/private-network/provider-switch", async (request, reply) => {
    const to = (request.query as { to?: unknown } | null)?.to;
    if (typeof to !== "string" || !to) return reply.code(400).send({ code: "PROVIDER_SWITCH_INVALID", message: "Name the network provider to switch to." });
    reply.header("cache-control", "no-store");
    return switchRefusal(reply, () => dependencies.providerSwitch.preview(to));
  });

  app.post("/private-network/provider-switch", async (request, reply) => {
    const body = (request.body && typeof request.body === "object" ? request.body : {}) as Record<string, unknown>;
    const address = body.address ?? null;
    if (typeof body.to !== "string" || !body.to || !(address === null || typeof address === "string")) {
      return reply.code(400).send({ code: "PROVIDER_SWITCH_INVALID", message: "Name the network provider to switch to." });
    }
    const to = body.to;
    return switchRefusal(reply, async () => {
      await dependencies.providerSwitch.start(to, address);
      return reply.code(202).send({ started: true });
    });
  });
}

/** A request the private network's provider answers: 409 while none is set up, 502 when it cannot answer. */
const roleAnswer = async <T>(reply: FastifyReply, operation: () => Promise<T>): Promise<T | FastifyReply> => {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof PrivateNetworkUnavailableError) {
      return reply.code(error.code === "PRIVATE_NETWORK_NOT_SET_UP" ? 409 : 502).send({ code: error.code, message: error.message });
    }
    if (error instanceof ExtensionError) return reply.code(502).send({ code: error.code, message: error.message });
    throw error;
  }
};

const switchRefusal = async <T>(reply: FastifyReply, operation: () => Promise<T>): Promise<T | FastifyReply> => {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof ProviderSwitchError) return reply.code(409).send({ code: error.code, message: error.message });
    if (error instanceof ExtensionError) return reply.code(409).send({ code: error.code, message: error.message });
    throw error;
  }
};
