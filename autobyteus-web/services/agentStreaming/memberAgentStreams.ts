import type { AgentContext } from '~/types/agent/AgentContext';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { createAgentRunStream, type AgentRunStream } from './agentRunStreamReconnection';
import type { MemberStreamRoot } from './AgentStreamingService';

/**
 * autobyteus-688 C-6: a Team's or Org's shown member is folded from its own stream (`/ws/agent/:agentRunId` named with its
 * root), as a standalone run is: its snapshot, then its numbered frames. One per root view: showing another member, or
 * leaving the view, closes it. Its commands go on the root's stream (the root owns admission and restore).
 */
type Shown = Readonly<{ agentRunId: string; context: AgentContext; stream: AgentRunStream }>;

const shown = new Map<string, Shown>();
const keyOf = (root: MemberStreamRoot): string => `${root.kind}:${root.runId}`;

const close = (entry: Shown): void => {
  entry.stream.reconnection.dispose();
  entry.stream.service.disconnect();
};

/**
 * Shows `agentRunId` of `root` in `context` (the member's view in its Team or Org): its own stream connects, and its
 * snapshot replaces the view. The same member in the same view keeps its stream; a rebuilt view (a new context) or
 * another member opens a new one.
 */
export const showMemberStream = (root: MemberStreamRoot, agentRunId: string, context: AgentContext): void => {
  const key = keyOf(root);
  const current = shown.get(key);
  if (current && current.agentRunId === agentRunId && current.context === context) {
    current.stream.reconnection.requestConnect();
    return;
  }
  if (current) close(current);
  const stream = createAgentRunStream(agentRunId, useWindowNodeContextStore().getBoundEndpoints().agentWs, { memberRoot: root },
    () => (shown.get(key)?.stream === stream ? context : null));
  shown.set(key, Object.freeze({ agentRunId, context, stream }));
  stream.reconnection.requestConnect();
};

/** The view of `root` is gone (closed, released): its member stream closes. */
export const releaseMemberStream = (root: MemberStreamRoot): void => {
  const current = shown.get(keyOf(root));
  if (!current) return;
  shown.delete(keyOf(root));
  close(current);
};

/** The member `root`'s view shows from its own stream now, if any. */
export const shownMemberOf = (root: MemberStreamRoot): string | null => shown.get(keyOf(root))?.agentRunId ?? null;
