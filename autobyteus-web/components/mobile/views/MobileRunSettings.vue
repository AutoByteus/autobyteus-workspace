<template>
  <!-- Settings (autobyteus-458, UIS-003): the open subject's runtime and model, changed while that subject is stopped; a live subject
       shows the desktop's small red stop icon at the right of its name first. The rows are New run's; the selection, Save
       and the node's refusal are the desktop's saved-run settings (`useExistingRunConfigStore`). Every run has it
       (autobyteus-522): a run on another node shows one sentence instead of the rows and Save. -->
  <section class="fixed inset-0 z-20 flex h-[100dvh] flex-col bg-white text-slate-900" data-testid="mobile-run-settings">
    <MobileScreenBar :title="t('mobile.settings.title')" @back="$emit('back')" />

    <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
      <div v-if="team" role="group" class="mt-2 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-[0.9375rem] font-semibold">
        <button v-for="group in [false, true]" :key="String(group)" type="button" class="h-11 rounded-lg focus-visible:ring-2 focus-visible:ring-blue-500/40"
          :class="showTeam === group ? 'bg-white shadow-sm' : 'text-slate-600'" :aria-pressed="showTeam === group" @click="showTeam = group">
          {{ t(group ? 'runSettings.subject.teamSettings' : 'runSettings.subject.thisAgent') }}
        </button>
      </div>
      <div class="flex min-h-[3.75rem] items-center gap-2 py-2" data-testid="mobile-run-settings-subject">
        <span v-if="showTeam" class="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600" aria-hidden="true">
          <Icon icon="heroicons:user-group" class="h-4 w-4" />
          <span class="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white" :class="badge.dotClass" />
        </span>
        <span v-else class="h-2.5 w-2.5 flex-shrink-0 rounded-full" :class="badge.dotClass" aria-hidden="true" />
        <span class="min-w-0 flex-1">
          <span class="block truncate text-base font-semibold leading-5">{{ subjectName }}</span>
          <span class="block truncate text-xs leading-4 text-slate-500" data-testid="mobile-run-settings-status">{{ badge.subtitle }}</span>
        </span>
        <!-- A live subject: the desktop's small red stop icon; one tap, no confirmation. -->
        <button
          v-if="(live || stopAction.pending.value) && (showTeam || !team?.executionTree.application_binding)" ref="stopButton"
          type="button"
          class="-mr-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-red-500 active:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:opacity-50"
          :aria-label="team ? stopAction.label.value : t('mobile.settings.stopRun')"
          :title="team ? stopAction.label.value : t('mobile.settings.stopRun')"
          :disabled="stopAction.pending.value"
          data-testid="mobile-run-settings-stop"
          @click="stopAction.stop"
        >
          <Icon icon="heroicons:stop-20-solid" class="h-5 w-5" :class="{ 'animate-pulse motion-reduce:animate-none': stopAction.pending.value }" aria-hidden="true" />
        </button>
      </div>

      <!-- A run on another node: this node cannot change it (REQ-004). -->
      <p v-if="scope.kind === 'remote'" class="py-3 text-[0.9375rem] leading-6 text-slate-600" data-testid="mobile-run-settings-remote">{{ t('mobile.settings.remoteRun', { node: remoteView.remote.value?.nodeName ?? '' }) }}</p>

      <div v-if="switchLines.length" class="my-2 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 text-sm text-amber-900" role="alert" data-testid="mobile-run-settings-switch">
        <Icon icon="heroicons:exclamation-triangle" class="mt-3.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span class="min-w-0 flex-1 whitespace-pre-line break-words py-3">{{ switchLines.join('\n') }}</span>
        <button type="button" class="min-h-11 shrink-0 font-semibold text-blue-700" @click="store.refreshSwitched()">{{ t('runSettings.existing.refresh') }}</button>
      </div>
      <MobileRuntimeModelRows
        v-if="selection"
        :runtime-kind="selection.runtimeKind"
        :llm-model-identifier="selection.llmModelIdentifier"
        :seed-model-identifier="saved?.llmModelIdentifier ?? null"
        :llm-config="selection.llmConfig"
        :disabled="!canEdit"
        @update:runtime-kind="change({ runtimeKind: $event })"
        @update:llm-model-identifier="change({ llmModelIdentifier: $event })"
        @update:llm-config="change({ llmConfig: $event })"
      />

      <p v-if="lock?.endsWith('_running')" role="status" class="mt-2 flex items-center gap-2 text-sm text-slate-500">
        <Icon icon="heroicons:lock-closed" class="h-4 w-4 shrink-0" aria-hidden="true" />{{ t('runSettings.team.locked', { name: subjectName }) }}
      </p>
      <p v-if="restarted" class="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">{{ t('runSettings.team.startedAgain', { name: restarted }) }}</p>
      <template v-if="showTeam && team">
        <p class="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <Icon icon="heroicons:user-group" class="h-4 w-4 shrink-0" aria-hidden="true" />{{ t('runSettings.team.appliesToAll', { count: memberRows.length }) }}
        </p>
        <h2 class="mb-1 mt-5 text-xs font-medium uppercase tracking-wide text-slate-500">{{ t('runSettings.members.title') }}</h2>
        <ul class="divide-y divide-slate-100">
          <MobileTeamMemberRow v-for="row in memberRows" :key="row.id" :row="row" @change="changeTeamScope(row.address, $event)" />
        </ul>
      </template>
      <p v-if="refusal && (!restarted || stopAction.error.value)" class="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert" data-testid="mobile-run-settings-error">{{ refusal }}</p>
    </div>

    <div v-if="scope.kind !== 'remote'" class="flex-shrink-0 border-t border-slate-100 bg-white px-4 pb-3 pt-2">
      <button
        type="button"
        class="h-14 w-full rounded-2xl bg-blue-600 px-4 text-base font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="!canSave"
        data-testid="mobile-run-settings-save"
        @click="save"
      >{{ t('mobile.settings.save') }}</button>
    </div>
    <MobileTeamChangeSheet v-if="store.teamChange" :change="store.teamChange" @cancel="store.cancelTeamChange" @confirm="store.confirmTeamChange" />
  </section>
</template>

<script setup lang="ts">
import { useFollowRunLaunchChanges } from '~/composables/runSettings/useFollowRunLaunchChanges';
import { switchedUnderEditNote } from '~/utils/runSettings/switchedUnderEditNote';
import { useChatModelCatalog } from '~/composables/chat/useChatModelCatalog';
import { displayedRunStatus } from '~/utils/runStatusDisplay';
import { useRunSettingsPresentation } from '~/components/run-settings/useRunSettingsPresentation'
import { memberActivity, settingsBadge, settingsTeamActivity } from '~/utils/runSettings/teamSettingsActivity'
import { liveTeam, teamScopeAccess } from '~/utils/runSettings/teamScopeEditable'
import { existingAgentRunSelectionsEqual as equal } from '~/services/runConfigEditing/existingAgentModelConfigDraft'
import MobileTeamChangeSheet from './MobileTeamChangeSheet.vue'
import MobileTeamMemberRow from './MobileTeamMemberRow.vue'
import { computed, onBeforeUnmount, watch, ref, nextTick } from 'vue';
import { Icon } from '@iconify/vue';
import MobileScreenBar from '~/components/mobile/common/MobileScreenBar.vue';
import MobileRuntimeModelRows from '~/components/mobile/newRun/MobileRuntimeModelRows.vue';
import { useRunStopAction, type RunStopSubject } from '~/composables/runSettings/useRunStopAction';
import { useTargetConversation } from '~/composables/workspace/useTargetConversation';
import { useLocalization } from '~/composables/useLocalization';
import { useExistingRunConfigStore } from '~/stores/existingRunConfigStore';
import type { ExistingAgentRunSelection } from '~/types/agent/ExistingRunModelConfigDraft';
import type { ActiveAgentWorkspaceTarget } from '~/types/workspace/activeAgentWorkspaceTarget';
import { mobileRunSettingsScope, type MobileRunSettingsScope } from '~/utils/mobile/mobileRunSettingsScope';
import { mobileRunSubjectLine } from '~/utils/mobile/mobileRunSubjectLine';

const props = defineProps<{ target: ActiveAgentWorkspaceTarget; parentName: string | null }>();
const emit = defineEmits<{ (event: 'back'): void }>();

const { t } = useLocalization();
const { displayName, remoteView } = useTargetConversation(() => props.target);
const subjectLine = computed(() => mobileRunSubjectLine({
  status: displayedRunStatus(props.target.context.state.currentStatus, props.target.context.state.lastTurnFailed),
  backgroundTasksRunning: props.target.context.state.backgroundTasksRunning,
  unreachable: remoteView.unreachable.value, parentName: props.parentName, t,
}));

const store = useExistingRunConfigStore();
const draft = computed(() => store.draft);
const { modelLabel } = useChatModelCatalog();
const { ensureCatalog } = useRunSettingsPresentation();
const showTeam = ref(false)
const stopButton = ref<HTMLButtonElement>()
const team = computed(() => draft.value?.kind === 'team' ? draft.value : null)
const teamName = computed(() => props.parentName || team.value?.executionTree.root_team.team_definition_name || '')
const subjectName = computed(() => showTeam.value ? teamName.value : displayName.value)
useFollowRunLaunchChanges();
/**
 * The open run's scope, the same object while it is the same run and member: a Save or a stop changes the open run's
 * context, which rebuilds an equal scope; a new one would read the run again (discarding the Save's own result) and
 * would count as another stop subject (hiding a failed stop's message).
 */
const scope = computed<MobileRunSettingsScope>((previous) => {
  const next = mobileRunSettingsScope(props.target);
  return previous && JSON.stringify(previous) === JSON.stringify(next) ? previous : next;
});

// The run's saved settings are read from the node each time the screen opens and when another run is opened; a run on
// another node has none here.
const shown = computed(() => scope.value.kind === 'team' && showTeam.value ? { ...scope.value, address: '/' } : scope.value)
watch(scope, (current) => {
  showTeam.value = false
  if (current.kind === 'remote') { store.clear(); return; }
  if (current.kind === 'agent') void store.loadAgentCanonical(current.runId);
  else if (current.kind === 'team') void store.loadTeamCanonical(current.teamRunId);
  else void store.loadAgentOrgCanonical(current.orgRunId);
}, { immediate: true });
onBeforeUnmount(() => store.clear());

/** The open run's own selection in the loaded draft: the run's for an agent run, its scope's in a Team or Org run. */
const scopeOf = () => {
  const current = draft.value, open = shown.value;
  if (!current || open.kind === 'remote' || current.kind !== open.kind) return null;
  if (current.kind === 'agent') {
    if (open.kind !== 'agent' || current.runId !== open.runId) return null;
    const metadata = current.metadata;
    return {
      saved: { runtimeKind: metadata.runtimeKind ?? 'autobyteus', llmModelIdentifier: metadata.llmModelIdentifier, llmConfig: metadata.llmConfig ?? null },
      draft: current.draftSelection,
    };
  }
  const found = current.planner.scopesByAddress[open.address];
  return found ? { saved: found.originalSelection, draft: found.draftSelection } : null;
};
const switchLines = computed(() => {
  const current = draft.value, open = shown.value, member = scope.value;
  if (!current || open.kind === 'remote' || member.kind === 'remote') return [];
  const keys = current.kind === 'agent' ? ['/'] : Object.keys(current.planner.scopesByAddress);
  const own = keys.flatMap(key => {
    const launch = store.switchedUnderEdit[key];
    const name = current.kind === 'agent' ? null : current.kind === 'team' && key === '/' ? teamName.value
      : key === member.address ? displayName.value : key.split('/').at(-1) ?? key;
    return launch ? [{ key, launch, name }] : [];
  });
  return switchedUnderEditNote(own, [], open.address, modelLabel);
});

const selection = computed<ExistingAgentRunSelection | null>(() => scopeOf()?.draft ?? null);
const saved = computed<ExistingAgentRunSelection | null>(() => scopeOf()?.saved ?? null);

const teamActive = computed(() => team.value && liveTeam(team.value.teamRunId, team.value.isActive))
/** A save, a read or a refresh of the draft is under way: nothing can be changed until it ends. */
const busy = computed(() => store.saving || store.loadingCanonical || store.reconciling || store.reconciliationRequired)
const memberRows = computed(() => {
  const d = team.value
  if (!d) return []
  const parent = d.planner.scopesByAddress['/']!.draftSelection
  return d.executionTree.root_team.members.map(node => {
    const member = d.planner.scopesByAddress[node.address]!
    const activity = memberActivity(node.agent_run_id, !!teamActive.value)
    // The member's own lock, never the Team's: a stopped member can be changed while its Team runs.
    const access = teamScopeAccess(d, node.address)
    return { id: node.agent_run_id, address: node.address, name: node.address.split('/').at(-1)!, activity,
      lock: access.lock, editable: access.editable && !busy.value, badge: settingsBadge(activity),
      selection: member.draftSelection, savedModelIdentifier: member.originalSelection.llmModelIdentifier,
      preview: !equal(member.originalSelection, member.draftSelection), customized: !equal(member.draftSelection, parent) }
  })
})
watch(() => showTeam.value && team.value ? Object.values(team.value.planner.scopesByAddress).map(scope => scope.draftSelection.runtimeKind) : [],
  runtimes => { for (const runtime of new Set(runtimes)) ensureCatalog(runtime) })
const selected = computed(() => memberRows.value.find(row => row.id === props.target.context.state.runId))
const live = computed(() => team.value ? showTeam.value ? teamActive.value : !!selected.value && selected.value.activity.status !== 'offline' : !!draft.value?.isActive)
const lock = computed(() => team.value && shown.value.kind === 'team' ? teamScopeAccess(team.value, shown.value.address).lock : null)
const restarted = computed(() => {
  if (!team.value) return null
  return teamScopeAccess(team.value, '/').lock === 'team_started' ? teamName.value
    : memberRows.value.find(row => row.lock === 'member_started')?.name
})
watch(teamActive, active => {
  if (active && store.teamChange) {
    store.cancelTeamChange()
    showTeam.value = true
    void nextTick(() => stopButton.value?.focus())
  }
})
const canEdit = computed(() => Boolean(draft.value && draft.value.editability.editable && !live.value && !busy.value));

/**
 * One change to a scope of the Team's draft (the Team itself or one member); the store refuses a scope that may not be changed.
 * The scope's choice is read at each call: another runtime arrives as three changes in a row (runtime, model, settings).
 */
const changeTeamScope = (address: string, patch: Partial<ExistingAgentRunSelection>): void => {
  const current = team.value?.planner.scopesByAddress[address];
  if (current) store.updateTeamScopeModelConfig(address, { ...current.draftSelection, ...patch });
};

/** One change of the shown subject's rows, written into the open run's own scope of the draft. */
const change = (patch: Partial<ExistingAgentRunSelection>): void => {
  const current = selection.value, open = shown.value;
  if (!current || open.kind === 'remote' || !canEdit.value) return;
  const next: ExistingAgentRunSelection = { ...current, ...patch };
  if (open.kind === 'agent') store.updateAgentModelConfig({ llmModelIdentifier: next.llmModelIdentifier, llmConfig: next.llmConfig }, next.runtimeKind);
  else if (open.kind === 'team') changeTeamScope(open.address, patch);
  else store.updateAgentOrgScopeModelConfig(open.address, next);
};

/**
 * Save: a changed selection with a model, which the desktop's rules allow (the store decides). Every changed Team or Org member
 * needs a model too, whichever view is open: the store does not check that.
 */
const canSave = computed(() => Boolean(selection.value?.llmModelIdentifier) && store.patches.every(patch => Boolean(patch.llmModelIdentifier)) && store.canSave);
/** The node's refusal in its own words (the screen stays and nothing changes), or a stop that failed. */
const refusal = computed(() => (store.feedback?.kind === 'error' ? store.feedback.message : stopAction.error.value));

const save = async (): Promise<void> => {
  if (!canSave.value) return;
  const confirmed = store.confirmation
  if (await store.save() && !confirmed) emit('back');
};

/**
 * The stop targets the shown subject, then re-reads the run. On the
 * phone's shell: an Org stop leaves the route to the phone, so Settings stays open (CR-001).
 */
const stopSubject = computed<RunStopSubject | null>(() => {
  const open = shown.value;
  if (open.kind === 'remote') return null;
  if (open.kind === 'agent') return { kind: 'agent', runId: open.runId };
  if (open.kind === 'team') return showTeam.value
    ? { kind: 'team', teamRunId: open.teamRunId, name: teamName.value }
    : { kind: 'team_member', teamRunId: open.teamRunId, memberRunId: props.target.context.state.runId, name: displayName.value };
  return { kind: 'agent_org', orgRunId: open.orgRunId };
});
const stopAction = useRunStopAction(stopSubject, { shell: 'mobile', onStopped: async () => { await store.reloadCanonical(); } });
const badge = computed(() => {
  if (!team.value) return subjectLine.value
  const activity = showTeam.value ? settingsTeamActivity(memberRows.value.map(row => row.activity), !!teamActive.value)
    : selected.value?.activity ?? { status: 'offline' }
  const state = settingsBadge(activity, stopAction.pending.value, !showTeam.value && props.target.context.state.lastTurnFailed)
  const status = t(state.labelKey, state.labelParams)
  return { dotClass: state.dotClass, subtitle: showTeam.value ? status : t('runSettings.team.memberLine', { status, team: teamName.value }) }
})
</script>
