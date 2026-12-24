import "reflect-metadata";
import type { FastifyInstance } from "fastify";
import mercurius from "mercurius";
import { restrictToPermittedClients } from "../security/graphql-operation-permissions.js";
import { getClientIdentity, registerOpenSocket } from "../security/node-access-gate.js";
import { buildGraphqlSchema } from "./schema.js";
import { createGraphqlRequestContext, type GraphqlServices } from "./graphql-request-context.js";

type SubscriptionSocketContext = { unregisterOpenSocket?: () => void };

export async function registerGraphql(app: FastifyInstance, services: GraphqlServices): Promise<void> {
  const schema = await buildGraphqlSchema();
  // Which client kinds may run which operation (NA-7): every request to the served schema passes it.
  restrictToPermittedClients(schema);
  await app.register(mercurius, {
    schema,
    path: "/graphql",
    // A subscription socket registers under the identity the node access gate set on its upgrade, so a revocation
    // closes it (NA-11).
    subscription: {
      context: (socket, request) => ({
        ...services,
        clientIdentity: getClientIdentity(request),
        unregisterOpenSocket: registerOpenSocket(request, socket),
      }),
      onDisconnect: (context) => (context as SubscriptionSocketContext).unregisterOpenSocket?.(),
    },
    context: createGraphqlRequestContext(services),
  });
}
