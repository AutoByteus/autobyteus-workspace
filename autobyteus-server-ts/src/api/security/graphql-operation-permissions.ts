import type { FastifyReply } from "fastify";
import { GraphQLError, type GraphQLFieldResolver, type GraphQLObjectType, type GraphQLSchema, defaultFieldResolver } from "graphql";
import type { ClientIdentity } from "../../node-access/domain/client-identity.js";
import { NODE_ACCESS_REFUSALS } from "../../node-access/domain/node-access-refusal.js";
import { PHONE_MUTATIONS, PHONE_QUERIES } from "./phone-permissions.js";
import { logRequestRefusal } from "./request-refusal.js";

/**
 * The GraphQL part of the node's route permissions (node access model NA-7). GraphQL is one endpoint, so the gate
 * cannot see which operation a request asks for; this asks it of every root field, the one place where an operation
 * starts. The owner may run every operation and a phone the listed ones; anyone else, a request without an identity
 * included, runs none. A refused field's resolver never runs, and each refusal is one log line naming it (NA-13).
 */
type RequestContext = {
  clientIdentity?: ClientIdentity | null;
  /** Mercurius puts the reply in every HTTP request's context. */
  reply?: Pick<FastifyReply, "request">;
};

const restrictFields = (type: GraphQLObjectType | null | undefined, phoneFields: ReadonlySet<string>): void => {
  if (!type) return;
  for (const [name, field] of Object.entries(type.getFields())) {
    const resolve = (field.resolve ?? defaultFieldResolver) as GraphQLFieldResolver<unknown, unknown>;
    const listed = phoneFields.has(name);
    field.resolve = (source, args, context, info) => {
      const { clientIdentity: client, reply } = context as RequestContext;
      if (client?.kind !== "owner" && !(client?.kind === "phone" && listed)) {
        const refusal = NODE_ACCESS_REFUSALS.routeNotPermitted;
        // The schema's own name of the field, never the alias the request gave it.
        if (reply) logRequestRefusal(reply.request, refusal, `${type.name}.${name}`);
        throw new GraphQLError(refusal.message, { extensions: { code: refusal.code } });
      }
      return resolve(source, args, context, info);
    };
  }
};

/** Puts the permission check in front of every `Query` and `Mutation` field of the served schema. Called once. */
export const restrictToPermittedClients = (schema: GraphQLSchema): void => {
  restrictFields(schema.getQueryType(), PHONE_QUERIES);
  restrictFields(schema.getMutationType(), PHONE_MUTATIONS);
};
