import { GraphQLError } from "graphql";
import type { GraphqlRequestContext } from "./graphql-request-context.js";

/**
 * Owner actions (node access model NA-7): GraphQL as a route is open to phones too, so an operation that changes the
 * node (extensions, application packages, pairing, the private network) refuses every credential but the owner's.
 */
export const requireOwner = (context: GraphqlRequestContext): void => {
  if (context.clientIdentity?.kind !== "owner") {
    throw new GraphQLError("This credential does not open this action.", { extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } });
  }
};
