import type { GraphqlRequestContext } from "./graphql-request-context.js";

/** A read open to every credential may still keep a detail for the owner (autobyteus-816: it may name node paths). */
export const isOwner = (context: GraphqlRequestContext): boolean => context.clientIdentity?.kind === "owner";
