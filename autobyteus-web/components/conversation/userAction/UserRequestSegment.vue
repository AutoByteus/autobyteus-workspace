<template>
  <!-- what an agent asks the user for. While the request is open it is a card, in place
       of the tool call's own line; afterwards one small line says what was asked. -->
  <RequestCard v-if="open" :data-user-action-request="request.id" ref="cardRef" :card="card" :data-action="request.action" />

  <!-- On the phone it is plain text: his message under it shows what he answered, and the phone's activity has no details. -->
  <component
    :is="phone ? 'p' : 'button'"
    v-else
    :type="phone ? undefined : 'button'"
    class="my-2 flex max-w-full items-center gap-1.5 py-0.5 text-left text-xs leading-5 text-gray-500 sm:max-w-xl"
    :class="phone ? '' : 'rounded hover:text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'"
    data-testid="user-request-closed"
    v-on="phone ? {} : { click: openActivity }"
  >
    <Icon icon="heroicons:hand-raised-20-solid" class="h-4 w-4 flex-shrink-0 text-gray-400" aria-hidden="true" />
    <span class="min-w-0" :class="phone ? 'break-words' : 'truncate'">{{ closedLine }}</span>
    <Icon v-if="!phone" icon="heroicons:chevron-right-20-solid" class="h-4 w-4 flex-shrink-0 text-gray-400" aria-hidden="true" />
  </component>
</template>

<script setup lang="ts">
import { computed, watchEffect, ref, type ComponentPublicInstance } from 'vue';
import { Icon } from '@iconify/vue';
import type { ToolCallSegment as ToolCall } from '~/types/segments';
import type { AskedUserAction } from '~/types/userActionRequests';
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore';
import RequestCard from './RequestCard.vue';
import { askedLine } from '~/utils/userActionRequests/requestAnswers';
import { useUserActionCard } from '~/composables/userActionRequests/useUserActionCard';
import { useFieldAboveKeyboard } from '~/composables/userActionRequests/useFieldAboveKeyboard';
import { useLocalization } from '~/composables/useLocalization';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { useRightSideTabs } from '~/composables/useRightSideTabs';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';
import type { ConversationFileLink } from '~/utils/eventMonitorFilePaths/absoluteFilePathAction';

const props = defineProps<{ request: AskedUserAction; segment: ToolCall; conversationId: string }>();
const emit = defineEmits<{ (event: 'file-path-action', action: ConversationFileLink): void }>();

const { t } = useLocalization();
const phone = isMobileRemoteAccessRuntime();
const activeContextStore = useActiveContextStore();
const requests = useUserActionRequestsStore();
const request = computed(() => props.request);
const closedLine = computed(() => askedLine(props.request, t));
const inThisChat = computed(() => activeContextStore.activeAgentContext?.state.runId === props.conversationId);
const open = computed(() => inThisChat.value && activeContextStore.openRequest?.id === props.request.id);
watchEffect(() => {
  if (inThisChat.value && activeContextStore.peer && activeContextStore.peerRequest !== props.request.id) {
    requests.forgetPeerRequest(props.request.id);
  }
});

const cardRef = ref<ComponentPublicInstance | null>(null);
const root = computed(() => (cardRef.value?.$el as HTMLElement | undefined) ?? null);
const card = useUserActionCard({ request, runId: () => props.conversationId, root, openFile: (action) => emit('file-path-action', action) });
useFieldAboveKeyboard(root, phone);

/** The whole request, in the activity beside the chat (computer only). */
const { setActiveTab } = useRightSideTabs();
const openActivity = () => {
  const runId = activeContextStore.activeAgentContext?.state.runId;
  if (runId) useAgentActivityStore().setHighlightedActivity(runId, props.segment.invocationId);
  setActiveTab('progress');
};
</script>
