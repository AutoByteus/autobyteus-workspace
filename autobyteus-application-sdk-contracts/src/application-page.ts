/**
 * Where a node serves one application's page (`GET /rest/applications/:applicationId/page`, Studio host ← node).
 * Both paths are REST/WebSocket-base-relative. `pagePath` is `/application-pages/<applicationId>/<pageToken>`: the page's
 * only node endpoints live under it, and the host builds the bootstrap transport from it. `entryAssetPath` is the page's
 * entry file under it, which the host loads in a sandboxed iframe. The page token changes when the node restarts.
 */
export type ApplicationPageDescriptor = Readonly<{
  pagePath: string;
  entryAssetPath: string;
}>;
