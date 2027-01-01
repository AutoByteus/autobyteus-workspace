<template>
  <div class="relative h-full min-h-0">
    <div :id="conversationScrollContainerId" ref="conversationScrollContainer" class="conv-feed h-full min-h-0 overflow-y-auto overscroll-contain"
      data-testid="agent-conversation-feed" :aria-busy="readingHistory ? 'true' : undefined"
      @scroll="handleConversationScroll" @wheel="handleWheelInput" @keydown="handleKeyInput"
      @touchstart="handleTouchStart" @touchmove="handleTouchMove"
      @pointerdown="handlePointerDown" @pointermove="handlePointerMove" @pointerup="handlePointerUp"
      @pointercancel="handlePointerCancel" @lostpointercapture="handlePointerCancel">
      <div ref="conversationContent" class="rounded-xl bg-white">
        <div v-for="item in feedItems" :key="item.key" class="conv-row break-words px-2 py-3"
          :data-speaker="item.kind === 'message' ? (item.message.type === 'user' ? 'user' : 'agent') : 'system'"
          :data-event-monitor-visual-key="item.key">
          <EventMonitorLatestRow :item="item" :run-id="runId"
            :agent-name="agentName"
            :agent-avatar-url="agentAvatarUrl"
            :user-avatar-url="userAvatarUrl"
            :peer-run-node="peerRunNode"
            :inter-agent-sender-name-by-id="interAgentSenderNameById"
            :show-token-costs="showTokenCosts"
            :enable-event-monitor-file-actions="enableEventMonitorFileActions"
            @file-path-action="emit('file-path-action', $event)" />
        </div>
      </div>

      <div v-if="showTotalUsage && totalUsageText"
        class="mt-2 text-right text-xs font-medium text-gray-500">
        {{ totalUsageText }}
      </div>
    </div>

    <div v-if="showLoadingDots || historyState === 'error'"
      class="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center"
      data-testid="event-monitor-top-overlay">
      <div v-if="showLoadingDots" class="flex h-2 items-center gap-1"
        data-testid="event-monitor-loading-dots" aria-hidden="true">
        <span v-for="delay in loadingDotDelays" :key="delay"
          class="h-1 w-1 animate-pulse rounded-full bg-slate-400 motion-reduce:animate-none motion-reduce:opacity-60"
          :style="{ animationDelay: delay }" />
      </div>
      <button v-else type="button"
        class="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        data-testid="event-monitor-retry-earlier"
        :aria-label="$t('workspace.components.workspace.agent.AgentConversationFeed.retry_earlier')"
        @click="retryEarlierPage">
        <span class="flex h-9 w-9 items-center justify-center rounded-full border border-red-200 bg-white text-red-700 shadow-sm">
          <Icon icon="heroicons:arrow-path" class="h-4 w-4" aria-hidden="true" />
        </span>
      </button>
    </div>

    <button v-if="showJumpToLatest" type="button"
      class="absolute bottom-2 left-1/2 z-20 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
      data-testid="event-monitor-jump-to-latest"
      :aria-label="$t('workspace.components.workspace.agent.AgentConversationFeed.jump_to_latest')"
      @click="jumpToLatest">
      <span class="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors motion-reduce:transition-none">
        <Icon icon="heroicons:arrow-down" class="h-4 w-4" aria-hidden="true" />
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue';
import { useSizeChange } from '~/composables/useSizeChange';
import { useOncePerFrame } from '~/composables/useOncePerFrame';
import { Icon } from '@iconify/vue';
import type { Conversation, UserMessage } from '~/types/conversation';
import type { CompactionActivity } from '~/types/activity/RunActivity';
import { buildRecentEventMonitorPresentation } from '~/services/eventMonitor/recentEventMonitorWindow';
import { getRecentEventMonitorTotalUsageText } from '~/services/eventMonitor/recentEventMonitorUsagePresentation';
import type { ConversationFileLink } from '~/utils/eventMonitorFilePaths/absoluteFilePathAction';
import EventMonitorLatestRow from './EventMonitorLatestRow.vue';
import type { EarlierHistoryState } from '~/services/agentStreaming/earlierHistory';
import { useRequestInFeed } from '~/composables/userActionRequests/useRequestInFeed';
import type { ShownOpenRequest } from '~/composables/userActionRequests/useShownOpenRequest';
import { useOwnSendFollow } from '~/composables/workspace/useOwnSendFollow';
import { provideKeepPlace } from '~/composables/workspace/useKeepPlace';

const props = withDefaults(defineProps<{
  conversation: Conversation;
  formRequestId?: string | null;
  openRequest?: ShownOpenRequest | null;
  /** The run's pending tray (autobyteus-688 C-3): shown after the rows, never among them. */
  pendingMessages?: readonly UserMessage[];
  runId?: string;
  agentName?: string;
  agentAvatarUrl?: string | null;
  /** This node's person's picture, or null (autobyteus-674); shown only on the person's own messages. */
  userAvatarUrl?: string | null;
  /** The node that runs this run, when another node runs it (autobyteus-685 D2): who wrote each person message. */
  peerRunNode?: string | null;
  interAgentSenderNameById?: Record<string, string>;
  compactionActivities?: readonly CompactionActivity[];
  keepLatestInView?: boolean;
  showTokenCosts?: boolean;
  showTotalUsage?: boolean;
  presentationRevision?: number;
  enableEventMonitorFileActions?: boolean;
  /** The view's earlier history read (autobyteus-688 C-4): scrolling to the top loads the turns before its first. */
  historyState?: EarlierHistoryState;
  canLoadEarlier?: boolean;
  /** The view holds earlier pages: it keeps them until it returns to its latest edge (the arrow; DEC-006). */
  earlierPagesLoaded?: boolean;
}>(), {
  compactionActivities: () => [],
  pendingMessages: () => [],
  showTokenCosts: true,
  showTotalUsage: true,
  presentationRevision: 0,
  enableEventMonitorFileActions: false,
  historyState: 'idle',
  canLoadEarlier: false,
  earlierPagesLoaded: false,
});

const emit = defineEmits<{
  (event: 'file-path-action', action: ConversationFileLink): void;
  (event: 'load-earlier'): void;
  (event: 'back-to-latest'): void;
}>();

const NEAR_BOTTOM_THRESHOLD_PX = 40;
const TOP_TRIGGER_PX = 24;
const TOP_REARM_PX = 96;
const DIRECT_INPUT_EFFECT_MS = 200;
const WHEEL_IDLE_MS = 250;
const POST_WORK_INPUT_QUIET_MS = 250;
const MAX_INTENT_SESSION_MS = 5_000;
const LOADING_PRESENTATION_DELAY_MS = 150;

type IntentSource = 'wheel' | 'touch' | 'keyboard' | 'scrollbar';
type GateMode = 'idle' | 'intent' | 'blocked';
type IntentSession = {
  id: number; source: IntentSource; startedAt: number; lastDirectInputAt: number;
  startScrollTop: number; lastQualifiedScrollTop: number; sawAway: boolean;
  consumed: boolean; scrollWorkEpoch: number;
};
type EarlierPageAnchor = { scrollHeight: number; scrollTop: number; visualId: string | null; offset: number };

const runId = computed(() => props.runId || props.conversation.id);
const instanceUid = getCurrentInstance()?.uid ?? Math.floor(Math.random() * 1_000_000);
const conversationScrollContainerId = computed(() => `agent-conversation-scroll-${runId.value}-${instanceUid}`);
const shouldStickToBottom = ref(true);
const hasUnseenActivity = ref(false);
const revisionBaseline = ref(props.presentationRevision);
const pendingAnchor = ref<EarlierPageAnchor | null>(null);
const conversationScrollContainer = ref<HTMLElement | null>(null);
const conversationContent = ref<HTMLElement | null>(null);
const gateMode = ref<GateMode>('idle');
const intentSession = ref<IntentSession | null>(null);
const scrollWorkEpoch = ref(0);
const showLoadingDots = ref(false);
const loadingDotDelays = ['0ms', '120ms', '240ms'];
// An earlier page is being read, or the view is taking a new snapshot after its cursor expired (C-4): the same dots.
const readingHistory = computed(() => props.historyState === 'loading' || props.historyState === 'renewing');
const feedItems = computed(() => buildRecentEventMonitorPresentation(props.conversation, props.compactionActivities, props.pendingMessages));
// For unseen new rows, and to leave the earlier pages read while away from the latest (DEC-006).
const showJumpToLatest = computed(() => hasUnseenActivity.value || (props.earlierPagesLoaded && !shouldStickToBottom.value));
const totalUsageText = computed(() => getRecentEventMonitorTotalUsageText(feedItems.value));

let nextIntentId = 0, lastDirectInputAt = 0;
let intentExpiryTimer: ReturnType<typeof setTimeout> | null = null;
let blockedReleaseTimer: ReturnType<typeof setTimeout> | null = null;
let loadingDelayTimer: ReturnType<typeof setTimeout> | null = null;
/** What the finger on the feed began on. Kept until it lifts: iOS WebKit may drop the end of a touch on an element that is gone. */
let touchedElement: EventTarget | null = null;
let lastTouchY: number | null = null, activeScrollbarPointerId: number | null = null;
const sourcesAwaitingFreshInteraction = new Set<IntentSource>();

const getConversationScrollContainer = (): HTMLElement | null => {
  if (conversationScrollContainer.value) return conversationScrollContainer.value;
  if (typeof document === 'undefined') return null;
  return document.getElementById(conversationScrollContainerId.value);
};
const now = (): number => Date.now();
const isTrusted = (event: Event): boolean => event.isTrusted === true;
const clearTimer = (timer: ReturnType<typeof setTimeout> | null): void => { if (timer) clearTimeout(timer); };
const invalidateIntent = (): void => {
  clearTimer(intentExpiryTimer);
  intentExpiryTimer = null;
  intentSession.value = null;
  if (gateMode.value === 'intent') gateMode.value = 'idle';
};
const recordDirectInput = (): number => { requestView.stop(); return lastDirectInputAt = now(); };
const endIntentAfter = (source: IntentSource, delayMs: number): void => {
  clearTimer(intentExpiryTimer);
  const sessionId = intentSession.value?.id;
  intentExpiryTimer = setTimeout(() => {
    sourcesAwaitingFreshInteraction.delete(source);
    if (intentSession.value?.id === sessionId && intentSession.value?.source === source) invalidateIntent();
  }, delayMs);
};
const beginOrRefreshIntent = (source: IntentSource, scrollTop: number): IntentSession | null => {
  const directInputAt = recordDirectInput();
  if (gateMode.value === 'blocked' || sourcesAwaitingFreshInteraction.has(source)) return null;
  const current = intentSession.value;
  if (current && current.source === source && directInputAt - current.startedAt > MAX_INTENT_SESSION_MS) {
    sourcesAwaitingFreshInteraction.add(source);
    invalidateIntent();
    return null;
  }
  if (current && current.source === source && !current.consumed) {
    current.lastDirectInputAt = directInputAt;
    return current;
  }
  invalidateIntent();
  const session: IntentSession = {
    id: ++nextIntentId,
    source,
    startedAt: directInputAt,
    lastDirectInputAt: directInputAt,
    startScrollTop: scrollTop,
    lastQualifiedScrollTop: scrollTop,
    sawAway: scrollTop >= TOP_REARM_PX,
    consumed: false,
    scrollWorkEpoch: scrollWorkEpoch.value,
  };
  intentSession.value = session;
  gateMode.value = 'intent';
  return session;
};
const beginScrollWork = (): number => {
  scrollWorkEpoch.value += 1;
  invalidateIntent();
  gateMode.value = 'blocked';
  clearTimer(blockedReleaseTimer);
  blockedReleaseTimer = null;
  return scrollWorkEpoch.value;
};
const nextAnimationFrame = (): Promise<void> => new Promise(resolve => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => resolve());
  else setTimeout(resolve, 16);
});
const settleScrollWork = async (epoch: number): Promise<void> => {
  await nextTick();
  const el = getConversationScrollContainer();
  let previous = el ? `${el.scrollTop}:${el.scrollHeight}` : '';
  let stableFrames = 0;
  while (stableFrames < 2 && gateMode.value === 'blocked' && scrollWorkEpoch.value === epoch) {
    await nextAnimationFrame();
    const currentEl = getConversationScrollContainer();
    const current = currentEl ? `${currentEl.scrollTop}:${currentEl.scrollHeight}` : '';
    stableFrames = current === previous ? stableFrames + 1 : 0;
    previous = current;
  }
  if (gateMode.value !== 'blocked' || scrollWorkEpoch.value !== epoch
    || readingHistory.value || pendingAnchor.value
    || touchedElement || activeScrollbarPointerId !== null) return;
  const quietRemaining = POST_WORK_INPUT_QUIET_MS - (now() - lastDirectInputAt);
  if (quietRemaining > 0) {
    blockedReleaseTimer = setTimeout(() => { void settleScrollWork(epoch); }, quietRemaining);
    return;
  }
  gateMode.value = 'idle';
};
const writeScrollTop = (write: (el: HTMLElement) => void): void => {
  const el = getConversationScrollContainer();
  if (!el) return;
  const epoch = beginScrollWork();
  write(el);
  void settleScrollWork(epoch);
};

const getDistanceFromBottom = (el: HTMLElement): number => el.scrollHeight - el.scrollTop - el.clientHeight;
const isNearBottom = (el: HTMLElement): boolean => getDistanceFromBottom(el) <= NEAR_BOTTOM_THRESHOLD_PX;
provideKeepPlace({ container: getConversationScrollContainer, content: () => conversationContent.value, isAtLatest: isNearBottom, isTouched: () => touchedElement !== null });
const updatePinnedStateFromScrollPosition = (el?: HTMLElement | null): void => {
  const target = el ?? getConversationScrollContainer();
  if (!target) return;
  shouldStickToBottom.value = isNearBottom(target);
  if (shouldStickToBottom.value) hasUnseenActivity.value = false;
};
const scrollToBottom = (): void => { writeScrollTop(el => { el.scrollTop = el.scrollHeight; }); };
const room = useSizeChange(conversationScrollContainer, () => props.keepLatestInView,
  () => { if (shouldStickToBottom.value) scrollToBottom(); else updatePinnedStateFromScrollPosition(); });
const followLatest = (): void => { shouldStickToBottom.value = true; hasUnseenActivity.value = false; void nextTick(scrollToBottom); };
const captureAnchor = (): EarlierPageAnchor | null => {
  const el = getConversationScrollContainer();
  if (!el) return null;
  const containerTop = el.getBoundingClientRect().top;
  const visuals = Array.from(el.querySelectorAll<HTMLElement>('[data-event-monitor-visual-key]'));
  const first = visuals.find(visual => visual.getBoundingClientRect().bottom >= containerTop) ?? null;
  return {
    scrollHeight: el.scrollHeight,
    scrollTop: el.scrollTop,
    visualId: first?.dataset.eventMonitorVisualKey ?? null,
    offset: first ? first.getBoundingClientRect().top - containerTop : 0,
  };
};
const dispatchEarlierPage = (): void => {
  const session = intentSession.value;
  if (session) session.consumed = true;
  pendingAnchor.value = captureAnchor();
  beginScrollWork();
  emit('load-earlier');
};
const retryEarlierPage = (): void => dispatchEarlierPage();
const restoreAnchor = async (): Promise<void> => {
  // The reader can scroll during the search for a card. Measure the old rows just before Vue prepends the page.
  const anchor = props.openRequest ? captureAnchor() : pendingAnchor.value;
  if (!anchor) {
    pendingAnchor.value = null;
    void settleScrollWork(scrollWorkEpoch.value);
    return;
  }
  await nextTick();
  const el = getConversationScrollContainer();
  if (el) {
    const retained = anchor.visualId
      ? Array.from(el.querySelectorAll<HTMLElement>('[data-event-monitor-visual-key]'))
        .find(visual => visual.dataset.eventMonitorVisualKey === anchor.visualId)
      : null;
    if (retained) {
      el.scrollTop += retained.getBoundingClientRect().top - el.getBoundingClientRect().top - anchor.offset;
    } else {
      el.scrollTop = anchor.scrollTop + (el.scrollHeight - anchor.scrollHeight);
    }
  }
  pendingAnchor.value = null;
  void settleScrollWork(scrollWorkEpoch.value);
};
const jumpToLatest = (): void => {
  beginScrollWork();
  requestView.stop();
  if (props.earlierPagesLoaded && !props.openRequest) emit('back-to-latest');
  pendingAnchor.value = null;
  followLatest();
};

const inputCanQualifyScroll = (session: IntentSession, inputAt: number): boolean => {
  if (session.source === 'touch' && touchedElement) return true;
  if (session.source === 'scrollbar' && activeScrollbarPointerId !== null) return true;
  return inputAt - session.lastDirectInputAt <= DIRECT_INPUT_EFFECT_MS;
};
const maybeRequestEarlier = (el: HTMLElement): void => {
  const session = intentSession.value;
  const inputAt = now();
  if (gateMode.value !== 'intent' || !session || session.consumed
    || session.scrollWorkEpoch !== scrollWorkEpoch.value
    || inputAt - session.startedAt > MAX_INTENT_SESSION_MS
    || !inputCanQualifyScroll(session, inputAt)) return;
  const scrollTop = el.scrollTop;
  if (scrollTop >= session.lastQualifiedScrollTop) return;
  const crossedTop = session.lastQualifiedScrollTop > TOP_TRIGGER_PX && scrollTop <= TOP_TRIGGER_PX;
  session.lastQualifiedScrollTop = scrollTop;
  if (session.sawAway && crossedTop && props.canLoadEarlier && !readingHistory.value) {
    dispatchEarlierPage();
  }
};
const handleConversationScroll = (event: Event): void => {
  const el = event.currentTarget as HTMLElement | null;
  if (!room.pending()) updatePinnedStateFromScrollPosition(el);
  if (el) maybeRequestEarlier(el);
};
const handleWheelInput = (event: WheelEvent): void => {
  if (!isTrusted(event)) return;
  if (gateMode.value === 'blocked') {
    recordDirectInput();
    return;
  }
  if (event.deltaY >= 0) return;
  const el = event.currentTarget as HTMLElement;
  beginOrRefreshIntent('wheel', el.scrollTop);
  endIntentAfter('wheel', WHEEL_IDLE_MS);
};
const handleKeyInput = (event: KeyboardEvent): void => {
  const upwardKey = event.key === 'ArrowUp' || event.key === 'PageUp' || event.key === 'Home'
    || (event.key === ' ' && event.shiftKey);
  if (!isTrusted(event) || !upwardKey) return;
  if (gateMode.value === 'blocked') {
    recordDirectInput();
    return;
  }
  const el = event.currentTarget as HTMLElement;
  beginOrRefreshIntent('keyboard', el.scrollTop);
  endIntentAfter('keyboard', DIRECT_INPUT_EFFECT_MS);
};
const handleTouchStart = (event: TouchEvent): void => {
  if (!isTrusted(event) || event.touches.length === 0) return;
  touchedElement = event.target;
  lastTouchY = event.touches[0].clientY;
  // A touch ends at the element it began on, which the answer being written may have replaced: then the feed hears nothing.
  touchedElement?.addEventListener('touchend', handleTouchEnd, { once: true });
  touchedElement?.addEventListener('touchcancel', handleTouchCancel, { once: true });
  if (gateMode.value === 'blocked') recordDirectInput();
};
const handleTouchMove = (event: TouchEvent): void => {
  if (!isTrusted(event) || !touchedElement || event.touches.length === 0) return;
  const touchY = event.touches[0].clientY;
  const movedTowardEarlier = lastTouchY !== null && touchY > lastTouchY;
  lastTouchY = touchY;
  if (!movedTowardEarlier) return;
  const el = event.currentTarget as HTMLElement;
  beginOrRefreshIntent('touch', el.scrollTop);
};
const handleTouchEnd = (): void => {
  touchedElement = null; lastTouchY = null;
  recordDirectInput();
  endIntentAfter('touch', DIRECT_INPUT_EFFECT_MS);
  if (gateMode.value === 'blocked') void settleScrollWork(scrollWorkEpoch.value);
};
const handleTouchCancel = (): void => {
  touchedElement = null; lastTouchY = null;
  sourcesAwaitingFreshInteraction.delete('touch');
  invalidateIntent();
  if (gateMode.value === 'blocked') void settleScrollWork(scrollWorkEpoch.value);
};
const isNativeScrollbarGutter = (el: HTMLElement, event: PointerEvent): boolean => {
  const gutterWidth = el.offsetWidth - el.clientWidth;
  if (gutterWidth <= 0) return false;
  const rect = el.getBoundingClientRect();
  const direction = typeof getComputedStyle === 'function' ? getComputedStyle(el).direction : 'ltr';
  return direction === 'rtl'
    ? event.clientX >= rect.left && event.clientX <= rect.left + gutterWidth
    : event.clientX <= rect.right && event.clientX >= rect.right - gutterWidth;
};
const handlePointerDown = (event: PointerEvent): void => {
  const el = event.currentTarget as HTMLElement;
  if (!isTrusted(event) || !isNativeScrollbarGutter(el, event)) return;
  activeScrollbarPointerId = event.pointerId;
  beginOrRefreshIntent('scrollbar', el.scrollTop);
};
const handlePointerMove = (event: PointerEvent): void => {
  if (!isTrusted(event) || event.pointerId !== activeScrollbarPointerId) return;
  const el = event.currentTarget as HTMLElement;
  beginOrRefreshIntent('scrollbar', el.scrollTop);
};
const handlePointerUp = (event: PointerEvent): void => {
  if (event.pointerId !== activeScrollbarPointerId) return;
  activeScrollbarPointerId = null;
  recordDirectInput();
  endIntentAfter('scrollbar', DIRECT_INPUT_EFFECT_MS);
  if (gateMode.value === 'blocked') void settleScrollWork(scrollWorkEpoch.value);
};
const handlePointerCancel = (event: PointerEvent): void => {
  if (event.pointerId !== activeScrollbarPointerId) return;
  activeScrollbarPointerId = null;
  sourcesAwaitingFreshInteraction.delete('scrollbar');
  invalidateIntent();
  if (gateMode.value === 'blocked') void settleScrollWork(scrollWorkEpoch.value);
};

const syncAutoScrollIfPinned = (): void => {
  const el = getConversationScrollContainer();
  if (!el || !shouldStickToBottom.value || isNearBottom(el)) return;
  scrollToBottom();
};
const scheduleAutoScrollCheck = useOncePerFrame(syncAutoScrollIfPinned); // a layout read: once per frame (autobyteus-358)
const resetForSubject = (): void => {
  beginScrollWork();
  pendingAnchor.value = null;
  revisionBaseline.value = props.presentationRevision;
  followLatest();
};
const invalidateForLostInteraction = (): void => {
  touchedElement = null;
  lastTouchY = null;
  activeScrollbarPointerId = null;
  sourcesAwaitingFreshInteraction.clear();
  invalidateIntent();
  if (gateMode.value === 'blocked') void settleScrollWork(scrollWorkEpoch.value);
};
const handleVisibilityChange = (): void => {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') invalidateForLostInteraction();
};

onMounted(() => {
  window.addEventListener('blur', invalidateForLostInteraction);
  window.addEventListener('pointerup', handlePointerUp as EventListener);
  window.addEventListener('pointercancel', handlePointerCancel as EventListener);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  scrollToBottom();
});
onUpdated(scheduleAutoScrollCheck);
onBeforeUnmount(() => {
  window.removeEventListener('blur', invalidateForLostInteraction);
  window.removeEventListener('pointerup', handlePointerUp as EventListener);
  window.removeEventListener('pointercancel', handlePointerCancel as EventListener);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  clearTimer(intentExpiryTimer);
  clearTimer(blockedReleaseTimer);
  clearTimer(loadingDelayTimer);
});

const requestView = useRequestInFeed(props, () => !!pendingAnchor.value, dispatchEarlierPage, getConversationScrollContainer,
  move => writeScrollTop(el => {
    move(el);
    shouldStickToBottom.value = getDistanceFromBottom(el) <= 1;
  }));
watch(() => [props.conversation.id, props.runId], () => { resetForSubject(); requestView.reset(); });
useOwnSendFollow(() => [...props.conversation.messages, ...props.pendingMessages], () => { requestView.stop(); followLatest(); }); // DC-007
watch(() => props.presentationRevision, revision => {
  if (revision <= revisionBaseline.value) {
    revisionBaseline.value = revision;
    hasUnseenActivity.value = false;
    return;
  }
  revisionBaseline.value = revision;
  // A loaded earlier page is not new activity: the anchor keeps what the person reads in place.
  if (pendingAnchor.value) return;
  if (shouldStickToBottom.value) void nextTick(() => { if (shouldStickToBottom.value) scrollToBottom(); });
  else hasUnseenActivity.value = true;
});
watch(readingHistory, reading => {
  clearTimer(loadingDelayTimer);
  loadingDelayTimer = null;
  showLoadingDots.value = false;
  if (reading) {
    loadingDelayTimer = setTimeout(() => {
      if (readingHistory.value) showLoadingDots.value = true;
    }, LOADING_PRESENTATION_DELAY_MS);
  }
  if (!reading && pendingAnchor.value) void restoreAnchor();
}, { immediate: true });
</script>
