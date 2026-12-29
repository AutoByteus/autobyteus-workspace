<template>
  <!-- The phone's Computers (autobyteus-996): the open run's computers, the ones the user keeps and the node desktop, and
       the viewer of one of them. The route says which (`useMobileNavigation`); this screen decides what shows for it, from
       a list asked for since he arrived: the store may still hold the one of his last look. -->
  <MobileDesktopViewer
    v-if="viewer"
    :key="viewer.key"
    :target="viewer.target"
    :title="viewer.title"
    @back="navigation.back()"
    @stream-ended="onStreamEnded"
  />
  <section v-else class="fixed inset-0 z-20 flex h-[100dvh] flex-col bg-white text-slate-900" data-testid="mobile-computers">
    <MobileScreenBar :title="t('mobile.desktopViewer.title')" @back="navigation.back()" />
    <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-8">
      <p v-if="!listReady" class="px-8 pt-24 text-center text-sm text-slate-500" role="status" data-testid="mobile-computers-checking">
        {{ t('workspace.components.workspace.tools.ComputersPanel.checking') }}
      </p>
      <template v-else>
        <ul v-if="items.length > 0 || availability === 'available'" data-testid="mobile-computers-list">
          <li v-for="item in items" :key="item.computer.computerId" class="border-b border-slate-100">
            <MobileComputerRow
              :computer="item.computer"
              :title="item.title"
              :temporary="item.temporary"
              @open="navigation.openComputer(item.computer.computerId)"
            />
          </li>
          <li v-if="availability === 'available'" class="border-b border-slate-100">
            <MobileComputerRow :title="t('workspace.components.workspace.tools.DesktopTile.title')" @open="navigation.openNodeDesktop()" />
          </li>
        </ul>
        <div v-if="store.status === 'error'" class="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-sm text-slate-600" role="alert" data-testid="mobile-computers-error">
          <span>{{ t('workspace.components.workspace.tools.ComputersPanel.cannot_list_computers') }}</span>
          <button type="button" :class="RETRY_CLASS" @click="store.refresh()">{{ t('workspace.components.workspace.tools.ComputersPanel.retry') }}</button>
        </div>
        <div v-if="availability === 'error'" class="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-sm text-slate-600" role="alert" data-testid="mobile-node-desktop-error">
          <span>{{ t('workspace.components.workspace.tools.ComputersPanel.cannot_reach_node') }}</span>
          <button type="button" :class="RETRY_CLASS" @click="loadNodeDesktop()">{{ t('workspace.components.workspace.tools.ComputersPanel.retry') }}</button>
        </div>
        <p v-if="isEmpty" class="px-8 pt-24 text-center text-sm text-slate-500" data-testid="mobile-computers-empty">
          {{ t('workspace.components.workspace.tools.ComputersPanel.no_computers') }}
        </p>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import MobileScreenBar from '~/components/mobile/common/MobileScreenBar.vue';
import MobileComputerRow from '~/components/mobile/views/MobileComputerRow.vue';
import MobileDesktopViewer from '~/components/mobile/views/MobileDesktopViewer.vue';
import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation';
import { useListedComputers } from '~/composables/useListedComputers';
import { useLocalization } from '~/composables/useLocalization';
import { useNodeDesktopAvailability } from '~/composables/useNodeDesktopAvailability';
import { useManagedComputersStore } from '~/stores/managedComputersStore';
import type { DesktopStreamEnd } from '~/utils/desktopStreamClient';

const props = defineProps<{
  /** The page is in front: nothing is asked for while it is not. */
  pageVisible: boolean;
}>();

const RETRY_CLASS = 'h-11 flex-shrink-0 rounded-lg px-3 text-sm font-semibold text-blue-700 active:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

const { t } = useLocalization();
const navigation = useMobileNavigation();
const store = useManagedComputersStore();
const { items } = useListedComputers({ includeKept: true });
const { availability, reload: loadNodeDesktop } = useNodeDesktopAvailability();

const mountedAt = performance.now();
/** The list shown, or "could not be asked", was asked for since he arrived. */
const answered = computed(() => store.answerAskedAt >= mountedAt);

// The list is asked for while this screen shows on a visible page; a page that comes back asks at once.
let release: (() => void) | null = null;
watch(() => props.pageVisible, (visible) => {
  if (visible && !release) release = store.observe();
  else if (!visible && release) {
    release();
    release = null;
  }
}, { immediate: true });
onBeforeUnmount(() => release?.());

const openTarget = computed(() => navigation.openDesktopTarget.value);
const openComputerId = computed(() => (openTarget.value?.kind === 'computer' ? openTarget.value.computerId : null));
const openItem = computed(() => items.value.find((item) => item.computer.computerId === openComputerId.value) ?? null);
/** The open computer's title, kept for when it leaves the list. */
const known = ref<{ computerId: string; title: string } | null>(null);
watch(openItem, (item) => {
  if (item) known.value = { computerId: item.computer.computerId, title: item.title };
}, { immediate: true });

/** A computer the list says is not running has no screen to show: the list has its state, and Start. */
const notRunning = computed(() => answered.value && store.status !== 'error'
  && openItem.value !== null && openItem.value.computer.state !== 'ready');
watch(notRunning, (gone) => { if (gone) void navigation.toComputersList(); }, { immediate: true });

const viewer = computed(() => {
  const target = openTarget.value;
  if (!target) return null;
  if (target.kind === 'node') return { key: 'node-desktop', target, title: t('mobile.desktopViewer.title') };
  // A computer that is not listed, or a list that could not be asked: the viewer opens and says what is wrong.
  if (!answered.value || notRunning.value) return null;
  const title = known.value?.computerId === target.computerId ? known.value.title : t('mobile.desktopViewer.title');
  return { key: target.computerId, target, title };
});

// Both first answers since he arrived; from then on the list stays while something is asked again. Came at the list and
// found nothing but the node desktop: its viewer takes the list's place, so it is one tap, as before. Decided once.
const arrivedAtList = navigation.openDesktopTarget.value === null;
const listReady = ref(false);
watch(() => answered.value && availability.value !== 'loading', (ready) => {
  if (!ready || listReady.value) return;
  listReady.value = true;
  if (arrivedAtList && navigation.screen.value === 'desktop' && openTarget.value === null
    && store.status === 'loaded' && items.value.length === 0 && availability.value === 'available') {
    void navigation.openNodeDesktop({ replace: true });
  }
}, { immediate: true });

const isEmpty = computed(() => items.value.length === 0 && availability.value !== 'available'
  && availability.value !== 'error' && store.status !== 'error');

/** The computer may have been removed or stopped: the list is asked again. */
const onStreamEnded = (end: DesktopStreamEnd): void => {
  if (openComputerId.value && (end.state === 'gone' || end.state === 'disconnected')) void store.refresh();
};
</script>
