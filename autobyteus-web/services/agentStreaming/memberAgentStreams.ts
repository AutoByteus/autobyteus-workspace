import type { AgentContext } from '~/types/agent/AgentContext';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { createAgentRunStream, type AgentRunStream } from './agentRunStreamReconnection';
import type { MemberStreamRoot } from './AgentStreamingService';
import type { AgentRunReadSubject } from '~/types/agent/agentRunReadSubject';

/** A member as its reads name it: a Team's member or an Org's, with its address and run (autobyteus-688 C-6). */
export type MemberReadSubject = Extract<AgentRunReadSubject, { kind: 'teamMember' | 'agentOrgMember' }>;

/** The root a member's own stream names it with. */
export const memberRootOf = (subject: MemberReadSubject): MemberStreamRoot => subject.kind === 'teamMember'
  ? { kind: 'agent_team', runId: subject.teamRunId } : { kind: 'agent_org', runId: subject.orgRunId };

/**
 * autobyteus-688 C-6: a Team's or Org's shown member is folded from its own stream (`/ws/agent/:agentRunId` named with its
 * root), as a standalone run is: its snapshot, then its numbered frames. One per root view: showing another member, or
 * leaving the view, closes it. Its commands go on the root's stream (the root owns admission and restore).
 *
 * DEC-016: a member's open is a selection whose success point is its stream's first applied snapshot. The member being
 * opened has its own stream beside the shown one until then; at its first snapshot the caller commits (focuses), and
 * only then does it replace the shown member. A refusal, a stream lost or a snapshot not applied before that fails the
 * open and keeps the shown member; after it, a lost connection is the stream's own reconnection.
 */
type Entry = Readonly<{ agentRunId: string; context: AgentContext; stream: AgentRunStream }>;

const shown = new Map<string, Entry>();
/** Each root's member being opened, with how its open ends: before its first snapshot only. */
const opening = new Map<string, Entry & Readonly<{ end: (failure: Error | null) => void; outcome: Promise<void> }>>();
const keyOf = (root: MemberStreamRoot): string => `${root.kind}:${root.runId}`;
/** The page's session ended (its credential is gone): no member stream opens until it pairs again (F-API-9). */
let sessionEnded = false;

/** A member's open that failed before its first snapshot (DEC-016): the selection fails, the shown member stays. */
export class MemberOpenFailedError extends Error {
  constructor(agentRunId: string, reason: string) {
    super(`AgentRun '${agentRunId}' could not be opened: ${reason}.`);
  }
}

/** Another open of the same root's member came first, or its view was released: this one is dropped. */
export class MemberOpenSupersededError extends Error {
  constructor(agentRunId: string) {
    super(`The open of AgentRun '${agentRunId}' was superseded.`);
  }
}

const close = (entry: Entry): void => {
  entry.stream.reconnection.dispose();
  entry.stream.service.disconnect();
};

/**
 * Shows the member `subject` in `context` (its view in its Team or Org) from its own stream; its snapshot reads its file
 * changes by its kind (F-API-7). Resolves once the
 * member is shown: at its first applied snapshot `commit` runs (the caller's focus; it may throw, as when its selection
 * moved on, which drops the open), then the member replaces the shown one. Rejects with `MemberOpenFailedError` when the
 * open fails before that, and with `MemberOpenSupersededError` when another open of the root's member supersedes it.
 * The same member in the same view keeps its stream and commits at once; an open of it in flight is joined.
 */
export const showMemberStream = (
  subject: MemberReadSubject,
  context: AgentContext,
  options: Readonly<{ commit?: () => void }> = {},
): Promise<void> => {
  const root = memberRootOf(subject);
  const agentRunId = subject.agentRunId;
  const key = keyOf(root);
  if (sessionEnded) return Promise.reject(new MemberOpenFailedError(agentRunId, 'the session ended'));
  const pending = opening.get(key);
  if (pending && pending.agentRunId === agentRunId && pending.context === context) {
    return pending.outcome.then(() => { options.commit?.(); });
  }
  if (pending) pending.end(new MemberOpenSupersededError(pending.agentRunId));
  const current = shown.get(key);
  if (current && current.agentRunId === agentRunId && current.context === context) {
    try {
      options.commit?.();
    } catch (error) {
      return Promise.reject(error);
    }
    current.stream.reconnection.requestConnect();
    return Promise.resolve();
  }
  const stream = createAgentRunStream(agentRunId, useWindowNodeContextStore().getBoundEndpoints().agentWs, { memberRoot: root, readSubject: subject },
    () => (opening.get(key)?.stream === stream || shown.get(key)?.stream === stream ? context : null));
  const entry: Entry = Object.freeze({ agentRunId, context, stream });
  let settle!: (failure: Error | null) => void;
  const outcome = new Promise<void>((resolve, reject) => {
    settle = (failure) => (failure ? reject(failure) : resolve());
  });
  let ended = false;
  const end = (failure: Error | null): void => {
    if (ended) return;
    ended = true;
    stopListening();
    if (opening.get(key)?.stream === stream) opening.delete(key);
    let error = failure;
    if (!error) {
      try { options.commit?.(); } catch (thrown) { error = thrown instanceof Error ? thrown : new Error(String(thrown)); }
    }
    if (error) {
      close(entry);
      settle(error);
      return;
    }
    const previous = shown.get(key);
    shown.set(key, entry);
    if (previous) close(previous);
    settle(null);
  };
  const stopListening = stream.service.onConnectionChange((event) => {
    if (event.kind === 'snapshot') end(null);
    else if (event.kind === 'snapshot_failed') end(new MemberOpenFailedError(agentRunId, event.error.message));
    else if (event.kind === 'lost') end(new MemberOpenFailedError(agentRunId, event.retryable ? 'its stream was lost' : 'its node refused it'));
  });
  opening.set(key, Object.freeze({ ...entry, end, outcome }));
  stream.reconnection.requestConnect();
  return outcome;
};

/** The view of `root` is gone (closed, released): its member stream closes, and a member being opened is dropped. */
export const releaseMemberStream = (root: MemberStreamRoot): void => {
  const key = keyOf(root);
  const pending = opening.get(key);
  if (pending) pending.end(new MemberOpenSupersededError(pending.agentRunId));
  const current = shown.get(key);
  if (!current) return;
  shown.delete(key);
  close(current);
};

/**
 * The page's session ended (autobyteus-435 REQ-010 (b), autobyteus-688 F-API-9): every member stream closes, a member being
 * opened is dropped, and no member stream opens again until `resumeMemberStreams` (a new pairing).
 */
export const releaseAllMemberStreams = (): void => {
  sessionEnded = true;
  for (const pending of [...opening.values()]) pending.end(new MemberOpenSupersededError(pending.agentRunId));
  for (const entry of [...shown.values()]) close(entry);
  shown.clear();
};

/** The page is paired again: member streams may open. */
export const resumeMemberStreams = (): void => { sessionEnded = false; };

/** The member `root`'s view shows from its own stream now, if any. */
export const shownMemberOf = (root: MemberStreamRoot): string | null => shown.get(keyOf(root))?.agentRunId ?? null;
