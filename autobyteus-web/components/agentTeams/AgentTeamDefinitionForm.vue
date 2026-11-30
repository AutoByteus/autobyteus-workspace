<template>
  <form @submit.prevent="handleSubmit" class="rounded-xl border border-slate-200 bg-white shadow-sm">
    <div class="space-y-6 p-6">
      <div v-if="personalBase">
        <PersonalSettingsNote :base="personalBase" kind="collaboration" />
        <p v-if="resetError" class="mt-1 text-sm text-red-600">{{ resetError }}</p>
      </div>
      <section class="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <h2 class="text-base font-semibold text-slate-900">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.basics') }}</h2>
        <div class="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-[16rem_minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <div>
            <div class="flex items-start gap-3">
              <DefinitionAvatar
                class="h-24 w-24 shrink-0 rounded-xl border border-slate-200 bg-slate-100 text-slate-700"
                kind="team"
                :name="formData.name || 'Team'"
                :avatar-url="previewAvatarUrl"
                :alt="$t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.team_avatar_preview')"
                data-test="team-avatar-preview"
              >
                <template #fallback><span class="text-xl font-semibold tracking-wide text-slate-600">{{ avatarInitials }}</span></template>
              </DefinitionAvatar>
              <div class="space-y-2">
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    class="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
                    :disabled="fileUploadStore.isUploading"
                    @click="triggerAvatarPicker"
                  >{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.upload_avatar') }}</button>
                  <button
                    v-if="formData.avatarUrl"
                    type="button"
                    data-test="team-avatar-remove"
                    class="inline-flex items-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    @click="clearAvatar"
                  >
                    {{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.removeAvatar') }}
                  </button>
                </div>
                <p class="text-xs text-slate-500">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.png_jpg_square_recommended') }}</p>
                <PersonalSettingMark :base="personalBase" :active="isPersonal('AVATAR')" :busy="resetting !== null" @reset="resetPersonal('AVATAR')" />
                <p v-if="previewFromPackage" class="text-xs text-slate-500" data-test="team-avatar-from-package">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.avatarFromPackage') }}</p>
                <p v-if="fileUploadStore.isUploading" class="text-xs text-blue-600">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.uploading_avatar') }}</p>
                <p v-else-if="avatarUploadError" class="text-xs text-red-600">{{ avatarUploadError }}</p>
              </div>
            </div>
            <input
              ref="avatarFileInputRef"
              type="file"
              class="hidden"
              accept="image/jpeg,image/png,image/gif,image/webp"
              @change="handleAvatarFileSelected"
            />
          </div>

          <div>
            <label for="team-name" class="block text-sm font-medium text-slate-700">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.team_name') }}</label>
            <input
              id="team-name"
              v-model="formData.name"
              type="text"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              :placeholder="$t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.e_g_content_production_unit')"
              required
            />
            <p class="mt-1 text-xs text-slate-500">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.member_names_auto_fill_from_dragged') }}</p>
            <p v-if="formErrors.name" class="mt-1 text-xs text-red-600">{{ formErrors.name }}</p>
          </div>

          <div>
            <label for="team-description" class="block text-sm font-medium text-slate-700">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.team_description') }}</label>
            <textarea
              id="team-description"
              v-model="formData.description"
              rows="2"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              :placeholder="$t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.descriptionPlaceholder')"
              required
            />
            <p v-if="formErrors.description" class="mt-1 text-xs text-red-600">{{ formErrors.description }}</p>
          </div>
        </div>

        <div class="mt-3">
          <label for="team-category" class="block text-sm font-medium text-slate-700">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.category') }}</label>
          <input
            id="team-category"
            v-model="formData.category"
            type="text"
            class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            :placeholder="$t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.e_g_software_engineering')"
          />
        </div>

        <div class="mt-3">
          <label for="team-instructions" class="block text-sm font-medium text-slate-700">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.instructions') }}</label>
          <textarea
            id="team-instructions"
            v-model="formData.instructions"
            rows="8"
            class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            :placeholder="$t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.instructionsPlaceholder')"
            required
          />
        </div>
      </section>

      <div
        v-if="isApplicationOwnedTeam"
        class="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800"
      >
        {{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.applicationOwnedBundleNotice') }}
      </div>

      <section class="grid grid-cols-1 gap-4 xl:grid-cols-[18rem_minmax(0,1fr)_16rem]">
        <AgentTeamLibraryPanel
          :search="librarySearch"
          :agent-items="filteredAgentItems"
          @update:search="updateLibrarySearch"
          @add="addNodeFromLibrary"
          @dragstart-item="handleLibraryDragStart"
        />

        <section
          class="rounded-lg border border-slate-200 bg-white p-3"
          @drop.prevent="handleCanvasDrop"
          @dragover.prevent="isCanvasDragOver = true"
          @dragleave="isCanvasDragOver = false"
        >
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-slate-900">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.team_canvas') }}</h3>
            <div class="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700">
              <DefinitionAvatar class="h-6 w-6 rounded-md bg-slate-200 text-[0.625rem] font-semibold text-slate-700" kind="team" :name="formData.name || 'Team'"
                :avatar-url="previewAvatarUrl" :alt="$t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.team_avatar')">
                <template #fallback>{{ avatarInitials }}</template>
              </DefinitionAvatar>
              <span class="max-w-[10rem] truncate">{{ formData.name || $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.untitledTeam') }}</span>
            </div>
          </div>

          <p class="mt-2 text-xs text-slate-500">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.libraryToCanvasHint') }}</p>

          <div class="mt-3 space-y-2">
            <div
              v-for="(node, index) in formData.nodes"
              :key="`${node.memberName}-${index}`"
              class="rounded-md border p-3"
              :class="[
                selectedNodeIndex === index ? 'border-blue-300 bg-blue-50/40' : 'border-slate-200 bg-white',
                'shadow-sm',
              ]"
              @click="selectNode(index)"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-slate-900">{{ node.memberName }}</p>
                  <p class="truncate text-xs text-slate-500">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.sourceLabel', { name: getReferenceName(node) }) }}</p>
                </div>

                <div class="flex shrink-0 items-center gap-2">
                  <span class="rounded-full bg-blue-50 px-2 py-0.5 text-[0.625rem] font-semibold text-blue-700">
                    {{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.agentBadge') }}
                  </span>

                  <div
                    class="inline-flex items-center gap-2 text-xs text-slate-600"
                    @click.stop
                  >
                    <span>{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.coordinatorLabel') }}</span>
                    <button
                      type="button"
                      role="switch"
                      :aria-checked="isCoordinator(node)"
                      class="relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
                      :class="isCoordinator(node) ? 'bg-blue-600' : 'bg-slate-300'"
                      @click.stop="toggleCoordinator(node)"
                    >
                      <span class="sr-only">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.toggle_coordinator') }}</span>
                      <span
                        aria-hidden="true"
                        class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                        :class="isCoordinator(node) ? 'translate-x-4' : 'translate-x-0.5'"
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    class="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    @click.stop="removeNode(index)"
                    :aria-label="$t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.remove_member')"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div
            class="mt-3 rounded-md border border-dashed p-6 text-center text-sm"
            :class="isCanvasDragOver ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-slate-300 bg-slate-50 text-slate-500'"
          >{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.dropAgentsHere') }}</div>

          <p v-if="formErrors.nodes" class="mt-2 text-xs text-red-600">{{ formErrors.nodes }}</p>
        </section>

        <AgentTeamMemberDetailsPanel
          :selected-node="selectedNode"
          :reference-name="selectedReferenceName"
          :coordinator-enabled="selectedNodeIsCoordinator"
          :coordinator-error="formErrors.coordinatorMemberName"
          @update-member-name="updateSelectedMemberName"
          @toggle-coordinator="toggleSelectedCoordinator"
        />
      </section>
      <HandoffManager
        ref="handoffManagerRef"
        v-model="handoffs"
        :from-options="handoffEndpoints"
        :to-options="handoffEndpoints"
        mode="edit"
        scope="team"
      />
      <DefinitionLaunchPreferencesSection
        :runtime-kind="launchPreferences.runtimeKind"
        :llm-model-identifier="launchPreferences.llmModelIdentifier"
      :seed-model-identifier="initialData?.defaultLaunchConfig?.llmModelIdentifier"
        :llm-config="launchPreferences.llmConfig"
        id-prefix="team-definition"
        :personal-settings-base="personalBase"
        :personal="isPersonal('DEFAULT_LAUNCH_CONFIG')"
        :resetting-personal="resetting !== null"
        @reset-personal="resetPersonal('DEFAULT_LAUNCH_CONFIG')"
        @update:runtime-kind="launchPreferences.runtimeKind = $event"
        @update:llm-model-identifier="launchPreferences.llmModelIdentifier = $event"
        @update:llm-config="launchPreferences.llmConfig = $event"
      />
    </div>

    <div class="border-t border-slate-200 bg-slate-50 px-6 py-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-3 text-xs font-medium">
          <span :class="nameValid ? 'text-emerald-700' : 'text-slate-500'">{{ nameValid ? '✓' : '○' }} {{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.check.name') }} {{ nameValid ? $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.check.status.set') : $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.check.status.required') }}</span>
          <span :class="membersValid ? 'text-emerald-700' : 'text-slate-500'">{{ membersValid ? '✓' : '○' }} {{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.check.members') }} {{ membersValid ? $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.check.status.added') : $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.check.status.required') }}</span>
          <span :class="coordinatorValid ? 'text-emerald-700' : 'text-slate-500'">{{ coordinatorValid ? '✓' : '○' }} {{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.check.coordinator') }} {{ coordinatorValid ? $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.check.status.assigned') : $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.check.status.required') }}</span>
        </div>

        <div class="flex items-center justify-end gap-2">
          <button
            type="button"
            @click="$emit('cancel')"
            class="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            {{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.cancel') }}
          </button>
          <button
            type="submit"
            :disabled="!canSubmit || isSubmitting || fileUploadStore.isUploading"
            class="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span v-if="isSubmitting" class="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-b-transparent"></span>
            {{ submitButtonText }}
          </button>
        </div>
      </div>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, toRefs, watch } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import DefinitionLaunchPreferencesSection from '~/components/launch-config/DefinitionLaunchPreferencesSection.vue';
import PersonalSettingMark from '~/components/definitions/PersonalSettingMark.vue';
import PersonalSettingsNote from '~/components/definitions/PersonalSettingsNote.vue';
import { usePersonalSettingReset } from '~/composables/usePersonalSettingReset';
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore';
import type { PersonalSetting } from '~/types/personalSettings';
import AgentTeamLibraryPanel from './form/AgentTeamLibraryPanel.vue';
import AgentTeamMemberDetailsPanel from './form/AgentTeamMemberDetailsPanel.vue';
import HandoffManager from '~/components/collaboration/handoffs/HandoffManager.vue';
import {
  buildSubmitNodes,
  createInitialFormData,
  type LibraryItem,
  mapInitialTeamNodes,
  useAgentTeamDefinitionFormState,
} from './form/useAgentTeamDefinitionFormState';
import { useFileUploadStore } from '~/stores/fileUploadStore';
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore';
import {
  normalizeDefaultLaunchConfig,
  toEditableDefaultLaunchConfig,
} from '~/types/launch/defaultLaunchConfig';
import {
  toDefinitionHandoffs,
  toEditableHandoffs,
  type EditableHandoff,
  type HandoffEndpointOption,
} from '~/types/collaboration/handoffs';
import DefinitionAvatar from '~/components/common/DefinitionAvatar.vue';

const props = defineProps<{
  initialData?: any;
  isSubmitting: boolean;
  submitButtonText: string;
}>();

const emit = defineEmits(['submit', 'cancel']);
const { initialData } = toRefs(props);

const fileUploadStore = useFileUploadStore();
const agentDefStore = useAgentDefinitionStore();
const { t } = useLocalization();

const avatarFileInputRef = ref<HTMLInputElement | null>(null);
const avatarUploadError = ref<string | null>(null);

const formErrors = reactive<Record<string, string>>({});
const formData = reactive(createInitialFormData());
const launchPreferences = reactive(toEditableDefaultLaunchConfig(null));

// Personal settings (package Teams): marks and reset; a reset keeps the user's other unsaved edits.
const { resetting, resetError, isApplyingReset, runReset } = usePersonalSettingReset();
const personalBase = computed(() => initialData.value?.personalSettingsBase ?? null);
const isPersonal = (setting: PersonalSetting): boolean => Boolean(initialData.value?.personalSettings?.includes(setting));
/** What the form fills from a loaded Team; a re-delivery with the same values keeps the user's unsaved edits. */
const filledValuesOf = (data: any): string => JSON.stringify(data ? [
  data.name, data.category, data.description, data.instructions, data.coordinatorMemberName, data.userAvatarUrl || '', data.avatarUrl || '',
  data.defaultLaunchConfig ?? null, data.nodes ?? [], data.handoffs ?? [],
] : null);
let filledFrom: string | null = null;
const resetPersonal = (setting: PersonalSetting) => runReset(
  setting,
  () => useAgentTeamDefinitionStore().resetAgentTeamPersonalSetting(initialData.value.id, setting),
  (reset) => {
    filledFrom = filledValuesOf(reset);
    if (setting === 'AVATAR') formData.avatarUrl = reset?.userAvatarUrl || '';
    else Object.assign(launchPreferences, toEditableDefaultLaunchConfig(reset?.defaultLaunchConfig ?? null));
  },
);
const handoffs = ref<EditableHandoff[]>([]);
const handoffManagerRef = ref<{ validateAll: () => boolean } | null>(null);

const avatarInitials = computed(() => {
  const raw = (formData.name || '').trim();
  if (!raw) {
    return 'AT';
  }
  const parts = raw.split(/\s+/).filter(Boolean).slice(0, 2);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('') || 'AT';
});

const currentTeamDefinitionId = computed(() => initialData.value?.id ?? null);
const currentOwnershipScope = computed(() => initialData.value?.ownershipScope ?? 'SHARED');
const currentOwnerApplicationId = computed(() => initialData.value?.ownerApplicationId ?? null);
const isApplicationOwnedTeam = computed(() => (
  currentOwnershipScope.value === 'APPLICATION_OWNED'
  && Boolean(currentOwnerApplicationId.value)
));
const agentDefinitions = computed(() => {
  if (!isApplicationOwnedTeam.value || !currentOwnerApplicationId.value) {
    return agentDefStore.sharedAgentDefinitions || [];
  }
  return agentDefStore.getTeamLocalAgentDefinitionsByOwnerTeamId(
    currentTeamDefinitionId.value ?? '',
  );
});
const nameValid = computed(() => Boolean(formData.name.trim()));
const descriptionValid = computed(() => Boolean(formData.description.trim()));
const instructionsValid = computed(() => Boolean(formData.instructions.trim()));
const membersValid = computed(() => formData.nodes.length > 0);
const coordinatorValid = computed(() => {
  if (!formData.coordinatorMemberName) {
    return false;
  }
  return formData.nodes.some(
    (node) => node.memberName === formData.coordinatorMemberName,
  );
});

const canSubmit = computed(() => (
  nameValid.value
  && descriptionValid.value
  && instructionsValid.value
  && membersValid.value
  && coordinatorValid.value
));
const handoffEndpoints = computed<HandoffEndpointOption[]>(() => formData.nodes.map((node) => ({
  id: node.memberName,
  kind: 'agent',
  label: node.memberName,
  address: `/${node.memberName}`,
  group: t('handoffs.manager.groups.teamAgents'),
})));
const {
  addNodeFromLibrary,
  clearErrors,
  filteredAgentItems,
  getReferenceName,
  handleCanvasDrop,
  isCoordinator,
  isCanvasDragOver,
  librarySearch,
  onLibraryDragStart,
  removeNode,
  selectNode,
  selectedNode,
  selectedNodeIndex,
  toggleCoordinator,
  updateSelectedMemberName,
  validateForm,
} = useAgentTeamDefinitionFormState({
  formData,
  formErrors,
  currentTeamDefinitionId,
  agentDefinitions,
  getAgentDefinitionById: agentDefStore.getAgentDefinitionById,
});

const updateLibrarySearch = (value: string) => {
  librarySearch.value = value;
};

const handleLibraryDragStart = ({ event, item }: { event: DragEvent; item: LibraryItem }) => {
  onLibraryDragStart(event, item);
};

const selectedReferenceName = computed(() => (
  selectedNode.value ? getReferenceName(selectedNode.value) : ''
));

const selectedNodeIsCoordinator = computed(() => (
  selectedNode.value ? isCoordinator(selectedNode.value) : false
));

const toggleSelectedCoordinator = () => {
  if (!selectedNode.value) {
    return;
  }
  toggleCoordinator(selectedNode.value);
};

const triggerAvatarPicker = () => {
  avatarFileInputRef.value?.click();
};

const clearAvatar = () => {
  formData.avatarUrl = '';
  avatarUploadError.value = null;
};

const handleAvatarFileSelected = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) {
    return;
  }

  avatarUploadError.value = null;
  try {
    const uploadedUrl = await fileUploadStore.uploadFile(file);
    formData.avatarUrl = uploadedUrl;
  } catch (error: any) {
    avatarUploadError.value = fileUploadStore.error || error?.message || t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.avatarUploadFailed');
  } finally {
    input.value = '';
  }
};

const handleSubmit = () => {
  if (!validateForm() || handoffManagerRef.value?.validateAll() === false) {
    return;
  }

  const payload = {
    name: formData.name.trim(),
    category: formData.category.trim() || undefined,
    description: formData.description.trim(),
    instructions: formData.instructions.trim(),
    coordinatorMemberName: formData.coordinatorMemberName,
    nodes: buildSubmitNodes(formData.nodes),
    handoffs: toDefinitionHandoffs(handoffs.value),
    // The user's picture only, or null to clear it; never the shown (package) one (autobyteus-669 W-6).
    avatarUrl: formData.avatarUrl || null,
    defaultLaunchConfig: normalizeDefaultLaunchConfig(launchPreferences),
  };

  emit('submit', payload);
};

watch(
  initialData,
  (newData) => {
    // The same definition again (a list reload after any announced change), or this editor's own reset arriving.
    const values = filledValuesOf(newData);
    const keep = values === filledFrom || isApplyingReset();
    filledFrom = values;
    if (keep) return;
    clearErrors();
    Object.assign(formData, createInitialFormData());

    if (newData) {
      formData.name = newData.name || '';
      formData.category = newData.category || '';
      formData.description = newData.description || '';
      formData.instructions = newData.instructions || '';
      formData.coordinatorMemberName = newData.coordinatorMemberName || '';
      // The editable picture is the user's own only (autobyteus-669 W-6): never the package's shown one.
      formData.avatarUrl = newData.userAvatarUrl || '';
      Object.assign(launchPreferences, toEditableDefaultLaunchConfig(newData.defaultLaunchConfig));
      formData.nodes = mapInitialTeamNodes(newData.nodes || []);
      handoffs.value = toEditableHandoffs(newData.handoffs);
      selectedNodeIndex.value = formData.nodes.length > 0 ? 0 : null;
    } else {
      handoffs.value = [];
      Object.assign(launchPreferences, toEditableDefaultLaunchConfig(null));
      selectedNodeIndex.value = null;
    }
  },
  { immediate: true, deep: true },
);

/**
 * The preview: the user's picture as edited; with none, the package's (the Team's shown picture when it had no user
 * picture), captioned "From the package"; else the initials.
 */
const packageAvatarUrl = computed(() => (initialData.value?.id && !initialData.value?.userAvatarUrl ? initialData.value?.avatarUrl || null : null));
const previewAvatarUrl = computed(() => formData.avatarUrl || packageAvatarUrl.value);
const previewFromPackage = computed(() => !formData.avatarUrl && Boolean(packageAvatarUrl.value));

onMounted(() => {
  if (agentDefStore.agentDefinitions.length === 0) {
    agentDefStore.fetchAllAgentDefinitions();
  }
});
</script>
