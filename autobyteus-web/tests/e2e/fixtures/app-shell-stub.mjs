/**
 * What a node with nothing in it answers to the app shell, for probes that stand in for the node with routes.
 *
 * Register it before the probe's own routes: Playwright asks the route registered last first, so a probe's routes win
 * and pass on what they don't know with `route.fallback()`. This one is asked last, so it is the one place that knows
 * that nobody answered: it refuses the request and names it in `unanswered`, which the probe's closing check requires
 * to be empty.
 *
 * Only what the window or its navigation asks on a page without content is answered here. A question of a single
 * component stays with its probe.
 */

/** Asked by the app layout's navigation; answered only for a fixture page that uses that layout. */
const NAVIGATION_ANSWERS = {
  GetAgentDefinitions: { agentDefinitions: [] },
  GetAgentTeamDefinitions: { agentTeamDefinitions: [] },
  GetAgentOrgDefinitions: { agentOrgDefinitions: [] },
  GetAllWorkspaces: { workspaces: [] },
  ListWorkspaceRunHistory: { listWorkspaceRunHistory: [] },
  ListCollaborationRootHistory: { listCollaborationRootHistory: [] },
};
const RUNNING_APPLICATIONS = {
  type: 'RUNNING_APPLICATIONS',
  payload: { applications: [], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId: 'probe-node' },
};

const isNodePath = (pathname) => pathname === '/graphql' || pathname.startsWith('/rest/') || pathname.startsWith('/ws/');

const operationNameOf = (request) => {
  try { return request.postDataJSON()?.operationName ?? null; } catch { return null; }
};

/**
 * @param target a Playwright browser context or page
 * @param options `navigation`: the fixture page uses the app's layout. `server`: the probe has a server of its own
 *   behind the routes; what isn't answered here goes on to it, and that server reports what it doesn't know.
 * @returns `unanswered`, a live list of the requests nobody knew: the GraphQL operation's name, the method and path,
 *   or the socket's path.
 */
export async function answerAppShell(target, { navigation = false, server = false } = {}) {
  const unanswered = [];
  const report = (name) => { if (!unanswered.includes(name)) unanswered.push(name); };

  await target.route((url) => isNodePath(url.pathname), async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const operation = pathname === '/graphql' ? operationNameOf(request) : null;
    if (pathname === '/rest/health') return route.fulfill({ json: { status: 'ok' } });
    if (pathname === '/rest/voice-input') return route.fulfill({ json: { available: false } });
    if (navigation && operation && Object.hasOwn(NAVIGATION_ANSWERS, operation)) {
      return route.fulfill({ json: { data: NAVIGATION_ANSWERS[operation] } });
    }
    if (server) return route.fallback();
    report(operation ?? `${request.method()} ${pathname}`);
    return route.abort();
  });

  await target.routeWebSocket((url) => url.pathname.startsWith('/ws/'), (socket) => {
    const { pathname } = new URL(socket.url());
    if (pathname === '/ws/agent-package-definitions') return socket.send(JSON.stringify({ type: 'connected' }));
    // Accepted and silent: the window then asks no update queries.
    if (pathname === '/ws/update-notifications') return undefined;
    if (navigation && pathname === '/ws/applications/running') return socket.send(JSON.stringify(RUNNING_APPLICATIONS));
    if (server) return socket.connectToServer();
    report(pathname);
    return socket.close();
  });

  return { unanswered };
}
