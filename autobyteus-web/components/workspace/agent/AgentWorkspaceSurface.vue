<template>
  <div class="flex h-full flex-col bg-white" data-testid="agent-workspace-surface">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-3 py-2 sm:px-4" :class="remote ? 'min-h-14' : ''">
      <div class="flex min-w-0 flex-1 items-center space-x-3">
        <DefinitionAvatar
          class="h-8 w-8 shrink-0 rounded-lg bg-slate-100 text-[0.625rem] font-semibold tracking-wide text-slate-600"
          kind="agent"
          :name="agentName"
          :avatar-url="avatarUrl"
          :initials="initials"
        />
        <h4 class="truncate text-base font-medium text-gray-800" :title="headerFullTitle" data-test="agent-workspace-title">{{ headerTitle }}</h4>
        <!-- autobyteus-278: the node that runs this run, next to its name. -->
        <RemoteNodeChip v-if="remote" :node-name="remote.nodeName" size="header" />
        <AgentStatusDisplay v-bind="headingActivity" />
      </div>
      <WorkspaceHeaderActions
        v-if="showHeaderActions && remoteView.headerActionsAllowed.value"
        :show-edit-config="showEditConfig"
        :show-new-run="!owningApplication"
        @new-agent="$emit('new-agent')"
        @edit-config="$emit('edit-config')"
      />
    </div>
    <RemoteRunNotice v-if="remote && remoteView.unreachable.value" :node-name="remote.nodeName" @retry="remoteView.retry()" />
    <WorkspaceRecoveryNotice
      v-if="recoveryNotice"
      :message="recoveryNotice"
    />
    <div class="min-h-0 flex-1">
      <AgentEventMonitor
        :read-only="readOnly"
        :conversation="target.context.state.conversation"
        :run-id="target.context.state.runId"
        :agent-name="agentName"
        :agent-avatar-url="avatarUrl || null"
        :inter-agent-sender-name-by-id="senderNameByAgentRunId"
        :presentation-revision="target.context.state.eventMonitorPresentationRevision"
        :history-context="target.context"
        :browse-subject="target.browse"
        :owning-application="owningApplication"
        :skill-tagging="skillTagging"
        :composer-placeholder="remoteView.composerPlaceholder(composerPlaceholder)"
        class="h-full"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { displayedRunStatus } from '~/utils/runStatusDisplay'
import { computed, watch } from 'vue'
import { useBuilderRunsStore } from '~/stores/builderRunsStore'
import { useRunTreeStore } from '~/stores/runTreeStore'
import { builderConversationStatus } from '~/stores/builderConversationStatus'
import type { ActiveAgentWorkspaceTarget } from '~/types/workspace/activeAgentWorkspaceTarget'
import AgentEventMonitor from '~/components/workspace/agent/AgentEventMonitor.vue'
import AgentStatusDisplay from '~/components/workspace/agent/AgentStatusDisplay.vue'
import WorkspaceHeaderActions from '~/components/workspace/common/WorkspaceHeaderActions.vue'
import WorkspaceRecoveryNotice from '~/components/workspace/common/WorkspaceRecoveryNotice.vue'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import RemoteNodeChip from '~/components/workspace/remote/RemoteNodeChip.vue'
import RemoteRunNotice from '~/components/workspace/remote/RemoteRunNotice.vue'
import { useTargetConversation } from '~/composables/workspace/useTargetConversation'
import { useStandaloneRunTitle } from '~/composables/chat/useStandaloneRunTitle'
import type { SkillTaggingCapability } from '~/composables/agentInput/useSkillTagMenu'
import DefinitionAvatar from '~/components/common/DefinitionAvatar.vue'
import { useApplicationRunOwner } from '~/composables/applications/useApplicationRunOwner'

const props = withDefaults(defineProps<{
  target: ActiveAgentWorkspaceTarget
  showHeaderActions?: boolean
  /** ⚙ (Edit Config); hidden for a `temp-*` context, which has no saved settings. */
  showEditConfig?: boolean
  recoveryNotice?: string | null
  /** `/` skill tags in the box; supplied only for standalone agent runs. */
  skillTagging?: SkillTaggingCapability | null
  /** Composer placeholder for a target without skill tags. */
  composerPlaceholder?: string | null
}>(), { showHeaderActions: false, showEditConfig: true, recoveryNotice: null, skillTagging: null, composerPlaceholder: null })
defineEmits<{ (event: 'new-agent'): void; (event: 'edit-config'): void }>()

const builders = useBuilderRunsStore()
const building = computed(() => {
  const runId = props.target.context.state.runId
  return builders.pageOf(runId) ? runId : null
})
watch(building, (id, _, cleanup) => {
  if (id) cleanup(useRunTreeStore().hold({ kind: 'agent', runId: id }))
}, { immediate: true })
const headingActivity = computed(() => {
  const state = props.target.context.state
  const status = displayedRunStatus(state.currentStatus, state.lastTurnFailed)
  return building.value ? builderConversationStatus(building.value, status, state.backgroundTasksRunning)
    : { status, backgroundTasksRunning: state.backgroundTasksRunning }
})

const definitions = useAgentDefinitionStore()
// autobyteus-732 (G): a run an installed application started, however it was opened: no box, no "+", ⚙ read-only.
const { applicationOwnerOfRun } = useApplicationRunOwner()
const owningApplication = computed(() => applicationOwnerOfRun(props.target.context.state.runId))
// autobyteus-278: a run another node runs shows its node, has no ⚙ or ＋, a notice when its node did not answer, and a box naming it.
const { displayName: agentName, readOnly, senderNameByAgentRunId, remoteView } = useTargetConversation(() => props.target)
const remote = remoteView.remote
const avatarUrl = computed(() => props.target.context.config.agentAvatarUrl?.trim()
  || definitions.getAgentDefinitionById(props.target.context.config.agentDefinitionId)?.avatarUrl?.trim()
  || '')
const initials = computed(() => agentName.value.split(/\s+/).filter(Boolean).slice(0, 2)
  .map((part) => part[0]?.toUpperCase() ?? '').join('') || 'AI')
// A standalone run is titled by its run summary (the first message), like its Workspaces tree row.
const standaloneRunTitle = useStandaloneRunTitle(computed(() =>
  props.target.kind === 'standalone_agent' ? props.target.context : null))
const fallbackTitle = computed(() => {
  if (props.target.context.state.runId.startsWith('temp-')) return `New - ${agentName.value}`
  const suffix = props.target.context.state.runId.slice(-4).toUpperCase()
  return `${agentName.value} - ${suffix}`
})
// A run delegated by the run whose view shows it, an Agent run's or an Org's, is titled by its name alone (autobyteus-461
// SR-091, CR-461-115): one name everywhere, as its row names it.
const isRunChild = computed(() => props.target.kind === 'agent_run_task_agent' || props.target.kind === 'agent_run_task_team_member'
  || props.target.kind === 'agent_org_task_agent')
const headerTitle = computed(() => isRunChild.value ? agentName.value : standaloneRunTitle.title.value ?? fallbackTitle.value)
const headerFullTitle = computed(() => isRunChild.value ? agentName.value : standaloneRunTitle.fullTitle.value ?? fallbackTitle.value)

</script>
