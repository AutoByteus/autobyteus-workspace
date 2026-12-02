import type { AgentContext } from '~/types/agent/AgentContext';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { fetchRunFileChanges, hydrateRunFileChanges } from '~/services/runHydration/runFileChangeHydrationService';
import { emptyRunConversation } from '~/services/runHydration/runContextHydrationService';
import { trimToHistoryWindow } from './historyWindow';
import {
  primeRecentEventMonitorBaseline,
  resetRecentEventMonitorBaseline,
} from '~/services/eventMonitor/recentEventMonitorMutationCoordinator';
import { overlayPendingUserMessages } from './handlers/userMessageProjection';
import { handleAgentInputState } from './handlers/agentInputStateHandler';
import { foldAgentFrames } from './agentStreamMessageProjector';
import type { AgentStreamSnapshotPayload } from './protocol/agentStreamEnvelope';
import type { AgentRunReadSubject } from '~/types/agent/agentRunReadSubject';

/**
 * Applies an agent run's own stream snapshot (autobyteus-688 C-1): the view is replaced by the fold of its `frames` (the
 * stored window's history frames, then the unconfirmed turns' frames) with the run's input state, so a reload and a
 * live view are the same frames folded by the same handlers. The snapshot's frames get no live effect: they happened
 * before the view connected. The input state the snapshot carries is the node's current queued and held input
 * (autobyteus-540 D-8): it replaces what the page showed as pending; without one (a stopped run, a peer's relay) the
 * page keeps showing the pending input it had. The run's file changes are read again alongside, by its read subject:
 * a member's by its kind, as its view's (autobyteus-688 C-6; F-API-7), a peer's run none.
 */
export const applyAgentStreamSnapshot = (
  runId: string,
  context: AgentContext,
  snapshot: AgentStreamSnapshotPayload,
  readSubject: AgentRunReadSubject = { kind: 'run', runId },
): void => {
  const previous = context.state.conversation;
  useAgentActivityStore().clearActivities(runId);
  resetRecentEventMonitorBaseline(context);
  context.state.conversation = emptyRunConversation(runId, context.config);
  foldAgentFrames(context, snapshot.frames);
  if (snapshot.input_state !== null) {
    // The node's current input state, after the rows (it is the newest), at whatever revision: the frames after the
    // base keep later ones in order.
    context.state.inputProjection = null;
    handleAgentInputState(snapshot.input_state, context);
  } else {
    overlayPendingUserMessages(context.state.conversation, previous);
  }
  // The snapshot is the view's window (C-5): a page loaded before goes (DEC-006 as amended); its cursor reads before it.
  trimToHistoryWindow(context.state.conversation);
  context.state.historyCursor = snapshot.earlier;
  context.state.historyBeginningShown = false;
  context.state.earlierPagesLoaded = false;
  context.state.markEventMonitorPresentationChanged();
  primeRecentEventMonitorBaseline(context);
  if (readSubject.kind === 'peerRun') return;
  void fetchRunFileChanges(readSubject)
    .then((changes) => hydrateRunFileChanges(runId, changes))
    .catch((error: unknown) => console.warn(`Agent stream snapshot for '${runId}' could not read its file changes.`, error));
};
