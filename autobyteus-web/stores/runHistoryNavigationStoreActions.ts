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
  /** The same rows, built from the runs of the Agent Builder only (autobyteus-927). */
  agentBuilderNavigationProjection: RunHistoryNavigationProjectionState | null;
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
  const { ordinary, agentBuilder } = topLevelRunSources(store.workspaceGroups);
  const build = (
    sources: typeof ordinary,
    agentOrgHistory: AgentOrgRunHistoryItem[],
    previous: RunHistoryNavigationProjectionState | null,
  ) => buildRunHistoryNavigationProjection({
    ...sources,
    agentAvatarByDefinitionId: store.agentAvatarByDefinitionId,
    allWorkspaces: workspaceStore.allWorkspaces,
    workspacesById: workspaceStore.workspaces,
    agentOrgHistory,
  }, previous);
  store.navigationProjection = build(ordinary, store.agentOrgHistory, store.navigationProjection);
  // An Agent Builder is an agent or a team, so its set has no Org run.
  store.agentBuilderNavigationProjection = build(agentBuilder, [], store.agentBuilderNavigationProjection);
  store.navigationTopologyRevision += 1;
};

/** The projection that holds a run: the Agent Builder's, else the ordinary one, which also answers for an unlisted run. */
const projectionKeyOf = (
  store: RunHistoryNavigationStoreState,
  kind: 'agent' | 'agent_team',
  runId: string,
): 'navigationProjection' | 'agentBuilderNavigationProjection' => {
  const builder = store.agentBuilderNavigationProjection;
  const held = kind === 'agent' ? builder?.runIndexById[runId] : builder?.teamIndexById[runId];
  return held ? 'agentBuilderNavigationProjection' : 'navigationProjection';
};

export const applyRunNavigationEffectForStore = (
  store: RunHistoryNavigationStoreState,
  target: RunNavigationTarget,
  effect: RunNavigationEffect,
): boolean => {
  if (!store.navigationProjection) refreshRunNavigationTopologyForStore(store, 'lazy-seed');
  const key = target.kind === 'standalone'
    ? projectionKeyOf(store, 'agent', target.runId)
    : projectionKeyOf(store, 'agent_team', target.teamRunId);
  const result = applyRunNavigationEffectToProjection(store[key]!, target, effect);
  if (result.rebuild) {
    refreshRunNavigationTopologyForStore(store, 'run-outside-listed-folders');
    return true;
  }
  if (!result.changed) return false;
  store[key] = result.state;
  store.navigationPatchRevision += 1;
  return true;
};

/**
 * A listed run's last activity, as its node told it (autobyteus-688 C-8): an Agent run's or a Team's row in the
 * projection that holds it, an Org's history item; each keeps the later time, by minute.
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
  const key = projectionKeyOf(store, run.kind, run.runId);
  const projection = store[key];
  if (!projection) return false;
  const result = applyRunActivityToProjection(projection, { kind: run.kind, runId: run.runId }, lastActivityAt);
  if (!result.changed) return false;
  store[key] = result.state;
  store.navigationPatchRevision += 1;
  return true;
};
