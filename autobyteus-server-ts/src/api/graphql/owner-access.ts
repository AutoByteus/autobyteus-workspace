import { GraphQLError } from "graphql";
import type { GraphqlRequestContext } from "./graphql-request-context.js";

/** A read open to every credential may still keep a detail for the owner (autobyteus-816: it may name node paths). */
export const isOwner = (context: GraphqlRequestContext): boolean => context.clientIdentity?.kind === "owner";

/**
 * Owner actions (node access model NA-7): GraphQL as a route is open to phones too, so an operation that changes the
 * node (extensions, application packages, pairing, the private network) refuses every credential but the owner's.
 */
export const requireOwner = (context: GraphqlRequestContext): void => {
  if (!isOwner(context)) {
    throw new GraphQLError("This credential does not open this action.", { extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } });
  }
};
