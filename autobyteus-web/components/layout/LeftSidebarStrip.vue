<template>
  <div
    data-test="workspace-left-navigation-strip"
    role="navigation"
    :aria-label="$t('shell.workspaceSurfaces.navigationDrawerTitle')"
    :data-strip-behavior="props.stripBehavior"
    :data-strip-activation="props.stripActivation"
    :class="stripClasses"
  >
    <!-- On short windows the icons sit closer so Settings still fits (REQ-010). -->
    <div class="flex flex-col space-y-2 [@media(max-height:540px)]:space-y-1">
      <template v-for="item in primaryNavItems" :key="item.key">
      <button
        type="button"
        class="group relative rounded-md p-2 transition-colors hover:bg-gray-100"
        :class="isLit(item.key) ? 'bg-gray-100 text-gray-900' : ''"
        :data-nav-key="item.key"
        :title="primaryTitle(item)"
        :aria-label="primaryTitle(item)"
        @click="handlePrimaryClick(item.key, $event)"
      >
        <svg
          v-if="item.key === 'nodes'"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="h-5 w-5"
          aria-hidden="true"
          data-testid="nodes-network-icon"
        >
          <rect x="9" y="3" width="6" height="6" rx="1.5" />
          <rect x="4" y="15" width="6" height="6" rx="1.5" />
          <rect x="14" y="15" width="6" height="6" rx="1.5" />
          <path d="M12 9v3" />
          <path d="M7 15v-1a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1" />
        </svg>
        <Icon v-else :icon="item.icon" class="h-5 w-5" />
        <!-- autobyteus-732: a running application marks the Applications icon (REQ-005). -->
        <span
          v-if="item.key === 'applications' && runningNames"
          data-test="strip-applications-running-dot"
          class="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white"
          aria-hidden="true"
        ></span>
        <!-- autobyteus-927: a conversation of the Agent Builder waits; the closed strip has no rows to carry the hand. -->
        <WaitingBadge v-if="item.key === 'agentBuilder' && agentBuilderWaits" />

        <div class="absolute left-full ml-2 whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 invisible transition-all group-hover:opacity-100 group-hover:visible z-50">
          {{ primaryTitle(item) }}
        </div>
      </button>

      <!-- autobyteus-749 (VIS-011, VIS-012): the application on screen has its tile right under Applications; it opens
           AutoByteus's controls for it, headed by its name. None while it stops (nothing can be done). -->
      <ApplicationControlsMenu
        v-if="item.key === 'applications' && shownApplication && !shownStopping"
        :application="shownApplication"
        variant="strip"
        @open-change="stripMenuOpen = $event"
      >
        <template #trigger="{ toggle, setRef, aria }">
          <button
            :ref="setRef"
            type="button"
            data-test="strip-shown-application"
            data-full-screen-return
            class="relative flex items-center justify-center rounded-md p-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            :class="stripMenuOpen ? 'bg-gray-200' : 'hover:bg-gray-100'"
            v-bind="aria"
            :title="t('applications.fullMode.stripTileTitle', { name: shownApplication.name })"
            :aria-label="t('applications.fullMode.stripTileTitle', { name: shownApplication.name })"
            @click.stop="toggle"
          >
            <ApplicationIconTile :application="shownApplication" size="bar" />
          </button>
        </template>
      </ApplicationControlsMenu>
      </template>

      <!-- The Workspaces tree's place in the strip, after the pages as in the panel. Lit while a run is
           shown; opens the panel on that run and never navigates (REQ-001, REQ-002, REQ-008). -->
      <div
        class="mx-auto h-px w-6 bg-gray-100 [@media(max-height:540px)]:hidden"
        aria-hidden="true"
        data-test="workspace-left-strip-workspaces-divider"
      ></div>
      <button
        type="button"
        data-test="workspace-left-strip-workspaces"
        data-nav-key="workspaces"
        class="group relative rounded-md p-2 transition-colors hover:bg-gray-100"
        :class="isWorkspacesActive ? 'bg-gray-100 text-gray-900' : ''"
        :title="runSectionTitle"
        :aria-label="runSectionTitle"
        :aria-current="isWorkspacesActive ? 'location' : undefined"
        @click="handleWorkspacesClick($event)"
      >
        <Icon icon="ph:tree-view" class="h-5 w-5" />
        <!-- an agent in the closed list waits for the user. -->
        <WaitingBadge v-if="anotherWaits" />

        <div class="absolute left-full ml-2 whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 invisible transition-all group-hover:opacity-100 group-hover:visible z-50">
          {{ runSectionTitle }}
        </div>
      </button>
    </div>

    <div v-if="showSettingsNavigation" class="mt-auto flex flex-col items-center">
      <!-- Waiting updates: an icon with a count badge, above Settings. -->
      <SidebarNotificationsEntry variant="strip" />
      <button
        type="button"
        class="group relative rounded-md p-2 transition-colors hover:bg-gray-100"
        :class="isSettingsActive ? 'bg-gray-100 text-gray-900' : ''"
        data-nav-key="settings"
        :title="$t('shell.components.layout.LeftSidebarStrip.settings')"
        :aria-label="$t('shell.navigation.settings')"
        @click="handleSettingsClick($event)"
      >
        <Icon icon="heroicons:cog-6-tooth" class="h-5 w-5" />

        <div class="absolute left-full ml-2 whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 invisible transition-all group-hover:opacity-100 group-hover:visible z-50">
          {{ $t('shell.navigation.settings') }}
        </div>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import WaitingBadge from '~/components/workspace/common/WaitingBadge.vue';
import { useWaitingMarks } from '~/composables/userActionRequests/useWaitingMarks';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { Icon } from '@iconify/vue';
import { computed, nextTick, ref } from 'vue';
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router';
import { useAppLayoutStore } from '~/stores/appLayoutStore';
import { useRunSectionModeStore } from '~/stores/runSectionModeStore';
import { useApplicationStore } from '~/stores/applicationStore';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';
import SidebarNotificationsEntry from '~/components/layout/SidebarNotificationsEntry.vue';
import ApplicationControlsMenu from '~/components/applications/fullMode/ApplicationControlsMenu.vue';
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue';
import { useApplicationControlStatus } from '~/composables/useApplicationControls';
import { useApplicationHostStore } from '~/stores/applicationHostStore';
import { rememberDrawerTrigger } from '~/composables/useAccessibleDrawer';
import { useShellPrimaryNavigation, type ShellPrimaryNavItem, type ShellPrimaryNavKey } from '~/composables/useShellPrimaryNavigation';
import { isFeatureAvailableInRuntime } from '~/utils/mobileFeatureGates';
import type { StripBehavior, StripActivation } from '~/utils/layout/responsiveLayoutPolicy';

const { t } = useLocalization();
// The run-section entry keeps its tree icon in every view (the Projects page entry has the briefcase); its name says the
// view (workspace-tree-vs-chooser UXJ-001 step 3).
const runSectionMode = useRunSectionModeStore();
const RUN_SECTION_LABELS = { runs: 'runList.title', workspaces: 'shell.navigation.workspaces', projects: 'shell.navigation.projects' } as const;
const runSectionLabel = computed(() => t(RUN_SECTION_LABELS[runSectionMode.mode]));
const {
  primaryNavItems,
  resolvePrimaryRoute,
  isPrimaryNavActive,
  isWorkspacesActive,
  agentBuilderRunId,
} = useShellPrimaryNavigation();

const { anyWaits, anyAgentBuilderWaits } = useWaitingMarks();
const activeContext = useActiveContextStore();
// Leaving a chat keeps the selection. Only the chat on screen gets to hide its own badge.
const anotherWaits = computed(() => anyWaits(
  isWorkspacesActive.value ? activeContext.activeWorkspaceTarget?.context.state.runId : undefined,
));
const runSectionTitle = computed(() => (anotherWaits.value ? `${runSectionLabel.value} · ${t('userRequest.waiting')}` : runSectionLabel.value));
const agentBuilderWaits = computed(() => anyAgentBuilderWaits(
  agentBuilderRunId.value ? activeContext.activeWorkspaceTarget?.context.state.runId : undefined,
));
// A conversation of the Agent Builder lights its icon here: there is no row to light (autobyteus-927).
const isLit = (key: ShellPrimaryNavKey): boolean => isPrimaryNavActive(key) || (key === 'agentBuilder' && agentBuilderRunId.value !== null);

const route = useRoute();
const router = useRouter();
const appLayoutStore = useAppLayoutStore();
// autobyteus-732: the names of the node's running applications, for the Applications icon's dot and tooltip (REQ-005).
const runningApplications = useRunningApplicationsStore();
const applicationCatalog = useApplicationStore();
const runningNames = computed(() => runningApplications.runningIds
  .map((id) => applicationCatalog.getCatalogEntryById(id)?.name)
  .filter(Boolean)
  .join(', '));
const primaryTitle = (item: ShellPrimaryNavItem): string => {
  if (item.key === 'applications' && runningNames.value) return t('applications.fullMode.stripTooltip', { names: runningNames.value });
  const label = t(item.labelKey);
  return item.key === 'agentBuilder' && agentBuilderWaits.value ? `${label} · ${t('userRequest.waiting')}` : label;
};
// autobyteus-749: the application on screen, for its tile and controls under Applications.
const applicationHost = useApplicationHostStore();
const { statusOf: applicationStatusOf } = useApplicationControlStatus();
const shownApplication = computed(() => (applicationHost.shownApplicationId
  ? applicationCatalog.getCatalogEntryById(applicationHost.shownApplicationId) ?? null
  : null));
const shownStopping = computed(() => Boolean(applicationHost.shownApplicationId)
  && applicationStatusOf(applicationHost.shownApplicationId!) === 'stopping');
const stripMenuOpen = ref(false);

const props = withDefaults(defineProps<{
  stripBehavior?: StripBehavior
  stripActivation: StripActivation
}>(), {
  stripBehavior: 'consuming',
});

const stripClasses = computed(() =>
  'relative flex h-full w-[50px] flex-none flex-col items-center border-r border-gray-200 bg-white py-4 text-gray-500',
);

const isSettingsActive = computed(() => route.path.startsWith('/settings'));
const showSettingsNavigation = computed(() => isFeatureAvailableInRuntime('desktopSettings'));

const emit = defineEmits<{
  (event: 'request-redock'): void
}>();

const activateStrip = (event?: MouseEvent): void => {
  if (props.stripActivation === 'redock-panel') {
    emit('request-redock');
    return;
  }

  const trigger = event?.currentTarget instanceof HTMLElement
    ? event.currentTarget
    : document.activeElement;
  rememberDrawerTrigger(trigger);

  if (appLayoutStore.isMobileMenuOpen) {
    appLayoutStore.closeMobileMenu();
  } else {
    appLayoutStore.openMobileMenu();
  }
};
const pushRoute = async (target: RouteLocationRaw): Promise<void> => {
  try {
    await router.push(target);
  } catch (error) {
    console.error('LeftSidebarStrip navigation error:', error);
  }
};

// Shows the panel (docked, or the drawer when there is no room) and changes nothing else: no route,
// run, draft or right-panel change. Docking unmounts the strip, so focus moves to the panel's
// Workspaces section; the tree then moves it onto the open run's row.
const handleWorkspacesClick = (event: MouseEvent): void => {
  const docks = props.stripActivation === 'redock-panel';
  activateStrip(event);
  if (!docks) return;
  void nextTick(() => {
    document.querySelector<HTMLElement>('[data-test="app-left-panel-run-history"]')?.focus({ preventScroll: true });
  });
};

const handlePrimaryClick = async (key: ShellPrimaryNavKey, event: MouseEvent): Promise<void> => {
  activateStrip(event);

  if (props.stripActivation === 'open-drawer') {
    return;
  }

  await pushRoute(resolvePrimaryRoute(key));
};

const handleSettingsClick = async (event: MouseEvent): Promise<void> => {
  activateStrip(event);

  if (props.stripActivation === 'open-drawer') {
    return;
  }

  await pushRoute('/settings');
};
</script>
