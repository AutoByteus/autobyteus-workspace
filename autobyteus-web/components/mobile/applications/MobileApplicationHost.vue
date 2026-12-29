<template>
  <section class="fixed inset-0 z-20 flex h-[100dvh] flex-col bg-white text-slate-900" data-testid="mobile-application-screen" :data-state="stateId">
    <!-- autobyteus-781 (UC-002, UIS-003): an application open on the phone, mounted once for the paired session and only
         hidden while another screen shows, so its one kept page stays as it was left (DS-008). The 48 px bar
         ("← Applications", ⋮ with Configure and Reload page while the page is there), the "Can't reach" banner, then the
         application's page or, while it is not there, its state. While the page dictates, the bar also holds the
         microphone notice (autobyteus-39 app chat voice), and "Applications" is read but not drawn, to make room.
         Over all of it, when the page asks, the desktop viewer of one of the application's computers (autobyteus-986). -->
    <header class="flex h-12 flex-shrink-0 items-center border-b border-slate-200 bg-white pl-1 pr-1" data-testid="mobile-application-bar">
      <button
        type="button"
        class="flex h-12 min-w-0 items-center gap-2 rounded-full pl-3 text-slate-600 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        :class="microphoneNoticeShown ? 'pr-2' : 'pr-4'"
        data-testid="mobile-application-back"
        @click="navigation.back()"
      >
        <Icon icon="heroicons:arrow-left-20-solid" class="h-6 w-6 flex-shrink-0" aria-hidden="true" />
        <span :class="microphoneNoticeShown ? 'sr-only' : 'truncate text-base font-medium text-slate-700'">Applications</span>
      </button>
      <h1 class="sr-only" data-testid="mobile-application-title">{{ appName }}</h1>
      <ApplicationMicrophoneNotice :application-name="appName" placement="bar" @shown-change="microphoneNoticeShown = $event" />
      <div v-if="stateId === 'open'" class="relative ml-auto flex-shrink-0">
        <button
          ref="menuButton"
          type="button"
          class="flex h-12 w-12 items-center justify-center rounded-full text-slate-600 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          aria-label="More"
          aria-haspopup="menu"
          :aria-expanded="menuOpen"
          data-testid="mobile-application-menu-button"
          @click="menuOpen = !menuOpen"
        >
          <svg viewBox="0 0 20 20" class="h-6 w-6" fill="currentColor" aria-hidden="true"><circle cx="10" cy="4" r="1.6" /><circle cx="10" cy="10" r="1.6" /><circle cx="10" cy="16" r="1.6" /></svg>
        </button>
        <template v-if="menuOpen">
          <button type="button" class="fixed inset-0 z-20 cursor-default" tabindex="-1" aria-label="Close menu" @click="menuOpen = false" />
          <div class="absolute right-1 top-12 z-30 w-56 max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg" role="menu" data-testid="mobile-application-menu" @keydown.esc="closeMenu">
            <button type="button" role="menuitem" :class="MENU_ITEM" data-testid="mobile-application-configure-item" @click="menuOpen = false; configure()">
              <Icon icon="heroicons:cog-6-tooth-20-solid" class="h-5 w-5 text-slate-500" aria-hidden="true" />
              Configure
            </button>
            <button type="button" role="menuitem" :class="MENU_ITEM" data-testid="mobile-application-reload" @click="reload">
              <Icon icon="heroicons:arrow-path-20-solid" class="h-5 w-5 text-slate-500" aria-hidden="true" />
              Reload page
            </button>
          </div>
        </template>
      </div>
    </header>

    <div v-if="!connected" class="flex flex-shrink-0 items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert" data-testid="mobile-application-offline-banner">
      <Icon icon="heroicons:exclamation-triangle-20-solid" class="h-5 w-5 flex-shrink-0 text-amber-500" aria-hidden="true" />
      <p class="min-w-0 flex-1">Can’t reach {{ nodeName }}.</p>
      <button type="button" class="h-11 flex-shrink-0 rounded-lg px-3 text-sm font-semibold text-amber-900 underline active:bg-amber-100" @click="$emit('open-connection')">Check</button>
    </div>

    <div class="relative min-h-0 flex-1 bg-slate-50" data-testid="mobile-application-stage">
      <ApplicationKeptPage
        v-if="currentId && launch?.status === 'ready' && launch.iframeLaunchId"
        ref="keptPage"
        :key="currentId"
        class="absolute inset-0 bg-white"
        :application-id="currentId"
        :iframe-launch-id="launch.iframeLaunchId"
        presentation="phone"
        :data-testid="`mobile-application-page-${currentId}`"
        @launch-state="surfaceState = $event"
        @computer-viewer="computer.handle"
      />
      <MobileApplicationState
        v-if="stateView"
        class="absolute inset-0"
        :application="appEntry"
        :view="stateView"
        @configure="configure"
        @try-again="tryAgain"
      />
      <MobileApplicationLinkConfirm v-if="pendingLinkUrl" :url="pendingLinkUrl" @cancel="links.cancel()" @open="links.confirm(false)" />
    </div>

    <MobileApplicationConfigure
      v-if="currentId && navigation.applicationConfigureOpen.value"
      :application-id="currentId"
      :app-name="appName"
      :node-name="nodeName"
      @back="navigation.back()"
      @saved="onConfigured"
    />

    <MobileDesktopViewer
      v-if="computer.view.value"
      :key="computer.view.value.viewId"
      :target="computer.view.value.target"
      :title="appName"
      :first-mode="computer.view.value.mode"
      @back="navigation.back()"
      @stream-ended="onViewerStreamEnded"
    />
  </section>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { ApplicationSurfaceLaunchState } from '~/components/applications/ApplicationSurface.vue';
import ApplicationMicrophoneNotice from '~/components/applications/ApplicationMicrophoneNotice.vue';
import ApplicationKeptPage from '~/components/applications/fullMode/ApplicationKeptPage.vue';
import MobileApplicationConfigure from '~/components/mobile/applications/MobileApplicationConfigure.vue';
import MobileApplicationLinkConfirm from '~/components/mobile/applications/MobileApplicationLinkConfirm.vue';
import MobileApplicationState from '~/components/mobile/applications/MobileApplicationState.vue';
import MobileDesktopViewer from '~/components/mobile/views/MobileDesktopViewer.vue';
import { useMobileApplicationComputer } from '~/composables/mobile/useMobileApplicationComputer';
import { useMobileApplicationOpening } from '~/composables/mobile/useMobileApplicationOpening';
import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation';
import { getRunningApplicationsFeed } from '~/services/runningApplications/runningApplicationsFeed';
import { useApplicationHostStore } from '~/stores/applicationHostStore';
import { useApplicationLinksStore } from '~/stores/applicationLinksStore';
import { useApplicationStore } from '~/stores/applicationStore';
import type { DesktopStreamEnd } from '~/utils/desktopStreamClient';

const props = defineProps<{ nodeName: string; connected: boolean }>();
const emit = defineEmits<{
  (event: 'open-connection'): void;
  /** Check the phone's credential: a removed phone leaves with its viewer (autobyteus-986 AC-007). */
  (event: 'check-session'): void;
}>();

const MENU_ITEM = 'flex h-12 w-full items-center gap-3 px-4 text-left text-[0.9375rem] text-slate-800 active:bg-slate-100 focus:outline-none focus-visible:bg-slate-100';

const navigation = useMobileNavigation();
const host = useApplicationHostStore();
const links = useApplicationLinksStore();
const applicationStore = useApplicationStore();

const keptPage = ref<InstanceType<typeof ApplicationKeptPage> | null>(null);
const surfaceState = ref<ApplicationSurfaceLaunchState | null>(null);
const opening = useMobileApplicationOpening({
  nodeName: () => props.nodeName,
  surfaceState: () => surfaceState.value,
  retryPage: () => keptPage.value?.retry(),
});
const { currentId, launch, stateView, stateId } = opening;
const computer = useMobileApplicationComputer({ currentId, launch, stateId });

const appEntry = computed(() => ({
  name: currentId.value ? applicationStore.getCatalogEntryById(currentId.value)?.name ?? '' : '',
  iconAssetPath: currentId.value ? applicationStore.getCatalogEntryById(currentId.value)?.iconAssetPath : undefined,
}));
const appName = computed(() => appEntry.value.name);
const shown = computed(() => navigation.screen.value === 'app');

// The route names the application: open it, unless the one it names is already there (DEC-012: kept as left).
watch(() => navigation.openApplicationId.value, (id) => {
  if (id && !(id === currentId.value && opening.isLive())) void opening.open(id);
}, { immediate: true });
// Another application replaced the one shown: its page state was the other surface's.
watch(currentId, () => { surfaceState.value = null; });

// DS-006: the link opener's "shown and running" and "nothing open" rules see the phone's screen.
const menuOpen = ref(false);
const microphoneNoticeShown = ref(false);
watch([shown, currentId], ([isShown, id]) => {
  host.setShownApplication(isShown ? id : null);
  if (!isShown) menuOpen.value = false;
}, { immediate: true });
watch(() => menuOpen.value || navigation.applicationConfigureOpen.value || computer.view.value !== null,
  (open) => host.setControlsMenuOpen(open), { immediate: true });
const pendingLinkUrl = computed(() => (links.pending && links.pending.applicationId === currentId.value ? links.pending.url : null));

// DS-005: the node's running list while Applications or an application shows, or a page is kept (restart and stop facts).
let releaseFeed: (() => void) | null = null;
watch(() => navigation.screen.value === 'applications' || shown.value || host.keptApplicationIds.length > 0, (wanted) => {
  if (wanted && !releaseFeed) releaseFeed = getRunningApplicationsFeed().retain();
  if (!wanted && releaseFeed) { releaseFeed(); releaseFeed = null; }
}, { immediate: true });

onBeforeUnmount(() => {
  releaseFeed?.();
  releaseFeed = null;
  if (currentId.value) host.closePage(currentId.value);
  host.setShownApplication(null);
  host.setControlsMenuOpen(false);
});

const menuButton = ref<HTMLButtonElement | null>(null);
const closeMenu = (): void => { menuOpen.value = false; menuButton.value?.focus(); };
const reload = (): void => { menuOpen.value = false; opening.reload(); };
const configure = (): void => { void navigation.openApplicationConfigure(); };
const tryAgain = (): void => opening.tryAgain();
const onViewerStreamEnded = (end: DesktopStreamEnd): void => { if (end.state === 'not-allowed') emit('check-session'); };

/** Saved in Configure: back to the application; one that was waiting for its setup (or failed to start) starts now. */
const onConfigured = async (): Promise<void> => {
  const waiting = stateId.value === 'not_set_up' || stateId.value === 'start_failed';
  await navigation.back();
  if (waiting && currentId.value) void opening.open(currentId.value);
};
</script>
