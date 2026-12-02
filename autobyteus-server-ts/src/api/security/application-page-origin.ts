/**
 * The application page origin rule (node access model, application pages). An application page runs in an opaque origin,
 * so its requests carry `Origin: null`, which the node refuses everywhere except on the application page routes. Those
 * routes check the page token themselves; this rule never sees tokens.
 */

/** The page path of one application, as a route pattern: `/application-pages/<applicationId>/<pageToken>`. */
export const APPLICATION_PAGE_ROUTE_BASE = "/application-pages/:applicationId/:pageToken";

const PAGE_PATH_PREFIXES = ["/rest/application-pages/", "/ws/application-pages/"] as const;
const PAGE_ROUTE_PREFIXES = [`/rest${APPLICATION_PAGE_ROUTE_BASE}/`, `/ws${APPLICATION_PAGE_ROUTE_BASE}/`] as const;

/** A request path (without query) under an application page path. */
export const isApplicationPagePath = (path: string): boolean =>
  PAGE_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));

/**
 * Whether a request with `Origin: null` is admitted: by the registered route pattern it matched, which must be an
 * application page route; for `OPTIONS`, by its path, because preflights are answered before a specific route runs.
 * A preflight never runs a handler, so a path check grants at most a CORS answer the actual request must still earn.
 */
export const admitsApplicationPageOrigin = (request: Readonly<{
  method: string;
  /** The registered route pattern, or undefined when the request matched none. */
  route: string | undefined;
  /** The request path without query. */
  path: string;
}>): boolean => {
  if (request.method.toUpperCase() === "OPTIONS") return isApplicationPagePath(request.path);
  const route = request.route;
  return route !== undefined && PAGE_ROUTE_PREFIXES.some((prefix) => route.startsWith(prefix));
};
