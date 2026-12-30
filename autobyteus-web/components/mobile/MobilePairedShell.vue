<template>
  <!-- The paired phone (autobyteus-277): the screen the route names, over the run list that stays mounted (it keeps its
       scroll and folds). It owns the history load and poll, the status check, the live collaboration stream and the one
       reading of the node's accounts (autobyteus-902). On an
       iPad in landscape (autobyteus-279, REQ-008) the list is a 380 px pane and every other screen opens in the right pane:
       the pane is the containing block of their fixed-position roots, so each fills it as it fills a phone. -->
  <section
    v-if="postPair && !firstCheckDone"
    class="flex min-h-screen w-full flex-col items-center justify-center px-6 text-center"
    role="status"
    data-testid="mobile-post-pair-checking"
  >
    <span class="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
      <Icon icon="heroicons:check-20-solid" class="h-8 w-8" aria-hidden="true" />
    </span>
    <h1 class="mt-5 text-[1.375rem] font-semibold leading-7 text-slate-950">Connected to {{ nodeName }}</h1>
    <p class="mt-2 text-[0.9375rem] leading-6 text-slate-600">Opening your runs…</p>
  </section>

  <div v-else class="contents" :data-layout="split ? 'split' : 'single'">
    <MobileRunList
      v-show="split || navigation.screen.value === 'list'"
      :class="split ? 'mobile-split-list' : ''"
      :tree="tree"
      :node-name="nodeName"
      :connection="connection"
      :notice="notice"
      :demo="demo"
      :open-place="openPlace"
      @open-connection="showConnection = true"
      @open-applications="navigation.openApplications()"
      @open-accounts="navigation.openAccounts()"
      @new-run="navigation.openNewRun()"
      @retry="checkStatus()"
    />
    <div :class="split ? 'mobile-split-pane' : 'contents'" data-testid="mobile-screen-pane">
    <!-- iPad landscape with nothing open: the right pane says what it is for (UIS-015, VIS-033). -->
    <section v-if="split && navigation.screen.value === 'list'" class="fixed inset-0 flex flex-col items-center justify-center bg-slate-50 px-10 text-center" data-testid="mobile-split-empty">
      <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
        <Icon icon="heroicons:chat-bubble-left-right-20-solid" class="h-7 w-7" aria-hidden="true" />
      </span>
      <p class="mt-4 text-base font-semibold text-slate-900">Choose a run</p>
      <p class="mt-1 max-w-xs text-sm leading-5 text-slate-500">Its conversation opens here.</p>
    </section>
    <!-- A view screen whose subject is being reopened at page start shows the run screen's "Opening…" (DEC-015). -->
    <MobileRunScreen v-if="navigation.screen.value === 'run' || (restoring && !viewTarget && VIEWS.has(navigation.screen.value))" :tree="tree" />
    <template v-else-if="viewTarget">
      <MobileArtifacts v-if="navigation.screen.value === 'artifacts'" :target="viewTarget" @back="navigation.back()" />
      <MobileFiles v-else-if="navigation.screen.value === 'files'" :target="viewTarget" @back="navigation.back()" />
      <MobileMessages v-else-if="navigation.screen.value === 'messages'" :target="viewTarget" @back="navigation.back()" />
      <MobileActivity v-else-if="navigation.screen.value === 'activity'" :target="viewTarget" @back="navigation.back()" />
      <MobileComputers v-else-if="navigation.screen.value === 'desktop'" :page-visible="pageVisible" />
      <MobileRunSettings
        v-else-if="navigation.screen.value === 'settings'"
        :target="viewTarget"
        :parent-name="tree.openRowParent.value?.name ?? null"
        @back="navigation.back()"
      />
    </template>
    <MobileNewRun v-if="navigation.screen.value === 'new'" @close="navigation.back()" @launched="onLaunched" />
    <!-- autobyteus-902: the node's provider accounts. Not in the demo, which has none. -->
    <MobileAccounts
      v-if="navigation.screen.value === 'accounts'"
      :accounts="accounts"
      :node-name="nodeName"
      :access-off="sessionStore.phoneAccessOff"
      :in-pane="split"
      @back="navigation.back()"
      @retry="checkStatus()"
    />
    <!-- autobyteus-781: the node's installed applications, and the open application, mounted for the whole session and
         only hidden elsewhere so its one kept page stays as it was left (DS-008). Not in the demo (DEC-010). -->
    <MobileApplicationsScreen
      v-if="navigation.screen.value === 'applications'"
      :node-name="nodeName"
      :connected="connected"
      :in-pane="split"
      @back="navigation.back()"
      @open="navigation.openApplication($event)"
      @open-connection="showConnection = true"
    />
    <MobileApplicationHost
      v-if="!demo"
      v-show="navigation.screen.value === 'app'"
      :node-name="nodeName"
      :connected="connected"
      @open-connection="showConnection = true"
      @check-session="checkStatus()"
    />
    </div>

    <MobileConnectionSheet
      v-if="showConnection"
      :node-name="nodeName"
      :connected="connected"
      :is-checking="sessionStore.isCheckingStatus"
      :diagnostic="sessionStore.lastDiagnostic"
      :demo="demo"
      @close="showConnection = false"
      @check="checkStatus()"
      @unpair="openUnpairConfirm"
      @leave-demo="leaveDemo"
    />
    <MobileUnpairConfirm v-if="showUnpairConfirm" @cancel="showUnpairConfirm = false" @confirm="unpairPhone" />
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import MobileAccounts from '~/components/mobile/accounts/MobileAccounts.vue';
import MobileConnectionSheet from '~/components/mobile/connection/MobileConnectionSheet.vue';
import MobileUnpairConfirm from '~/components/mobile/connection/MobileUnpairConfirm.vue';
import MobileApplicationHost from '~/components/mobile/applications/MobileApplicationHost.vue';
import MobileApplicationsScreen from '~/components/mobile/applications/MobileApplicationsScreen.vue';
import MobileNewRun from '~/components/mobile/newRun/MobileNewRun.vue';
import MobileRunList from '~/components/mobile/runList/MobileRunList.vue';
import MobileRunScreen from '~/components/mobile/runScreen/MobileRunScreen.vue';
import MobileActivity from '~/components/mobile/views/MobileActivity.vue';
import MobileArtifacts from '~/components/mobile/views/MobileArtifacts.vue';
import MobileComputers from '~/components/mobile/views/MobileComputers.vue';
import MobileFiles from '~/components/mobile/views/MobileFiles.vue';
import MobileMessages from '~/components/mobile/views/MobileMessages.vue';
import MobileRunSettings from '~/components/mobile/views/MobileRunSettings.vue';
import { useAgentRunCollaborationSync } from '~/composables/agentCollaboration/useAgentRunCollaborationSync';
import { useMobileAccounts } from '~/composables/mobile/useMobileAccounts';
import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation';
import { useMobileRouteRunSync } from '~/composables/mobile/useMobileRouteRunSync';
import { useMobileRunOpening } from '~/composables/mobile/useMobileRunOpening';
import { useMobileRunTree } from '~/composables/mobile/useMobileRunTree';
import { useMobileSplitLayout } from '~/composables/mobile/useMobileSplitLayout';
import { useMobileSubjectRestore } from '~/composables/mobile/useMobileSubjectRestore';
import { useRunHistorySectionLoad } from '~/composables/runHistory/useRunHistorySectionLoad';
import { useRunHistoryPolling } from '~/composables/runHistory/useRunHistoryPolling';
import { useUserActionRequests } from '~/composables/userActionRequests/useUserActionRequests';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { useMobileNodeSessionStore } from '~/stores/mobileNodeSessionStore';
import { nodeNameOrDefault } from '~/utils/remoteAccess/nodeName';
import { agentRunRowKey } from '~/utils/runListProjection';
import { isDemoSession } from '~/utils/remoteAccess/demoSession';
import { getShellBridge } from '~/utils/remoteAccess/shellBridge';
import type { MobileRunListConnection } from '~/components/mobile/runList/MobileRunList.vue';

const props = defineProps<{
  /** Just paired: "Connected to <node>" shows until the first check ends. */
  postPair: boolean;
  /** The unsupported-route notice, shown above the run list. */
  notice: string | null;
}>();
const emit = defineEmits<{ (event: 'checked'): void }>();

const sessionStore = useMobileNodeSessionStore();
const split = useMobileSplitLayout();
const activeContext = useActiveContextStore();
const navigation = useMobileNavigation();
const tree = useMobileRunTree();

// The page is in front: a phone in the background or asleep polls nothing (E-25, R-002).
const pageVisible = ref(typeof document === 'undefined' || document.visibilityState !== 'hidden');
const onVisibilityChange = (): void => { pageVisible.value = document.visibilityState !== 'hidden'; };
onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange));
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisibilityChange));

// The desktop Runs view's complete history, polled only while the list is on screen (DS-001).
const historyLoad = useRunHistorySectionLoad({
  window: () => null,
  polling: () => navigation.screen.value === 'list' && pageVisible.value,
});
// autobyteus-1016: marks and cards follow the node's open requests. While one is open, the list is polled on every other
// screen too, so the mark on a chat's Back stays true.
const { anyOpen: anyUserActionRequested } = useUserActionRequests();
const offScreenRunList = useRunHistoryPolling(
  () => anyUserActionRequested.value && navigation.screen.value !== 'list' && pageVisible.value);
onMounted(() => offScreenRunList.follow({ readNow: true }));
// The selected run's live collaboration stream, whatever screen shows (its children's states).
useAgentRunCollaborationSync();

const firstCheckDone = ref(false);
let firstCheckEnded: () => void = () => undefined;
const firstCheck = new Promise<void>((resolve) => { firstCheckEnded = resolve; });
/**
 * One phone check (open, Retry, Check): the credential check, the public status (the connection sheet's diagnostic) and
 * the history read (the list's content) together. The outcome comes only from the credential check: a credential the
 * node no longer accepts (401, auth codes, a revoked device) ends the session (E-27); Phone Access off keeps it and says
 * so; otherwise reachable or not.
 */
async function checkStatus(first = false): Promise<void> {
  const [outcome] = await Promise.all([
    sessionStore.checkCredential(),
    sessionStore.fetchStatus().catch(() => null),
    (first ? historyLoad.initialLoad : historyLoad.load()).catch(() => undefined),
  ]);
  if (outcome === 'session_rejected') {
    sessionStore.rejectLocalSessionForAuthFailure();
    return;
  }
  sessionStore.recordCheckOutcome(outcome);
}
onMounted(async () => {
  try {
    await checkStatus(true);
  } finally {
    firstCheckDone.value = true;
    firstCheckEnded();
    if (props.postPair) emit('checked');
  }
});

/** The Android app's name for this node (its first page's name); `''` in a browser or while the app has not answered. */
const appNodeName = ref('');
onMounted(async () => {
  const hello = await getShellBridge()?.hello();
  appNodeName.value = hello?.nodeName ?? '';
});
/**
 * The node's name, never its address (autobyteus-433): the app's name for it, else the name from the QR the page paired
 * with (absent for sessions paired before it was kept), else "AutoByteus node".
 */
const nodeName = computed(() => nodeNameOrDefault(appNodeName.value, sessionStore.session?.nodeName));
/** Reachable until the first check says otherwise. */
const connected = computed(() => !firstCheckDone.value || sessionStore.authorizedApiReachable);
/** The run list's connection state: Phone Access off is its own state, not "Not reachable". */
const connection = computed<MobileRunListConnection>(() => {
  if (sessionStore.phoneAccessOff) return 'phone_access_off';
  return connected.value ? 'connected' : 'unreachable';
});

// autobyteus-902: the node's accounts, read while Accounts is open or a switch sent from here is not settled.
const accounts = useMobileAccounts({
  open: () => navigation.screen.value === 'accounts',
  pageVisible: () => pageVisible.value,
});
/** What the accounts' reading says of the node is checked like any other sign that it went or came back. */
watch(() => accounts.link.value, (link, before) => {
  if (link === 'unreachable' || before === 'unreachable') void checkStatus();
});
/** The menu's place that fills the right pane beside the list (iPad landscape). */
const openPlace = computed(() => {
  if (!split.value) return null;
  const screen = navigation.screen.value;
  if (screen === 'accounts') return 'accounts';
  return screen === 'applications' || screen === 'app' ? 'applications' : null;
});

/** autobyteus-279: the session is the iOS app's demo (its one marker, `DEMO_ENTRY_ID`). */
const demo = computed(() => isDemoSession(sessionStore.session));
/** Leave demo: the iOS app closes the demo and shows its first screen, which forgets everything the demo held. */
function leaveDemo(): void {
  showConnection.value = false;
  getShellBridge()?.leaveDemo();
}

const showConnection = ref(false);
const showUnpairConfirm = ref(false);
/** The confirmation replaces the sheet, so nothing covers it (CRR-003 F-03). */
function openUnpairConfirm(): void {
  showConnection.value = false;
  showUnpairConfirm.value = true;
}
function unpairPhone(): void {
  showUnpairConfirm.value = false;
  showConnection.value = false;
  sessionStore.deleteLocalSession();
}

/**
 * A page start whose route names a run list row that is not open (a reload, Android's restore after process death)
 * reopens it (autobyteus-435 REQ-005). Created before the watch below: while it restores, nothing goes to the list.
 */
const { restoring } = useMobileSubjectRestore({ tree, opening: useMobileRunOpening(tree), navigation, firstCheck });

/** A view screen shows the open target; a view whose subject is gone (and is not being reopened) gives the list. */
const viewTarget = computed(() => activeContext.activeWorkspaceTarget);
const VIEWS = new Set(['artifacts', 'files', 'messages', 'activity', 'desktop', 'settings']);
watch([() => navigation.screen.value, viewTarget, restoring], ([screen, target, isRestoring]) => {
  if (VIEWS.has(screen) && !target && !isRestoring) void navigation.toList();
}, { immediate: true });

/**
 * Create run: the new run's conversation, for its first message, in place of New run. The route names the draft's row
 * (`agent:temp-…`) until the first send promotes it; then it names the node's run (DS-006b).
 */
const onLaunched = (draftRunId: string): void => { void navigation.openRun({ replace: true, rowKey: agentRunRowKey(draftRunId) }); };
useMobileRouteRunSync(navigation);
</script>

<style>
/* The iPad's landscape panes (REQ-008). A transform makes each pane the containing block of its fixed-position
   descendants: the list's own screen and its "+" stay in the 380 px list; every other screen fills the right pane. */
.mobile-split-list { right: auto; width: 380px; border-right: 1px solid rgb(226 232 240); transform: translateZ(0); }
.mobile-split-pane { position: fixed; top: 0; bottom: 0; right: 0; left: 380px; transform: translateZ(0); }
</style>
