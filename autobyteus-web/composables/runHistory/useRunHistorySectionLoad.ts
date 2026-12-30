import { onBeforeUnmount, onMounted, watch } from 'vue';
import { useRunHistoryPolling } from '~/composables/runHistory/useRunHistoryPolling';
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore';
import { useAgentOrgDefinitionStore } from '~/stores/agentOrgDefinitionStore';
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore';
import { useRunHistoryStore } from '~/stores/runHistoryStore';

/**
 * The history load of a run section host (mobile-experience-redesign DS-001): the desktop run section and the phone
 * shell. It sets the read window, reads the history with the folder catalog and the agent, Team and Org definitions,
 * re-reads when the window changes, and polls every 5 s while `polling` is true. It owns no view state: the host gives
 * the window and when to poll.
 */
export const useRunHistorySectionLoad = (options: {
  window: () => number | null;
  polling: () => boolean;
}) => {
  const runHistoryStore = useRunHistoryStore();
  const agentDefinitionStore = useAgentDefinitionStore();
  const agentTeamDefinitionStore = useAgentTeamDefinitionStore();
  const agentOrgDefinitionStore = useAgentOrgDefinitionStore();

  /**
   * Sets the window and reads the history, the folder catalog and the definitions; settles when they are read (the
   * store shows any failure). No read decides anything about the connection (autobyteus-426 SR-008).
   */
  const load = async (): Promise<void> => {
    runHistoryStore.setHistoryWindow(options.window());
    await Promise.all([
      runHistoryStore.fetchTree().catch(() => undefined),
      runHistoryStore.loadWorkspaceCatalogForNavigation().catch(() => undefined),
      agentDefinitionStore.fetchAllAgentDefinitions().catch(() => undefined),
      agentTeamDefinitionStore.fetchAllAgentTeamDefinitions().catch(() => undefined),
      agentOrgDefinitionStore.fetchAll().catch(() => undefined),
    ]);
  };

  let resolveInitialLoad: () => void = () => undefined;
  /** Settles when the load the host's mount starts has finished. */
  const initialLoad = new Promise<void>((resolve) => { resolveInitialLoad = resolve; });

  // The read window follows the host's view: one read when it changes.
  watch(options.window, (window) => {
    runHistoryStore.setHistoryWindow(window);
    void runHistoryStore.fetchTree().catch(() => undefined);
  });

  // The list is polled from the first load on; a poll that resumes reads at once.
  const poll = useRunHistoryPolling(options.polling);
  let unmounted = false;

  onMounted(async () => {
    await load();
    resolveInitialLoad();
    if (!unmounted) poll.follow({ readNow: false });
  });

  onBeforeUnmount(() => { unmounted = true; });

  return { load, initialLoad };
};
