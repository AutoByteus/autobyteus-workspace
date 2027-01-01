<template>
  <div
    class="flex min-w-0 flex-1 flex-col overflow-y-auto bg-white"
    :class="[membersLayout.open ? 'lg:pr-[var(--members-panel-width)]' : '', membersLayout.resizing ? '' : 'transition-[padding] duration-200 ease-out motion-reduce:transition-none']"
    :style="{ '--members-panel-width': `${membersLayout.width}px` }"
    data-test="chat-new"
  >
    <div class="flex flex-1 flex-col items-center justify-center px-4 pb-10 pt-[14vh] sm:px-6">
      <!-- The heading is who you talk to, and where you choose what to run (REQ-008/019). -->
      <div class="relative -top-6 flex max-w-full items-center justify-center sm:-top-10" data-test="chat-new-target">
        <RunTargetSwitcher
          :name="identity.name"
          :avatar-url="identity.avatarUrl"
          :current-key="currentTargetKey"
          :disabled="Boolean(draft?.starting)"
          :no-orgs="Boolean(draft?.projectChoice.projectId)"
          @choose="chooseTarget"
        />
      </div>
      <!-- Daily Assistant keeps its skill and @ hint; other targets show no subtitle. -->
      <p v-if="isDefaultAgent" class="mt-2 max-w-xl text-center text-sm text-gray-500" data-test="chat-new-subtitle">
        {{ $t('chat.new.subtitleDefaultBeforeSlash') }}
        <kbd class="rounded border border-gray-200 bg-gray-50 px-1 font-sans text-xs text-gray-600">/</kbd>
        {{ $t('chat.new.subtitleDefaultBetween') }}
        <kbd class="rounded border border-gray-200 bg-gray-50 px-1 font-sans text-xs text-gray-600">@</kbd>
        {{ $t('chat.new.subtitleDefaultAfterAt') }}
      </p>

      <div class="relative mt-8 w-full max-w-3xl">
        <RunDraftComposer
          v-if="draft && target"
          ref="composerRef"
          :draft="draft"
          :actions="chatDraftStore"
          :target="target"
          :name="identity.name"
          :placeholder="placeholder"
          :mention-source="mentionSource"
          @layout="membersLayout = $event"
        />
        <!-- Below the composer's members and starting lines, outside the centred flow so the field never jumps. -->
        <AutobyteusPackageLine
          v-if="packages.autobyteusPackageMissing"
          class="absolute inset-x-0 top-full px-4 pb-4 pt-6 text-center text-sm leading-6 text-gray-500"
          :before="$t('chat.new.package.before')"
          :link="$t('chat.new.package.link')"
          :after="$t('chat.new.package.after')"
          :action="$t('chat.new.package.action')"
          :end="$t('chat.new.package.end')"
          data-test="chat-new-package"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AutobyteusPackageLine from '~/components/agentPackages/AutobyteusPackageLine.vue'
import RunDraftComposer from '~/components/chat/RunDraftComposer.vue'
import RunTargetSwitcher, { type RunTargetChoice } from '~/components/run-settings/RunTargetSwitcher.vue'
import { createChatDraftComposerTarget } from '~/composables/chat/chatDraftComposerTarget'
import { useRunStart } from '~/composables/runSettings/useRunStart'
import type { MentionCandidateSource } from '~/composables/runSettings/useMentionCandidates'
import { useAgentPackagesStore } from '~/stores/agentPackagesStore'
import { useChatDraftStore } from '~/stores/chatDraftStore'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore'
import { DEFAULT_CHAT_AGENT_DEFINITION_ID } from '~/utils/chat/chatDefaults'
import { useLocalization } from '~/composables/useLocalization'

const router = useRouter()
const { t } = useLocalization()
const chatDraftStore = useChatDraftStore()
const agentDefinitionStore = useAgentDefinitionStore()
const teamDefinitionStore = useAgentTeamDefinitionStore()
const packages = useAgentPackagesStore()
const runStart = useRunStart()
const composerRef = ref<InstanceType<typeof RunDraftComposer> | null>(null)

const draft = computed(() => chatDraftStore.draft)
// One composer target per draft identity; a reset draft gets a fresh target.
const target = computed(() => (draft.value
  ? createChatDraftComposerTarget(draft.value, { navigate: (route) => router.push(route) })
  : null))

const agentDefinitionId = computed(() => (draft.value?.target.kind === 'agent' ? draft.value.target.agentDefinitionId : null))
const agentDefinition = computed(() => (agentDefinitionId.value
  ? agentDefinitionStore.getAgentDefinitionById(agentDefinitionId.value) ?? null
  : null))
const team = computed(() => {
  const current = draft.value?.target
  if (current?.kind !== 'team') return null
  return teamDefinitionStore.agentTeamDefinitions.find((entry) => entry.id === current.teamDefinitionId) ?? null
})
const isDefaultAgent = computed(() => agentDefinitionId.value === DEFAULT_CHAT_AGENT_DEFINITION_ID)
const agentName = computed(() => agentDefinition.value?.name || draft.value?.context.config.agentDefinitionName || '')
const identity = computed(() => (team.value
  ? { name: team.value.name, avatarUrl: team.value.avatarUrl ?? null }
  : { name: agentName.value, avatarUrl: agentDefinition.value?.avatarUrl || draft.value?.context.config.agentAvatarUrl || null }))
const currentTargetKey = computed(() => {
  const current = draft.value?.target
  if (!current) return ''
  return current.kind === 'team' ? `team:${current.teamDefinitionId}` : `agent:${current.agentDefinitionId}`
})

const placeholder = computed(() => {
  if (team.value) return t('chat.new.placeholderTeam', { team: team.value.name })
  if (!isDefaultAgent.value) return t('chat.new.placeholderAgent', { agent: agentName.value })
  return t('chat.new.placeholderDefault')
})

/** `@` names a unit to delegate to; the agent (or the team's coordinator) receives the message. */
const mentionSource = computed<MentionCandidateSource | null>(() => {
  const current = draft.value
  if (!current) return null
  return {
    kind: 'draft',
    target: current.target,
    focusedName: team.value ? (team.value.coordinatorMemberName || team.value.name) : agentName.value,
  }
})

// The member settings drawer docks on the right; on wide screens the page makes room for it.
const membersLayout = ref({ open: false, width: 0, resizing: false })

const chooseTarget = async (choice: RunTargetChoice) => {
  await runStart.switchTarget(choice, 'chat')
  if (choice.kind !== 'org') void nextTick(() => composerRef.value?.focus())
}

onMounted(() => {
  chatDraftStore.ensureDraft()
  void packages.readOnce()
})
</script>
