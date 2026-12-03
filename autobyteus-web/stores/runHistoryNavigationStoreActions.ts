import { useWorkspaceStore } from '~/stores/workspace';
import { topLevelRunSources } from '~/stores/topLevelRunSources';
import type { AgentOrgRunHistoryItem, RunHistoryWorkspaceGroup } from './runHistoryTypes';
import type { RunNavigationEffect } from '~/services/agentStreaming/agentStreamMutationEffects';
import {
  buildRunHistoryNavigationProjection,
  type RunHistoryNavigationProjectionState,
} from './runHistoryNavigationProjection';
import {
  applyRunActivityToProjection,
  applyRunNavigationEffectToProjection,
  isLaterRunActivity,
  type RunNavigationTarget,
} from './runHistoryNavigationPatches';
import type { RunStatusRunRef } from '@autobyteus/collaboration-stream-contracts';

export interface RunHistoryNavigationStoreState {
  workspaceGroups: RunHistoryWorkspaceGroup[];
  agentAvatarByDefinitionId: Record<string, string>;
  navigationProjection: RunHistoryNavigationProjectionState | null;
  navigationTopologyRevision: number;
  navigationPatchRevision: number;
  agentOrgHistory: AgentOrgRunHistoryItem[];
}

export const refreshRunNavigationTopologyForStore = (
  store: RunHistoryNavigationStoreState,
  _reason: string,
): void => {
  const workspaceStore = useWorkspaceStore();
  // The same top-level runs as the phone's run tree (CR-461-053): no retired run, no delegated run opened from its view.
  const topLevel = topLevelRunSources(store.workspaceGroups);
  store.navigationProjection = buildRunHistoryNavigationProjection({
    ...topLevel,
    agentAvatarByDefinitionId: store.agentAvatarByDefinitionId,
    allWorkspaces: workspaceStore.allWorkspaces,
    workspacesById: workspaceStore.workspaces,
    agentOrgHistory: store.agentOrgHistory,
  }, store.navigationProjection);
  store.navigationTopologyRevision += 1;
};

const ensureProjection = (store: RunHistoryNavigationStoreState): RunHistoryNavigationProjectionState => {
  if (!store.navigationProjection) refreshRunNavigationTopologyForStore(store, 'lazy-seed');
  return store.navigationProjection!;
};

export const applyRunNavigationEffectForStore = (
  store: RunHistoryNavigationStoreState,
  target: RunNavigationTarget,
  effect: RunNavigationEffect,
): boolean => {
  const result = applyRunNavigationEffectToProjection(ensureProjection(store), target, effect);
  if (result.rebuild) {
    refreshRunNavigationTopologyForStore(store, 'run-outside-listed-folders');
    return true;
  }
  if (!result.changed) return false;
  store.navigationProjection = result.state;
  store.navigationPatchRevision += 1;
  return true;
};

/**
 * A listed run's last activity, as its node told it (autobyteus-688 C-8): an Agent run's or a Team's row in the list's
 * projection, an Org's history item; each keeps the later time, by minute.
 */
export const applyRunActivityForStore = (store: RunHistoryNavigationStoreState, run: RunStatusRunRef, lastActivityAt: string): boolean => {
  if (run.kind === 'agent_org') {
    const index = store.agentOrgHistory.findIndex((item) => item.rootRunId === run.runId);
    const item = index < 0 ? null : store.agentOrgHistory[index]!;
    if (!item || !isLaterRunActivity(item.lastActivityAt, lastActivityAt)) return false;
    const next = [...store.agentOrgHistory];
    next[index] = { ...item, lastActivityAt };
    store.agentOrgHistory = next;
    return true;
  }
  if (!store.navigationProjection) return false;
  const result = applyRunActivityToProjection(store.navigationProjection, { kind: run.kind, runId: run.runId }, lastActivityAt);
  if (!result.changed) return false;
  store.navigationProjection = result.state;
  store.navigationPatchRevision += 1;
  return true;
};
