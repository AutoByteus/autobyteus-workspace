<template>
  <!-- autobyteus-781 (UC-012, UIS-005, DEC-016..018): an application's Configure on the phone, over the desktop's setup
       (useApplicationLaunchSetup). Each agent or team once, by its own name, with New run's Runtime and Model rows (and the
       model's settings) and Folder row, under the desktop's sentence on which conversations they reach (autobyteus-86,
       autobyteus-98); then the app's settings. Keys show their state only (DEC-017). One Save sends every changed part; a
       part the node refuses shows its reason there, and one whose Save told of conversations shows that there. -->
  <section class="fixed inset-0 z-30 flex h-[100dvh] flex-col bg-white text-slate-900" data-testid="mobile-application-configure">
    <header class="flex h-12 flex-shrink-0 items-center border-b border-slate-200 bg-white pl-1 pr-1">
      <button
        type="button"
        class="flex h-12 min-w-0 items-center gap-2 rounded-full pl-3 pr-4 text-slate-600 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        data-testid="mobile-application-configure-back"
        @click="leave"
      >
        <Icon icon="heroicons:arrow-left-20-solid" class="h-6 w-6 flex-shrink-0" aria-hidden="true" />
        <span class="truncate text-base font-medium text-slate-700">{{ appName }}</span>
      </button>
      <h1 class="sr-only">Configure {{ appName }}</h1>
    </header>

    <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6" data-testid="mobile-application-configure-scroll">
      <!-- autobyteus-72: the desktop's notice of missing extensions, with "on {node}" and no link: a phone has no Settings for it. -->
      <ApplicationRequiredExtensionsNotice class="mt-3" :application-id="applicationId" :app-name="appName" :node-name="nodeName" :links-to-settings="false" />

      <p v-if="setup.loading && !setup.configurationViews.length" class="mt-6 flex items-center gap-2 text-[0.9375rem] font-medium text-slate-600" role="status">
        <Icon icon="heroicons:arrow-path-20-solid" class="h-4 w-4 animate-spin text-slate-400 motion-reduce:animate-none" aria-hidden="true" />
        Loading…
      </p>
      <p v-else-if="loadError" :class="REFUSAL" class="mt-3" role="alert" data-testid="mobile-application-configure-load-error">{{ loadError }}</p>

      <!-- DEC-018: the desktop's readiness notice, with "on {node}"; its "choose another" fix only (no sign-in here). -->
      <section v-if="setup.notice" class="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900" role="alert" data-testid="mobile-application-readiness-notice">
        <h2 class="text-base font-semibold">{{ setup.notice.title }}</h2>
        <ul class="mt-2 list-disc space-y-1 pl-5">
          <li v-for="problem in setup.notice.problems" :key="problem.text">{{ problem.text }}</li>
        </ul>
        <p class="mt-2">{{ setup.notice.effect }}</p>
        <p v-for="fix in chooseFixes" :key="fix" class="mt-2">{{ fix }}</p>
        <button type="button" class="mt-3 h-11 rounded-lg border border-amber-300 bg-white px-4 text-sm font-medium text-amber-900 active:bg-amber-100 disabled:opacity-60" :disabled="setup.checking" data-testid="mobile-application-readiness-check" @click="setup.checkAgain()">{{ setup.checking ? 'Checking…' : 'Check again' }}</button>
      </section>

      <p v-if="editableViews.length" class="mt-3 text-sm leading-5 text-slate-500" data-testid="mobile-application-new-conversations-note">{{ t('applications.components.applications.ApplicationLaunchSetupPanel.newConversationsNote') }}</p>

      <section v-for="(view, index) in editableViews" :key="view.slot.slotKey" :class="index > 0 ? 'mt-3' : ''" :data-testid="`mobile-application-slot-${view.slot.slotKey}`">
        <h2 class="flex min-h-[2.75rem] items-center gap-2.5 pt-2">
          <span class="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-[0.6875rem] font-semibold text-slate-600" aria-hidden="true">
            <Icon v-if="view.slot.defaultExecutionResourceRef.kind === 'AGENT_TEAM'" icon="heroicons:user-group-20-solid" class="h-4 w-4" />
            <template v-else>{{ initialsOf(view.resourceName) }}</template>
          </span>
          <span class="min-w-0 truncate text-base font-semibold text-slate-900">{{ view.resourceName }}</span>
        </h2>
        <MobileRuntimeModelRows
          :runtime-kind="rowsOf(view).runtimeKind"
          :llm-model-identifier="rowsOf(view).llmModelIdentifier"
          :seed-model-identifier="savedValuesOf(view).llmModelIdentifier || null"
          :llm-config="rowsOf(view).llmConfig"
          :disabled="saving"
          @update:runtime-kind="onRuntime(view, $event)"
          @update:llm-model-identifier="onModel(view, $event)"
          @update:llm-config="onConfig(view, $event)"
        />
        <MobileChoiceSheet
          :model-value="folderOf(view)"
          label="Folder"
          :items="folderItems"
          :disabled="saving"
          :selected-label="folderLabel(folderOf(view))"
          :test-id="`mobile-application-folder-${view.slot.slotKey}`"
          item-noun="folders"
          @update:model-value="onFolder(view, $event)"
          @open="folderSlotKey = view.slot.slotKey"
        >
          <template #footer>
            <div class="flex gap-2">
              <input
                v-model="pathDraft"
                :data-testid="`mobile-application-folder-path-${view.slot.slotKey}`"
                class="h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-base"
                placeholder="Open a folder by path"
                aria-label="Open a folder by path"
                autocomplete="off"
                :disabled="workspaces.isLoadingPath.value"
                @keydown.enter.prevent="openPath(view)"
              >
              <button type="button" class="h-12 rounded-xl bg-blue-600 px-5 text-base font-semibold text-white disabled:opacity-50" :data-testid="`mobile-application-folder-open-${view.slot.slotKey}`" :disabled="!pathDraft.trim() || workspaces.isLoadingPath.value" @click="openPath(view)">
                {{ workspaces.isLoadingPath.value ? 'Loading…' : 'Open' }}
              </button>
            </div>
            <p v-if="workspaces.error.value && folderSlotKey === view.slot.slotKey" class="mt-2 text-sm text-red-700" :data-testid="`mobile-application-folder-error-${view.slot.slotKey}`">{{ workspaces.error.value }}</p>
          </template>
        </MobileChoiceSheet>
        <p v-if="setup.saveErrors[view.slot.slotKey]" :class="REFUSAL" class="mt-2" role="alert" :data-testid="`mobile-application-slot-error-${view.slot.slotKey}`">{{ setup.saveErrors[view.slot.slotKey] }}</p>
        <p
          v-if="setup.saveMessages[view.slot.slotKey]?.aboutConversations"
          class="mt-2 rounded-xl border p-3 text-sm"
          :class="setup.saveMessages[view.slot.slotKey]!.failed ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-emerald-200 bg-emerald-50 text-emerald-800'"
          role="status"
          :data-testid="`mobile-application-slot-message-${view.slot.slotKey}`"
        >{{ setup.saveMessages[view.slot.slotKey]!.text }}</p>
      </section>

      <section v-if="fields.length" class="mt-3" data-testid="mobile-application-settings">
        <h2 class="flex min-h-[2.75rem] items-center pt-2 text-base font-semibold text-slate-900">Settings</h2>
        <MobileApplicationSettingRow
          v-for="entry in fields"
          :key="entry.field.key"
          :field="entry.field"
          :state="entry.state"
          :draft="setup.configuration.drafts[entry.field.key]!"
          :disabled="saving"
          :error="refusalOf(entry.field.key)"
          @update:draft="setup.configuration.updateDraft(entry.field.key, $event)"
        />
      </section>

      <p v-if="fields.some((entry) => entry.field.kind === 'secret')" class="mt-4 flex items-start gap-2 text-sm leading-5 text-slate-500" data-testid="mobile-application-configure-computer-note">
        <Icon icon="heroicons:lock-closed-20-solid" class="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-300" aria-hidden="true" />
        Keys change in AutoByteus on your computer.
      </p>
    </div>

    <!-- autobyteus-789 (DC-P05, REQ-016): Save shows only after a change, so it never looks broken. Saving: a spinner and
         "Saving…", and the rows wait. A refusal keeps the bar; a change back to the saved values takes it away. -->
    <Transition enter-from-class="translate-y-full" enter-active-class="transition-transform duration-200 ease-out" leave-to-class="translate-y-full" leave-active-class="transition-transform duration-150 ease-in">
      <div v-if="dirty || saving" class="flex-shrink-0 border-t border-slate-200 bg-white px-4 pt-3 shadow-[0_-4px_12px_rgba(15,23,42,0.06)]" style="padding-bottom: max(0.75rem, env(safe-area-inset-bottom))" data-testid="mobile-application-configure-save-bar">
        <!-- autobyteus-86: for changed Settings only; the sentence above the agents says what their changes reach. -->
        <p v-if="isRunning && setup.configuration.dirty" class="pb-2 text-[0.8125rem] leading-5 text-slate-500" data-testid="mobile-application-configure-running-note">{{ t('applications.fullMode.changesApplyNote', { name: appName }) }}</p>
        <button
          type="button"
          class="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 text-base font-bold text-white active:bg-blue-700 disabled:cursor-wait"
          :disabled="saving"
          data-testid="mobile-application-configure-save"
          @click="save"
        >
          <Icon v-if="saving" icon="svg-spinners:ring-resize" class="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
          {{ saving ? 'Saving…' : 'Save' }}
        </button>
      </div>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed, onMounted, reactive, ref, toRef } from 'vue';
import type { ApplicationLaunchSlotView } from '@autobyteus/application-sdk-contracts';
import ApplicationRequiredExtensionsNotice from '~/components/applications/setup/ApplicationRequiredExtensionsNotice.vue';
import MobileApplicationSettingRow from '~/components/mobile/applications/MobileApplicationSettingRow.vue';
import MobileChoiceSheet from '~/components/mobile/newRun/MobileChoiceSheet.vue';
import MobileRuntimeModelRows from '~/components/mobile/newRun/MobileRuntimeModelRows.vue';
import { useMobileLaunchWorkspaces } from '~/composables/mobile/useMobileLaunchWorkspaces';
import { useApplicationLaunchSetup } from '~/composables/useApplicationLaunchSetup';
import { buildConfigurationChanges } from '~/composables/useApplicationConfiguration';
import { useLocalization } from '~/composables/useLocalization';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';
import { buildDraftFromView } from '~/utils/application/applicationLaunchProfile';
import { applicationSlotScope, applyApplicationSlotChange, withApplicationSlotFolder } from '~/utils/application/applicationSlotScope';
import { modelConfigsEqual } from '~/utils/teamRunConfigUtils';

const props = defineProps<{ applicationId: string; appName: string; nodeName: string }>();
const emit = defineEmits<{ (event: 'back'): void; (event: 'saved'): void }>();

const REFUSAL = 'rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700';
const { t } = useLocalization();
const running = useRunningApplicationsStore();
const setup = useApplicationLaunchSetup({ applicationId: toRef(props, 'applicationId'), appName: toRef(props, 'appName'), nodeName: toRef(props, 'nodeName') });
const workspaces = useMobileLaunchWorkspaces();
onMounted(() => { void workspaces.refresh().catch(() => undefined); });

const isRunning = computed(() => running.stateOf(props.applicationId) === 'RUNNING');
const loadError = computed(() => setup.loadError || setup.configuration.loadError);
/** An agent or team the node can read (it has the application's own values): the rest is the notice's to explain. */
const editableViews = computed(() => setup.configurationViews.filter((view) => view.packageBaseline && setup.drafts[view.slot.slotKey]));
const fields = computed(() => setup.configuration.view?.fields.filter(({ field }) => setup.configuration.drafts[field.key]) ?? []);
const chooseFixes = computed(() => (setup.notice?.fixes ?? []).flatMap((fix) => (fix.kind === 'CHOOSE' ? [fix.text] : [])));
/**
 * A setting's refusal, at the setting (DC-P04): the rule it breaks, or the node's reason for the settings' save, which the
 * node gives for the whole save: it shows at the first changed setting.
 */
const refusalOf = (key: string): string => {
  const issue = setup.configuration.fieldIssues[key];
  if (issue) return issue;
  const view = setup.configuration.view;
  if (!setup.configuration.saveError || !view) return '';
  return buildConfigurationChanges(view, setup.configuration.drafts)[0]?.key === key ? setup.configuration.saveError : '';
};
const dirty = computed(() => setup.configurationViews.some((view) => setup.isSlotDirty(view)) || setup.configuration.dirty);
const initialsOf = (name: string): string => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('');

// Runtime then Model, as New run: a runtime chosen without its model yet stays on the rows (Model reads "Choose") until a
// model is chosen; only then is the agent's or team's draft changed, by the desktop's rules.
const pendingRuntime = reactive<Record<string, string>>({});
const scopeOf = (view: ApplicationLaunchSlotView) => applicationSlotScope(view, setup.drafts[view.slot.slotKey]!);
const savedValuesOf = (view: ApplicationLaunchSlotView) => applicationSlotScope(view, buildDraftFromView(view)).values;
const rowsOf = (view: ApplicationLaunchSlotView) => {
  const { values } = scopeOf(view);
  const pending = pendingRuntime[view.slot.slotKey];
  return pending ? { runtimeKind: pending, llmModelIdentifier: '', llmConfig: null } : values;
};
const updateDraft = (view: ApplicationLaunchSlotView, change: Parameters<typeof applyApplicationSlotChange>[2]): void => {
  setup.updateDraft(view.slot.slotKey, applyApplicationSlotChange(view, setup.drafts[view.slot.slotKey]!, change));
};
const onRuntime = (view: ApplicationLaunchSlotView, runtimeKind: string): void => {
  if (runtimeKind === scopeOf(view).values.runtimeKind) delete pendingRuntime[view.slot.slotKey];
  else pendingRuntime[view.slot.slotKey] = runtimeKind;
};
const onModel = (view: ApplicationLaunchSlotView, llmModelIdentifier: string): void => {
  if (!llmModelIdentifier) return;
  const runtimeKind = rowsOf(view).runtimeKind;
  delete pendingRuntime[view.slot.slotKey];
  updateDraft(view, { field: 'model', choice: { runtimeKind, llmModelIdentifier } });
};
const onConfig = (view: ApplicationLaunchSlotView, llmConfig: Record<string, unknown> | null): void => {
  if (pendingRuntime[view.slot.slotKey] || modelConfigsEqual(llmConfig, scopeOf(view).values.llmConfig)) return;
  updateDraft(view, { field: 'thinking', llmConfig });
};

// Folder: "Default folder" (the application's own, `''`), the node's folders, and any path opened here.
const folderSlotKey = ref<string | null>(null);
const pathDraft = ref('');
const folderOf = (view: ApplicationLaunchSlotView): string => scopeOf(view).folder;
const folderItems = computed(() => [
  { id: '', label: 'Default folder', detail: setup.defaultWorkspaceRootPath ?? undefined },
  ...workspaces.workspaceItems.value.filter((item) => item.detail && item.detail !== item.id).map((item) => ({ id: item.detail!, label: item.label, detail: item.detail })),
]);
const folderLabel = (path: string): string => (path ? path.split(/[\\/]/).filter(Boolean).at(-1) ?? path : 'Default folder');
const onFolder = (view: ApplicationLaunchSlotView, folder: string): void => {
  setup.updateDraft(view.slot.slotKey, withApplicationSlotFolder(setup.drafts[view.slot.slotKey]!, folder));
};
/** As New run: the node opens the path or refuses it, in its words under the field. */
const openPath = async (view: ApplicationLaunchSlotView): Promise<void> => {
  const path = pathDraft.value.trim();
  if (!path || workspaces.isLoadingPath.value) return;
  folderSlotKey.value = view.slot.slotKey;
  try {
    const opened = await workspaces.loadByPath(path);
    pathDraft.value = '';
    onFolder(view, opened.rootPath);
  } catch {
    // The refusal is `workspaces.error`, shown under the field.
  }
};

const saving = ref(false);
/** Saved, and still here to say what happened to the conversations (autobyteus-98): leaving then counts as the Save's. */
const savedHere = ref(false);
const leave = (): void => { if (savedHere.value) emit('saved'); else emit('back'); };
async function save(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  try {
    if (!await setup.saveAll()) return;
    if (editableViews.value.some((view) => setup.saveMessages[view.slot.slotKey]?.aboutConversations)) savedHere.value = true;
    else emit('saved');
  } finally {
    saving.value = false;
  }
}
</script>
