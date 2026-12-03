const graphqlCode = (error: unknown): string | undefined =>
  (error as { graphQLErrors?: { extensions?: { code?: string } }[] })?.graphQLErrors?.[0]?.extensions?.code

/**
 * The node refused the request because this window holds no owner credential for it: a GraphQL answer with
 * `NODE_ROUTE_NOT_PERMITTED`, or a 401 or 403 (a GraphQL `networkError.statusCode`, or the `status` of an error from a REST client).
 */
export const isOwnerRefusal = (error: unknown): boolean => {
  const shape = error as { networkError?: { statusCode?: number }; status?: number | null } | null
  const status = shape?.networkError?.statusCode ?? shape?.status
  return graphqlCode(error) === 'NODE_ROUTE_NOT_PERMITTED' || status === 401 || status === 403
}

/** The code a node gave a refused request, for example `APPLICATION_NEEDS_NEWER_AUTOBYTEUS`. */
export const refusalCodeOf = graphqlCode

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))
