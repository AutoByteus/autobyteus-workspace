import { onBeforeUnmount, watch } from 'vue';
import { useRunHistoryStore } from '~/stores/runHistoryStore';

export const RUN_HISTORY_REFRESH_INTERVAL_MS = 5000;

/**
 * Reads the run history quietly while `polling` holds: every 5 s, and at once when it starts to hold again (the list
 * shown again, the app back in front). Nothing happens before `follow`.
 */
export const useRunHistoryPolling = (polling: () => boolean) => {
  const runHistoryStore = useRunHistoryStore();

  /**
   * One poll tick: the quiet history read. The children's states of listed runs come from each run itself
   * (`/ws/run-status`, autobyteus-461 SR-083), and their rows' changes re-read their views.
   */
  const pollTick = async (): Promise<void> => {
    await runHistoryStore.refreshTreeQuietly();
  };

  let timer: ReturnType<typeof setInterval> | null = null;
  const stopPolling = (): void => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  };
  const startPolling = (): void => {
    if (timer !== null) return;
    timer = setInterval(() => { void pollTick(); }, RUN_HISTORY_REFRESH_INTERVAL_MS);
  };

  let following = false;
  watch(polling, (on) => {
    if (!following) return;
    if (!on) { stopPolling(); return; }
    void pollTick();
    startPolling();
  });

  onBeforeUnmount(() => {
    following = false;
    stopPolling();
  });

  /** Follows `polling` from now on; `readNow: false` when the caller has just read the history. */
  const follow = ({ readNow }: { readNow: boolean }): void => {
    following = true;
    if (!polling()) return;
    if (readNow) void pollTick();
    startPolling();
  };

  return { follow };
};
