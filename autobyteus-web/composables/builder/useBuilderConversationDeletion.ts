import { storeToRefs } from 'pinia';
import { ref, shallowRef } from 'vue';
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

  const confirm = async (): Promise<void> => {
    const entry = asked.value;
    asked.value = null;
    if (!entry || entry.kind === 'org' || deleting.value) return;
    deleting.value = true;
    try {
      const { runId } = entry;
      if (entry.isActive) {
        const stopped = entry.kind === 'team' ? await mutations.onTerminateTeam(runId) : await mutations.onTerminateRun(runId);
        if (!stopped) return;
      }
      // Leaving first, so the run view never sees its run vanish.
      if (params.isOpen(runId)) await params.leave();
      await mutations.deleteStored(entry.kind === 'team' ? { kind: 'team', teamRunId: runId } : { kind: 'agent', runId });
    } finally {
      deleting.value = false;
    }
  };

  return {
    asked,
    ask: (entry: RunListEntry): void => { asked.value = entry; },
    cancel: (): void => { asked.value = null; },
    confirm,
  };
};
