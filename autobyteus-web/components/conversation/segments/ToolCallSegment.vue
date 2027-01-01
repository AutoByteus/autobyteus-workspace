<template>
  <UserRequestSegment v-if="request" :key="request.id" :request="request" :presentation="presentation"
    :conversation-id="conversationId" @file-path-action="emit('file-path-action', $event)" />
  <ToolCallIndicator v-else
    :presentation="presentation"
  />
  <DelegationLaunchCard
    v-if="pendingStart"
    :pending-start-id="pendingStart.pendingStartId"
    :node="pendingStart.node"
    :agent-run-id="conversationId"
  />
</template>

<script setup lang="ts">
import UserRequestSegment from '../userAction/UserRequestSegment.vue';
import { askedUserActionOf } from '~/utils/userActionRequests/askedUserAction';
import type { ConversationFileLink } from '~/utils/eventMonitorFilePaths/absoluteFilePathAction';
import { computed } from 'vue';
import type { ToolCallSegment } from '~/types/segments';
import ToolCallIndicator from '~/components/conversation/ToolCallIndicator.vue';
import { buildToolCardPresentation } from '~/utils/toolCardPresentation';
import DelegationLaunchCard from '~/components/conversation/DelegationLaunchCard.vue';
import { pendingRemoteStartOfResult } from '~/utils/delegationToolResult';

const props = defineProps<{
  segment: ToolCallSegment;
  conversationId: string; // This is the runId
}>();

const emit = defineEmits<{ (event: 'file-path-action', action: ConversationFileLink): void }>();
const request = computed(() => askedUserActionOf(props.segment));
const presentation = computed(() => buildToolCardPresentation(props.segment));
/** autobyteus-771 UC-007: a delegation to another node held for the person's launch choice gets its card under the call. */
const pendingStart = computed(() => presentation.value.toolName === 'delegate_task' && presentation.value.statusKey === 'success'
  ? pendingRemoteStartOfResult(props.segment.result) : null);
</script>

<style scoped>
/* No style needed, wrapper only */
</style>
