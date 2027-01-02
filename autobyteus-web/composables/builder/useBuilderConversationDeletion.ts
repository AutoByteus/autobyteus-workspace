import { storeToRefs } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { useTaskWorkerTasks } from '~/composables/projects/useTaskWorkerTasks';
import { useDelegatedLaunchDraftStore } from '~/stores/delegatedLaunchDraftStore';
import { builderChildren } from '~/stores/builderConversationStatus';
import { isDelegatedRunLive } from '~/services/runConfigEditing/delegatedRunLiveness';
import { useRunTreeStore } from '~/stores/runTreeStore';
import { useLocalization } from '~/composables/useLocalization';
import { useToasts } from '~/composables/useToasts';
import { useWorkspaceHistoryMutations } from '~/composables/useWorkspaceHistoryMutations';
import { useAgentRunStore } from '~/stores/agentRunStore';
import { useAgentTeamRunStore } from '~/stores/agentTeamRunStore';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import type { RunListEntry } from '~/utils/runListProjection';

/**
 * Deleting a conversation of the Agent Builder (autobyteus-927): he is asked, a run that is alive is stopped first, the
 * open one is left, and then it is deleted as every run is. A refused stop or delete says so and the row stays.
 */
export const useBuilderConversationDeletion = (params: {
  /** The conversation is the open one. */
  isOpen: (runId: string) => boolean;
  /** Leaves the open conversation for the Agent Builder's main page. */
  leave: () => Promise<unknown>;
}) => {
  const { addToast } = useToasts();
  const runHistoryStore = useRunHistoryStore();
  const agentRunStore = useAgentRunStore();
  const teamRunStore = useAgentTeamRunStore();
  const { stopPendingTeamIds } = storeToRefs(teamRunStore);
  const mutations = useWorkspaceHistoryMutations({
    terminateRun: (runId) => agentRunStore.terminateRun(runId),
    terminateTeamRun: (teamRunId) => teamRunStore.terminateTeamRun(teamRunId),
    // The composable's other operations are not offered on these rows.
    removeDraftRun: async () => false,
    deleteRun: (runId) => runHistoryStore.deleteRun(runId),
    deleteTeamRun: (teamRunId) => runHistoryStore.deleteTeamRun(teamRunId),
    deleteAgentOrgRun: async () => false,
    archiveRun: async () => false,
    archiveTeamRun: async () => false,
    archiveAgentOrgRun: async () => false,
    addToast: (message, type) => addToast(message, type === 'warning' ? 'info' : type),
    stopPendingTeamIds,
  });

  /** The conversation he is being asked about. */
  const asked = shallowRef<RunListEntry | null>(null);
  const deleting = ref(false);

  const { t } = useLocalization();
  const liveChildren = (runId: string) => {
    const root = { rootKind: 'AGENT' as const, rootRunId: runId };
    return builderChildren(runId).flatMap(({ row }) => {
      const reference = row.teamRunIdForNode ? { teamRunId: row.teamRunIdForNode }
        : row.agentRunId ? { agentRunId: row.agentRunId } : null;
      return reference && isDelegatedRunLive(root, reference) ? [{ root, reference, row }] : [];
    });
  };
  const working = computed(() => asked.value?.kind === 'agent' ? liveChildren(asked.value.runId) : []);
  const { taskOf } = useTaskWorkerTasks(() => working.value.map(child => child.row));
  const part = computed(() => working.value[0] ? taskOf(working.value[0].row)?.title ?? null : null);

  const confirm = async (): Promise<void> => {
    const entry = asked.value;
    asked.value = null;
    if (!entry || entry.kind === 'org' || deleting.value) return;
    deleting.value = true;
    try {
      const { runId } = entry;
      if (entry.isActive) {
        const stopped = entry.kind === 'team' ? await mutations.stopTeam(runId) : await mutations.stopRun(runId);
        if (!stopped) return;
      }
      if (entry.kind === 'agent' && entry.run.hasCollaboration) {
        const trees = useRunTreeStore();
        const ref = { kind: 'agent' as const, runId };
        if (!trees.hasTree(ref)) await trees.read(ref);
        if (!trees.hasTree(ref)) return void addToast(t('appBuilder.unread'), 'error');
        const delegated = useDelegatedLaunchDraftStore();
        for (const { root, reference } of liveChildren(runId)) {
          if (!await delegated.stop(root, reference)) {
            addToast(delegated.stopFeedback?.message ?? t('appBuilder.stopFailed'), 'error');
            return;
          }
        }
      }
      // Leaving first, so the run view never sees its run vanish.
      if (params.isOpen(runId)) await params.leave();
      await mutations.deleteStored(entry.kind === 'team' ? { kind: 'team', teamRunId: runId } : { kind: 'agent', runId });
    } finally {
      deleting.value = false;
    }
  };

  return {
    asked, part,
    ask: (entry: RunListEntry): void => { asked.value = entry; },
    cancel: (): void => { asked.value = null; },
    confirm,
  };
};
