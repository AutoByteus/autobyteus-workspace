<template>
  <ChatComposer
    :key="draft.id"
    ref="composerRef"
    :class="fieldClass"
    :target="target"
    :placeholder="placeholder"
    :skill-options="team ? null : options.skillOptions.value"
    :skills-all-installed="options.skillsAllInstalled.value"
    :mention-source="mentionSource"
    :starting="draft.starting"
    :send-blocked-reason="sendBlockedReason"
    :sendable="sendable"
    autofocus
  >
    <template v-if="$slots.chips" #chips>
      <slot name="chips" />
    </template>
    <template v-if="!continuing" #footer-left>
      <!-- One chip for where the run works: the folder, or the Project it starts under (REQ-004). -->
      <ChatWorkspaceMenu
        :workspace="draft.workspace"
        :projects="projectStore.projects"
        :project-id="draft.projectChoice.projectId"
        @select="actions.setWorkspace"
        @select-project="chooseProject"
      />
      <ChatApprovalToggle
        :model-value="effectiveAutoExecuteTools(controls.runtimeKind.value, draft.autoExecuteTools)"
        :locked="isAutoApproveLockedForRuntime(controls.runtimeKind.value)"
        @update:model-value="actions.setAutoExecuteTools"
      />
    </template>
    <template v-if="!continuing" #footer-right>
      <ChatModelMenu
        :runtime-kind="controls.runtimeKind.value"
        :llm-model-identifier="controls.llmModelIdentifier.value"
        :model-label="controls.modelLabel.value"
        @select="controls.selectModel"
      />
      <!-- CR-005: Thinking and the other-setting chips keep their size; only the model name truncates. -->
      <ChatThinkingControl
        class="flex-shrink-0"
        :schema="controls.thinkingSchema.value"
        :llm-config="controls.llmConfig.value"
        @update="controls.selectModelConfig"
      />
      <!-- REQ-022: the model's other settings (e.g. Codex Fast mode), one chip each. -->
      <ChatModelOptionControl
        v-for="option in modelOptions"
        :key="option.key"
        class="flex-shrink-0"
        :option="option"
        compact-on-phone
        @update="controls.selectModelConfig(applyModelOption(controls.llmConfig.value, option.key, $event))"
      />
    </template>
  </ChatComposer>

  <!-- No "Files are saved in …" line: the workspace control names the workspace (path on hover). -->
  <p v-if="draft.starting && !continuing" class="mt-2.5 text-center text-xs text-gray-400" data-test="chat-new-hint">
    {{ $t('chat.new.starting', { name, runtime: runtimeLabel }) }}
  </p>
  <!-- Team: members follow the composer unless customized here (REQ-002). -->
  <RunMembersLine
    v-else-if="team && !continuing"
    :key="`${draft.context.state.runId}:${team.id}`"
    class="mt-2.5"
    subject-kind="team"
    :subject-name="team.name"
    :nodes="teamMembers"
    @change="(address, change) => change.field !== 'workspace' && actions.changeTeamMember(address, change)"
    @reset="actions.resetTeamMember"
    @reset-all="actions.resetTeamMembers"
    @layout="emit('layout', $event)"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, toRef } from 'vue'
import ChatComposer from '~/components/chat/ChatComposer.vue'
import ChatWorkspaceMenu from '~/components/chat/ChatWorkspaceMenu.vue'
import ChatApprovalToggle from '~/components/chat/ChatApprovalToggle.vue'
import ChatModelMenu from '~/components/chat/ChatModelMenu.vue'
import ChatThinkingControl from '~/components/chat/ChatThinkingControl.vue'
import ChatModelOptionControl from '~/components/chat/ChatModelOptionControl.vue'
import RunMembersLine from '~/components/run-settings/RunMembersLine.vue'
import { useChatDraftModelControls } from '~/components/chat/chatDraftModelControls'
import { useChatComposerOptions } from '~/composables/chat/useChatComposerOptions'
import type { ComposerTarget } from '~/composables/agentInput/useComposerTarget'
import type { MentionCandidateSource } from '~/composables/runSettings/useMentionCandidates'
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore'
import { useLLMProviderConfigStore } from '~/stores/llmProviderConfig'
import { useWorkspaceStore } from '~/stores/workspace'
import { useProjectStore } from '~/stores/projectStore'
import { projectFolderOf } from '~/stores/chatDraftProjectChoice'
import { resolveChatLaunchReadiness } from '~/services/chat/chatLaunchService'
import { sameRunWorkspaceChoice } from '~/services/workspace/runWorkspaceChoice'
import { hasSendableDraft } from '~/services/runSubmission/agentPrimaryAction'
import { DEFAULT_AGENT_RUNTIME_KIND } from '~/types/agent/AgentRunConfig'
import type { RunDraft, RunDraftActions } from '~/types/chat/RunDraft'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import { effectiveAutoExecuteTools, isAutoApproveLockedForRuntime } from '~/utils/agentRunRuntimeDraftPolicy'
import { applyModelOption, buildModelOptions } from '~/utils/runSettings/modelOptions'
import { buildTeamMemberTree } from '~/utils/runSettings/runMemberTree'
import { useLocalization } from '~/composables/useLocalization'

/**
 * The composer of a draft that has not started a run yet: the field, its footer controls, and below it the starting line
 * or a Team's members. The page that holds the draft says what sending does (`target`) and applies the edits (`actions`).
 */
const props = withDefaults(defineProps<{
  draft: RunDraft
  actions: RunDraftActions
  target: ComposerTarget
  /** Who is being started, for the starting line. */
  name: string
  placeholder: string
  mentionSource: MentionCandidateSource | null
  /** Sending to an existing conversation, without new-run choices. */
  continuing?: boolean
  /** The page requires words as well as a selected subject or attachments. */
  needsWords?: boolean
  /** The page has something to send with an empty field. */
  sendable?: boolean
  /** Classes of the field's box, such as its outline while something is dragged over the page. */
  fieldClass?: string
}>(), { sendable: false, fieldClass: '' })
/** The members drawer docks on the right; on wide screens the page makes room for it. */
const emit = defineEmits<{ layout: [layout: { open: boolean; width: number; resizing: boolean }] }>()

const { t } = useLocalization()
const teamDefinitionStore = useAgentTeamDefinitionStore()
const catalogs = useLLMProviderConfigStore()
const workspaceStore = useWorkspaceStore()
const projectStore = useProjectStore()
const composerRef = ref<InstanceType<typeof ChatComposer> | null>(null)

const agentDefinitionId = computed(() => (props.draft.target.kind === 'agent' ? props.draft.target.agentDefinitionId : null))
const options = useChatComposerOptions(agentDefinitionId)
const controls = useChatDraftModelControls(toRef(props, 'draft'), props.actions)
const modelOptions = computed(() => buildModelOptions(controls.thinkingSchema.value, controls.llmConfig.value, {
  default: t('chat.modelOption.default'),
  on: t('chat.modelOption.on'),
  off: t('chat.modelOption.off'),
}))
// A draft with no runtime yet starts on the default runtime (as `useRuntimeScopedModelSelection` resolves it).
const runtimeLabel = computed(() => agentRuntimeName(controls.runtimeKind.value.trim() || DEFAULT_AGENT_RUNTIME_KIND))

const chooseProject = (projectId: string | null) =>
  props.actions.setProject(projectId, projectFolderOf(projectId ? projectStore.getProjectById(projectId) : null))

const team = computed(() => {
  const target = props.draft.target
  if (target.kind !== 'team') return null
  return teamDefinitionStore.agentTeamDefinitions.find((entry) => entry.id === target.teamDefinitionId) ?? null
})
const teamMembers = computed(() => {
  const draft = props.draft
  if (!team.value) return []
  return buildTeamMemberTree({
    team: team.value,
    root: {
      workspace: draft.workspace,
      runtimeKind: draft.context.config.runtimeKind,
      llmModelIdentifier: draft.context.config.llmModelIdentifier,
      llmConfig: draft.context.config.llmConfig ?? null,
      autoExecuteTools: draft.autoExecuteTools,
    },
    agentOverrides: draft.teamAgentOverrides,
    pinnedAddresses: draft.pinnedMemberAddresses,
    launchNotes: draft.memberLaunchNotes,
  }, {
    schemaFor: (runtimeKind, llmModelIdentifier) => catalogs.modelConfigSchemaByIdentifier(runtimeKind, llmModelIdentifier),
    sameWorkspace: sameRunWorkspaceChoice,
  })
})

const sendBlockedReason = computed(() => {
  if (props.needsWords && !props.draft.context.requirement.trim()) return props.placeholder
  if (props.continuing) return null
  if (!props.sendable && !hasSendableDraft(props.draft.context)) return null
  const readiness = resolveChatLaunchReadiness(props.draft)
  return readiness.ready ? null : readiness.reason
})

// What the footer chip offers: the node's folders and Projects (no Projects: no Projects tab).
onMounted(() => {
  if (!workspaceStore.workspacesFetched) void workspaceStore.fetchAllWorkspaces().catch(() => undefined)
  void projectStore.fetchProjects().catch(() => undefined)
})

defineExpose({ focus: () => composerRef.value?.focus(), focusEnd: () => composerRef.value?.focusEnd() })
</script>
