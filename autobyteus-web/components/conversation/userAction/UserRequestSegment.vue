<template>
  <div :data-user-action-request="request.id">
    <RequestCard v-if="open" ref="cardRef" tabindex="-1" :card="card" :data-action="request.action" />
    <ToolCallIndicator v-else :presentation="presentation" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, type ComponentPublicInstance } from 'vue'
import type { AskedUserAction } from '~/types/userActionRequests'
import type { ToolCardPresentation } from '~/utils/toolCardPresentation'
import type { ConversationFileLink } from '~/utils/eventMonitorFilePaths/absoluteFilePathAction'
import { useActiveContextStore } from '~/stores/activeContextStore'
import { useUserActionFormStore } from '~/stores/userActionFormStore'
import { useUserActionCard } from '~/composables/userActionRequests/useUserActionCard'
import { useFieldAboveKeyboard } from '~/composables/userActionRequests/useFieldAboveKeyboard'
import RequestCard from './RequestCard.vue'
import ToolCallIndicator from '../ToolCallIndicator.vue'

const props = defineProps<{ request: AskedUserAction; presentation: ToolCardPresentation; conversationId: string }>()
const emit = defineEmits<{ (event: 'file-path-action', action: ConversationFileLink): void }>()
const active = useActiveContextStore()
const form = useUserActionFormStore()
const open = computed(() => active.activeAgentContext?.state.runId === props.conversationId && form.formRequestId === props.request.id)
const cardRef = ref<ComponentPublicInstance | null>(null)
const root = computed(() => (cardRef.value?.$el as HTMLElement | undefined) ?? null)
const card = useUserActionCard({ request: computed(() => props.request), runId: () => props.conversationId, root,
  openFile: action => emit('file-path-action', action) })
useFieldAboveKeyboard(root, card.phone)
</script>
