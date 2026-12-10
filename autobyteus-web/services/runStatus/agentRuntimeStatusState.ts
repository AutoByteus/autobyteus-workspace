import type { AgentContext } from '~/types/agent/AgentContext';
import type { AgentRunState } from '~/types/agent/AgentRunState';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { AgentStatusPayload } from '~/services/agentStreaming/protocol/messageTypes';
import { normalizeAgentRuntimeStatus } from '~/services/runHydration/runtimeStatusNormalization';
import { useAgentBackgroundTaskStore } from '~/stores/agentBackgroundTaskStore';
import { clearInputStateEntries } from '~/services/agentStreaming/pendingTray';

type RuntimeStatusTarget = AgentContext | AgentRunState;

const isAgentContext = (target: RuntimeStatusTarget): target is AgentContext =>
  typeof target === 'object' && target !== null && 'state' in target;

const resolveState = (target: RuntimeStatusTarget): AgentRunState =>
  isAgentContext(target) ? target.state : target;

/** A status's running background task count: a positive safe integer, else 0 (autobyteus-448). */
const backgroundTasksRunningOf = (value: unknown): number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0;

/**
 * The one owner of "the run ended" for its background tasks (autobyteus-654 L2): when a run's status becomes Offline,
 * every task of it still shown running ends, whether or not the Activity panel is open. With a previous status, only a
 * change from a non-Offline one counts (a snapshot that only confirms Offline changes nothing); a Stop, terminate or
 * list-sweep cleanup that applies Offline passes none.
 */
const endRunTasksOnOffline = (state: AgentRunState, previousStatus?: AgentStatus): void => {
  if (state.currentStatus !== AgentStatus.Offline || previousStatus === AgentStatus.Offline) return;
  useAgentBackgroundTaskStore().endRunningTasksForRunEnd(state.runId);
};

export const isCanonicalAgentStatus = (status: unknown): status is AgentStatus =>
  status === AgentStatus.Offline ||
  status === AgentStatus.Initializing ||
  status === AgentStatus.Idle ||
  status === AgentStatus.Running ||
  status === AgentStatus.Error;

export const preserveCanonicalAgentStatus = (status: unknown): AgentStatus =>
  isCanonicalAgentStatus(status) ? status : AgentStatus.Offline;

export const applyLiveAgentStatusEvent = (
  context: AgentContext,
  payload: AgentStatusPayload,
): boolean => {
  const block = context.state.inputProjection ? context.state.recoverableBlock : payload.recoverableBlock ?? null;
  const nextStatus = block && block.state !== 'recovering' ? AgentStatus.Error : normalizeAgentRuntimeStatus(payload.status);
  const backgroundTasksRunning = backgroundTasksRunningOf(payload.background_tasks_running);
  const lastTurnFailed = payload.last_turn_failed === true;
  const previousStatus = context.state.currentStatus;
  const changed = previousStatus !== nextStatus || context.submissionPending
    || context.state.backgroundTasksRunning !== backgroundTasksRunning || context.state.lastTurnFailed !== lastTurnFailed;
  context.state.recoverableBlock = block;
  context.state.currentStatus = nextStatus;
  context.state.backgroundTasksRunning = backgroundTasksRunning;
  context.state.lastTurnFailed = lastTurnFailed;
  context.submissionPending = false;
  endRunTasksOnOffline(context.state, previousStatus);
  return changed;
};

export const applyMemberOrHistoryStatusSnapshot = (
  target: RuntimeStatusTarget,
  status: string | AgentStatus | null | undefined,
  options: { preserveCurrentStatus?: boolean; lastTurnFailed?: boolean } = {},
): void => {
  if (options.preserveCurrentStatus === true) {
    return;
  }
  const state = resolveState(target);
  const previousStatus = state.currentStatus;
  const next = normalizeAgentRuntimeStatus(status);
  state.currentStatus = next;
  // A history status carries the open failure beside it (autobyteus-83); none when the list item did not say.
  state.lastTurnFailed = options.lastTurnFailed === true;
  // A history status carries no count: a live run's comes with its stream's status; an offline run has none.
  if (next === AgentStatus.Offline) state.backgroundTasksRunning = 0;
  endRunTasksOnOffline(state, previousStatus);
};

export const applyOfflineOrTerminalCleanup = (
  target: RuntimeStatusTarget,
  status: string | AgentStatus | null | undefined = AgentStatus.Offline,
): void => {
  resolveState(target).currentStatus = normalizeAgentRuntimeStatus(status, AgentStatus.Offline);
  // Only an applied Offline ends the run's tasks: after a failed send (Error) the member may still be running them.
  endRunTasksOnOffline(resolveState(target));
  resolveState(target).backgroundTasksRunning = 0;
  resolveState(target).recoverableBlock = null;
  resolveState(target).inputProjection = null;
  clearInputStateEntries(resolveState(target));
  if (isAgentContext(target)) {
    target.submissionPending = false;
  }
};

export const initializeRuntimeStatusState = (
  state: AgentRunState,
  status: string | AgentStatus | null | undefined = AgentStatus.Offline,
  lastTurnFailed = false,
): void => {
  state.currentStatus = normalizeAgentRuntimeStatus(status, AgentStatus.Offline);
  state.lastTurnFailed = lastTurnFailed;
};
