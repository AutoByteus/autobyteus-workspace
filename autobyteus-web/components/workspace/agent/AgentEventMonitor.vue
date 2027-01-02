<template>
  <!-- On the phone (autobyteus-506): the phone conversation layout, at the phone's Text size through the root font size
       (autobyteus-525); the desktop keeps its own. -->
  <div
    class="flex h-full min-h-0 flex-col gap-3 overflow-hidden overscroll-none p-4"
    :class="{ 'phone-conversation': phoneConversation, 'composer-folded': folded }"
    data-testid="agent-event-monitor"
    @mousedown="onMouseDown"
  >
    <AgentConversationFeed
      class="min-h-0 flex-1"
      :conversation="conversation"
      :pending-messages="historyContext?.state.pendingMessages ?? []"
      :run-id="effectiveRunId"
      :agent-name="agentName"
      :agent-avatar-url="agentAvatarUrl"
      :user-avatar-url="userAvatarUrl"
      :peer-run-node="peerRunNode"
      :inter-agent-sender-name-by-id="interAgentSenderNameById"
      :compaction-activities="compactionActivities"
      :presentation-revision="presentationRevision"
      :history-state="earlier.state.value"
      :open-request="openRequest"
      :form-request-id="form.formRequestId"
      :can-load-earlier="earlier.canLoadEarlier.value"
      :earlier-pages-loaded="historyContext?.state.earlierPagesLoaded === true"
      :enable-event-monitor-file-actions="true"
      :keep-latest-in-view="available"
      @pointerdown.capture="onFeedPointerDown"
      @click="onFeedClick"
      @file-path-action="handleFilePathAction"
      @load-earlier="earlier.loadEarlier"
      @back-to-latest="earlier.backToLatest"
    />

    <!-- Why a file link did not open: on read-only conversations too (autobyteus-426 REQ-019). -->
    <div v-if="filePreviewStatus" class="shrink-0">
      <p
        class="mb-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
        role="status"
        aria-live="polite"
        data-testid="event-monitor-file-preview-status"
      >
        {{ filePreviewStatus }}
      </p>
    </div>
    <!-- autobyteus-732 (DEC-013): a run an application started is read-only here; the application gives it its work. -->
    <!-- autobyteus-927: a conversation of the Agent Builder and no builder on this node: what is missing stands where he
         would write. -->
    <BuilderPackage v-if="builderMissing" :page="ofBuilder ?? undefined" :older="builderStore && 'older' in builderStore && builderStore.older || false" class="shrink-0 self-center" />
    <ApplicationOwnedRunNotice v-else-if="!readOnly && owningApplication" class="m-3 shrink-0" :application="owningApplication" />
    <div
      v-else-if="hasComposer" v-show="!folded" :id="composerRegionId" ref="composerRegion"
      class="shrink-0" :class="{ 'pointer-events-none': settling }" data-testid="agent-event-monitor-composer"
    >
      <slot name="composerContext" />
      <!-- A mentioned unit that could not be involved in this run (REQ-008); hidden otherwise. -->
      <CollaboratorAddFailureNotice />
      <!-- A message that did not reach the node (autobyteus-540): its draft is back below; hidden otherwise. -->
      <MessageNotDeliveredNotice />
      <slot name="composer">
        <AgentUserInputForm :before-send="beforeSend" :skill-tagging="skillTagging" :placeholder="composerPlaceholder" />
      </slot>
    </div>
    <PhoneFoldedComposer v-if="folded" v-show="!buttonsAway" :controls="composerRegionId" @unfold="unfold" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, provide, ref, shallowRef, useId, watch } from 'vue';
import { useWorkspaceToolReveal } from '~/composables/layout/useWorkspaceToolReveal';
import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';
import '~/assets/css/phone-conversation.css';
import type { Conversation } from '~/types/conversation';
import PhoneFoldedComposer from '~/components/agentInput/PhoneFoldedComposer.vue';
import { usePhoneComposerFold } from '~/composables/agentInput/usePhoneComposerFold';
import { useComposerTarget } from '~/composables/agentInput/useComposerTarget';
import { useVoiceInputStore } from '~/stores/voiceInputStore';
import AgentUserInputForm from '~/components/agentInput/AgentUserInputForm.vue';
import BuilderPackage from '~/components/workspace/agent/BuilderPackage.vue';
import { useBuilderRunsStore } from '~/stores/builderRunsStore';
import { useAppBuilderStore } from '~/stores/appBuilderStore';
import { useAgentBuilderStore } from '~/stores/agentBuilderStore';
import ApplicationOwnedRunNotice from '~/components/applications/ApplicationOwnedRunNotice.vue';
import type { RunOwnerApplication } from '~/stores/runHistoryTypes';
import CollaboratorAddFailureNotice from '~/components/agentInput/CollaboratorAddFailureNotice.vue';
import MessageNotDeliveredNotice from '~/components/agentInput/MessageNotDeliveredNotice.vue';
import type { SkillTaggingCapability } from '~/composables/agentInput/useSkillTagMenu';
import { useUserActionFormStore } from '~/stores/userActionFormStore';
import { useShownOpenRequest } from '~/composables/userActionRequests/useShownOpenRequest';
import AgentConversationFeed from '~/components/workspace/agent/AgentConversationFeed.vue';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import type { ConversationFileLink } from '~/utils/eventMonitorFilePaths/absoluteFilePathAction';
import { useEarlierHistory } from '~/services/agentStreaming/earlierHistory';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { AgentRunReadSubject } from '~/types/agent/agentRunReadSubject';
import { FILE_ON_OTHER_NODE_MESSAGE_KEY, RUN_VIEW_FILES_KEY, remoteRunFileNode } from '~/composables/remoteRuns/remoteRunFile';
import { resolveConversationImage } from '~/utils/eventMonitorFilePaths/conversationImage';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useLocalization } from '~/composables/useLocalization';
import { usePersonProfileStore } from '~/stores/personProfileStore';

const props = defineProps<{
  conversation: Conversation;
  readOnly?: boolean;
  runId?: string;
  agentName?: string;
  agentAvatarUrl?: string | null;
  interAgentSenderNameById?: Record<string, string>;
  beforeSend?: () => void | Promise<void>;
  presentationRevision?: number;
  /** The view whose earlier history scrolling up reads (autobyteus-688 C-4); none: no earlier history here. */
  historyContext?: AgentContext | null;
  browseSubject: AgentRunReadSubject;
  /** `/` skill tags in the box; standalone agent runs only. */
  skillTagging?: SkillTaggingCapability | null;
  /** Composer placeholder when there are no skill tags (e.g. "Message code reviewer…"). */
  composerPlaceholder?: string | null;
  /** The installed application that started this run: its notice replaces the box (autobyteus-732, G). */
  owningApplication?: RunOwnerApplication | null;
}>();

const activityStore = useAgentActivityStore();
const windowNodeContextStore = useWindowNodeContextStore();
const effectiveRunId = computed(() => props.runId || props.conversation.id);
const form = useUserActionFormStore();
// A Team's member belongs to its Team's run, which is what was started in the Agent Builder.
const builderRuns = useBuilderRunsStore();
const ofBuilder = computed(() => builderRuns.pageOf(props.browseSubject.kind === 'teamMember' ? props.browseSubject.teamRunId : effectiveRunId.value));
// Its store is made only for such a conversation: it holds the page's draft.
const builderStore = shallowRef<ReturnType<typeof useAgentBuilderStore | typeof useAppBuilderStore> | null>(null);
watch(ofBuilder, (of) => {
  if (!of) return;
  builderStore.value = of === 'appBuilder' ? useAppBuilderStore() : useAgentBuilderStore();
  void builderStore.value.readDefinitions();
}, { immediate: true });
const builderMissing = computed(() => ofBuilder.value && builderStore.value?.presence === 'missing');
const openRequest = useShownOpenRequest(() => effectiveRunId.value);
// The person's picture beside their messages (autobyteus-674 W-3), read once per page. `UserMessage` shows it only on a
// message this node's person wrote: in a run another node runs, the message that node marks as this node's owner's
// (autobyteus-685 D2); every other message shows the default icon.
const personProfileStore = usePersonProfileStore();
void personProfileStore.ensureLoaded();
/** The node that runs this run, as this node labels it, when another node runs it. */
const peerRunNode = computed(() => remoteRunFileNode(effectiveRunId.value));
const userAvatarUrl = computed(() => personProfileStore.avatarUrl);
const compactionActivities = computed(() => activityStore.getCompactionActivities(effectiveRunId.value));
const filePreviewStatus = ref('');
// The monitor is reused across runs: a status line about one run's file does not stay on another (autobyteus-647 D-6).
watch(effectiveRunId, () => { filePreviewStatus.value = ''; });
const revealTool = useWorkspaceToolReveal();
// Taken in setup: it reads the route through inject, which the lazily created opener cannot (autobyteus-427).
const mobileNavigation = isMobileRemoteAccessRuntime() ? useMobileNavigation() : null;
/** The phone's conversation layout; never on the desktop. */
const phoneConversation = isMobileRemoteAccessRuntime();
const hasComposer = computed(() => !props.readOnly && !props.owningApplication && !builderMissing.value);
const composerRegion = ref<HTMLElement | null>(null);
const composerRegionId = `run-composer-${useId()}`;
const target = phoneConversation ? useComposerTarget() : null;
const voice = phoneConversation ? useVoiceInputStore() : null;
const { available, folded, buttonsAway, settling, onFeedPointerDown, onFeedClick, onMouseDown, unfold } =
  usePhoneComposerFold({
    phoneRuntime: phoneConversation,
    hasComposer,
    runId: () => effectiveRunId.value,
    notDelivered: () => target?.value?.context.messageNotDelivered,
    dictating: () => voice?.isDictating ?? false,
    region: composerRegion,
    field: () => composerRegion.value?.querySelector('textarea') ?? null,
  });
let isLive = true;
onBeforeUnmount(() => { isLive = false; });
const earlier = useEarlierHistory({ context: () => props.historyContext ?? null, subject: () => props.browseSubject });

const { t } = useLocalization();
// A path attachment of a message in a remote run is on that run's node: this status line says so and nothing is read
// (autobyteus-471 REQ-003). File links decide the same in `useEventMonitorFilePreview`, pictures in the resolver here.
provide(RUN_VIEW_FILES_KEY, {
  refuseRemoteRunPath: () => {
    const node = remoteRunFileNode(effectiveRunId.value);
    if (node) filePreviewStatus.value = t(FILE_ON_OTHER_NODE_MESSAGE_KEY, { node });
    return node !== null;
  },
  imageResourceResolver: (source) => resolveConversationImage(source, {
    restBaseUrl: windowNodeContextStore.boundEndpoints.rest,
    onOtherNode: peerRunNode.value !== null,
  }),
});
const handleFilePathAction = async (action: ConversationFileLink): Promise<void> => {
  // Keep the launcher effect boundary out of Markdown rendering and passive
  // message arrival. It is created only for explicit user activation.
  const originRunId = effectiveRunId.value;
  const isOriginCurrent = () => isLive && effectiveRunId.value === originRunId;
  const { useEventMonitorFilePreview } = await import('~/composables/useEventMonitorFilePreview');
  if (!isOriginCurrent()) return;
  const result = await useEventMonitorFilePreview({ revealTool, mobileNavigation, isOriginCurrent, originRunId: () => originRunId }).openPath(action);
  if (!isOriginCurrent()) return;
  filePreviewStatus.value = result.status === 'opened' ? '' : result.message;
};
</script>
