/** The demo node's WebSocket streams (autobyteus-279), one session per route. */
import type { DemoStreamSession } from '../demoTransport';
import { openAgentCollaborationStream } from './agentCollaborationStream';
import { demoStreamError, openAgentStream } from './agentStream';
import { openFileExplorerStream } from './fileExplorerStream';
import { openNodeDesktopStream } from './rfbServer';
import { openOrgStream } from './orgStream';
import { openRunStatusStream } from './runStatusStream';
import { openTeamStream } from './teamStream';
import { DEMO_WORKSPACE_ID } from '../graphql/definitions';
import type { DemoRun, DemoWorld } from '../world/DemoWorld';

export type DemoStreamContext = {
  url: URL;
  world: DemoWorld;
  send(data: string | Uint8Array): void;
  close(code: number, reason: string): void;
};

type DemoStreamRoute = { match(pathname: string): RegExpExecArray | null; open(context: DemoStreamContext, match: RegExpExecArray): DemoStreamSession };

const route = (pattern: RegExp, open: DemoStreamRoute['open']): DemoStreamRoute => ({ match: (pathname) => pattern.exec(pathname), open });

/**
 * A node change feed the demo's world never changes (the sample world's definitions and projects are fixed): one
 * `connected` frame on open, as the node sends on every connect (`services/nodeChangeFeed`).
 */
const changeFeedThatNeverChanges = (context: DemoStreamContext): DemoStreamSession => ({
  opened: () => context.send(JSON.stringify({ type: 'connected' })),
  received: () => undefined,
});

/** The demo's agents ask nothing of the user (autobyteus-1016): the node's list on open is empty and never changes. */
const noUserActionRequests = (context: DemoStreamContext): DemoStreamSession => ({
  opened: () => context.send(JSON.stringify({ type: 'USER_ACTION_REQUESTS', payload: { requests: [] } })),
  received: () => undefined,
});

/** A run the world does not have: the node closes the socket, as for a run it does not know. */
const unknownRun = (context: DemoStreamContext, runId: string): DemoStreamSession => {
  console.error(`[demo] no run ${runId} for ${context.url.pathname}`);
  setTimeout(() => context.close(4004, 'run not found'), 0);
  return { received: () => undefined };
};

/** A member's root named partly or wrongly: `ERROR AGENT_NOT_FOUND`, then the socket closes, as the node's route answers it. */
const rootNamedPartly = (context: DemoStreamContext, agentRunId: string): DemoStreamSession => {
  context.send(JSON.stringify(demoStreamError('AGENT_NOT_FOUND', `Agent run '${agentRunId}' not found: its root is named partly or wrongly.`)));
  setTimeout(() => context.close(4004, 'run not found'), 0);
  return { received: () => undefined };
};

const MEMBER_ROOT_KINDS: Record<string, DemoRun['kind']> = { agent_team: 'team', agent_org: 'org' };

/**
 * `/ws/agent/:agentRunId` (autobyteus-738 D-4), as the node's route reads it (`api/websocket/agent.ts`, `agent-stream-members.ts`):
 * without a root, a standalone (or delegated) agent run; with `root_kind=agent_team|agent_org` and `root_run_id`, a member of
 * that Team or Org run (688 C-6). A root named partly or wrongly, or one that does not hold the agent, is not found.
 */
const openAgentRoute = (context: DemoStreamContext, agentRunId: string): DemoStreamSession => {
  const rootKind = context.url.searchParams.get('root_kind');
  const rootRunId = context.url.searchParams.get('root_run_id');
  const agent = context.world.agent(agentRunId);
  if (rootKind === null && rootRunId === null) {
    return agent && agent.run.kind === 'agent' ? openAgentStream(context, agent) : unknownRun(context, agentRunId);
  }
  const kind = rootKind === null ? undefined : MEMBER_ROOT_KINDS[rootKind];
  if (!kind || !rootRunId?.trim()) return rootNamedPartly(context, agentRunId);
  if (!agent || agent.run.kind !== kind || agent.run.runId !== rootRunId.trim()) return unknownRun(context, agentRunId);
  return openAgentStream(context, agent, { member: true });
};

const routes: DemoStreamRoute[] = [
  route(/^\/ws\/agent-package-definitions$/, changeFeedThatNeverChanges),
  route(/^\/ws\/projects$/, changeFeedThatNeverChanges),
  route(/^\/ws\/run-status$/, openRunStatusStream),
  route(/^\/ws\/user-action-requests$/, noUserActionRequests),
  route(/^\/ws\/node-desktop$/, (context) => openNodeDesktopStream(context)),
  route(/^\/ws\/file-explorer\/([^/]+)$/, (context, match) => {
    const workspaceId = decodeURIComponent(match[1]!);
    return workspaceId === DEMO_WORKSPACE_ID ? openFileExplorerStream(context, workspaceId) : unknownRun(context, workspaceId);
  }),
  route(/^\/ws\/agent\/([^/]+)$/, (context, match) => openAgentRoute(context, decodeURIComponent(match[1]!))),
  route(/^\/ws\/agent-team\/([^/]+)$/, (context, match) => {
    const run = context.world.run(decodeURIComponent(match[1]!));
    if (!run || run.kind !== 'team') return unknownRun(context, match[1]!);
    return openTeamStream(context, run);
  }),
  route(/^\/ws\/agent-org\/([^/]+)$/, (context, match) => {
    const run = context.world.run(decodeURIComponent(match[1]!));
    if (!run || run.kind !== 'org') return unknownRun(context, match[1]!);
    return openOrgStream(context, run);
  }),
  route(/^\/ws\/agent-collaboration\/([^/]+)$/, (context, match) => {
    const run = context.world.run(decodeURIComponent(match[1]!));
    if (!run || run.kind !== 'agent') return unknownRun(context, match[1]!);
    return openAgentCollaborationStream(context, run);
  }),
];

export const openDemoStream = (
  url: URL,
  world: DemoWorld,
  send: (data: string | Uint8Array) => void,
  close: (code: number, reason: string) => void,
): DemoStreamSession | null => {
  for (const candidate of routes) {
    const match = candidate.match(url.pathname);
    if (match) return candidate.open({ url, world, send, close }, match);
  }
  return null;
};
