import { computed, watch } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { useManagedComputersStore } from '~/stores/managedComputersStore';
import { computerTitleOf } from '~/utils/computerTitle';
import { changesRunComputers } from '~/utils/computerToolResult';
import type { NodeComputer } from '~/utils/computersClient';

export type ListedComputer = { computer: NodeComputer; title: string; temporary: boolean };

/**
 * The computers a screen lists for the viewed run (autobyteus-808 flow 5.3), for the desktop's Computers tab and the
 * phone's Computers (autobyteus-996): the run's temporary ones and, with `includeKept`, the ones the user keeps; each
 * named (an agent's computer after its agent) and keeping the place it first had while the screen is mounted. The list is
 * asked for again when one of the run's `create_computer` / `stop_computer` / `destroy_computer` calls settles. The
 * screen observes `managedComputersStore` itself, for as long as it shows.
 */
export function useListedComputers(options: { includeKept: boolean }) {
  const { t } = useLocalization();
  const store = useManagedComputersStore();
  const activeContextStore = useActiveContextStore();
  const activityStore = useAgentActivityStore();

  const runId = computed(() => activeContextStore.activeAgentContext?.state.runId ?? null);
  const runComputers = computed(() => store.temporary.filter((computer) => computer.owner.kind === 'run' && computer.owner.runId === runId.value));
  const keptComputers = computed(() => (options.includeKept ? store.kept : []));
  /** Each computer keeps the place it had when it first showed (stopped after running), so Start turns it on in place. */
  const firstRank = new Map<string, number>();
  const items = computed<ListedComputer[]>(() => {
    const listed = [...runComputers.value.map((computer) => ({ computer, temporary: true })), ...keptComputers.value.map((computer) => ({ computer, temporary: false }))]
      .map((entry): ListedComputer => ({ ...entry, title: computerTitleOf(entry.computer, t) }));
    for (const item of listed) if (!firstRank.has(item.computer.computerId)) firstRank.set(item.computer.computerId, Number(item.computer.state === 'stopped'));
    // Within a rank, the node's order (oldest first): a new computer comes last and none moves.
    return listed.sort((a, b) => firstRank.get(a.computer.computerId)! - firstRank.get(b.computer.computerId)!);
  });

  /** The run's settled calls that add, stop or remove a computer: a new one means the list may have changed. */
  const settledComputerCalls = computed(() => (runId.value
    ? activityStore.getToolActivities(runId.value)
      .filter((activity) => changesRunComputers(activity.toolName) && (activity.status === 'success' || activity.status === 'error'))
      .map((activity) => activity.invocationId)
    : []));
  watch(settledComputerCalls, (now, before) => {
    if (now.some((invocationId) => !before.includes(invocationId))) void store.refresh();
  });

  return { items };
}
