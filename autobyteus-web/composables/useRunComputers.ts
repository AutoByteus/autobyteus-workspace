import { computed, ref, shallowRef, watch } from 'vue';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { changesRunComputers } from '~/utils/computerToolResult';
import { fetchRunComputers, type RunComputer } from '~/utils/desktopStreamClient';

/** `loading`: no answer yet for this run; a refresh after an answer keeps showing it (its tiles stay connected). */
export type RunComputersStatus = 'loading' | 'loaded' | 'error';

/**
 * The computers the viewed run has on the bound node (autobyteus-739 DS-004). Only the node knows them (a computer
 * may go idle or vanish at a restart without any tool call), so the list is asked for when the panel mounts (the tab
 * opens), when the viewed run changes, when one of the run's `create_computer` / `destroy_computer` calls settles,
 * and when the panel calls `refresh` (a tile's stream ended as gone or disconnected).
 */
export function useRunComputers(runId: () => string | null) {
  const nodeContext = useWindowNodeContextStore();
  const activityStore = useAgentActivityStore();
  const computers = shallowRef<readonly RunComputer[]>([]);
  const status = ref<RunComputersStatus>('loading');
  let latestAsk = 0;

  const viewedRunId = computed(runId);
  const endpoints = computed(() => nodeContext.getBoundEndpoints());

  const refresh = async (): Promise<void> => {
    const ask = ++latestAsk;
    const id = viewedRunId.value;
    if (!id) {
      computers.value = [];
      status.value = 'loaded';
      return;
    }
    try {
      const listed = await fetchRunComputers(endpoints.value, id);
      if (ask !== latestAsk) return;
      computers.value = listed;
      status.value = 'loaded';
    } catch (error) {
      if (ask !== latestAsk) return;
      console.warn('[computers] could not ask the node for the run\'s computers:', error);
      status.value = 'error';
    }
  };

  /** The run's settled calls that add or remove a computer: a new one means the list may have changed. */
  const settledComputerCalls = computed(() => {
    const id = viewedRunId.value;
    if (!id) return [] as string[];
    return activityStore.getToolActivities(id)
      .filter((activity) => changesRunComputers(activity.toolName)
        && (activity.status === 'success' || activity.status === 'error'))
      .map((activity) => activity.invocationId);
  });

  watch([viewedRunId, () => endpoints.value.rest], () => {
    computers.value = [];
    status.value = 'loading';
    void refresh();
  }, { immediate: true });

  watch(settledComputerCalls, (now, before) => {
    if (now.some((invocationId) => !before.includes(invocationId))) void refresh();
  });

  return { computers, status, refresh };
}
