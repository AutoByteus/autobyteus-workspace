<template>
  <form @submit.prevent="handleSubmit" :class="formClass">
    <div v-if="personalBase">
      <PersonalSettingsNote :base="personalBase" kind="agent" />
      <p v-if="resetError" class="mt-1 text-sm text-red-600">{{ resetError }}</p>
    </div>
    <fieldset class="space-y-6">
      <div>
        <label for="name" class="block text-base font-medium text-gray-800">{{ $t('agents.components.agents.AgentDefinitionForm.name') }}</label>
        <input
          type="text"
          id="name"
          v-model="formData.name"
          required
          class="mt-2 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-base"
          :placeholder="$t('agents.components.agents.AgentDefinitionForm.e_g_software_developer_agent')"
        />
      </div>

      <div>
        <label for="role" class="block text-base font-medium text-gray-800">{{ $t('agents.components.agents.AgentDefinitionForm.role') }}</label>
        <input
          type="text"
          id="role"
          v-model="formData.role"
          class="mt-2 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-base"
          :placeholder="$t('agents.components.agents.AgentDefinitionForm.e_g_senior_software_developer')"
        />
      </div>

      <div>
        <label for="category" class="block text-base font-medium text-gray-800">{{ $t('agents.components.agents.AgentDefinitionForm.category') }}</label>
        <input
          type="text"
          id="category"
          v-model="formData.category"
          class="mt-2 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-base"
          :placeholder="$t('agents.components.agents.AgentDefinitionForm.e_g_software_engineering')"
        />
      </div>

      <div>
        <label for="description" class="block text-base font-medium text-gray-800">{{ $t('agents.components.agents.AgentDefinitionForm.description') }}</label>
        <textarea
          id="description"
          v-model="formData.description"
          required
          rows="4"
          class="mt-2 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-base"
          :placeholder="$t('agents.components.agents.AgentDefinitionForm.descriptionPlaceholder')"
        ></textarea>
      </div>

      <div>
        <label for="instructions" class="block text-base font-medium text-gray-800">{{ $t('agents.components.agents.AgentDefinitionForm.instructions') }}</label>
        <textarea
          id="instructions"
          v-model="formData.instructions"
          required
          rows="10"
          class="mt-2 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm font-mono text-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          :placeholder="$t('agents.components.agents.AgentDefinitionForm.instructionsPlaceholder')"
        ></textarea>
      </div>

      <AgentAvatarField
        v-model="formData.avatar_url"
        :name="formData.name"
        :package-avatar-url="packageAvatarUrl"
        :personal-base="personalBase"
        :personal="isPersonal('AVATAR')"
        :resetting="resetting !== null"
        @reset="resetPersonal('AVATAR')"
      />
    </fieldset>

    <AgentExtensionsField
      v-model="formData.extension_ids"
      :personal-base="personalBase"
      :personal="isPersonal('EXTENSIONS')"
      :resetting="resetting !== null"
      @reset="resetPersonal('EXTENSIONS')"
    />

    <fieldset class="border-t border-gray-200 pt-8">
      <legend class="text-xl font-semibold text-gray-900">{{ $t('agents.components.agents.AgentDefinitionForm.skills_configuration') }}</legend>
      <div class="mt-4 grid grid-cols-1 gap-x-8 gap-y-8">
        <div>
          <label class="flex items-start gap-3">
            <input
              id="skill_scope_all_installed"
              v-model="useAllInstalledSkills"
              type="checkbox"
              class="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              <span class="block text-base font-medium text-gray-800">{{ $t('agents.components.agents.AgentDefinitionForm.useAllInstalledSkills') }}</span>
              <span class="block text-sm text-gray-500">{{ $t('agents.components.agents.AgentDefinitionForm.useAllInstalledSkillsHelp') }}</span>
            </span>
          </label>
        </div>
        <div :class="{ 'pointer-events-none opacity-50': useAllInstalledSkills }" :aria-disabled="useAllInstalledSkills ? 'true' : undefined">
          <div class="flex flex-wrap items-center gap-3">
            <label for="skill_names" class="block text-base font-medium text-gray-800">{{ $t('agents.components.agents.AgentDefinitionForm.skillsLabel') }}</label>
            <PersonalSettingMark class="pointer-events-auto" :base="personalBase" :active="isPersonal('SKILLS')" :busy="resetting !== null" @reset="resetPersonal('SKILLS')" />
          </div>
          <p class="text-sm text-gray-500 mb-2">{{ $t('agents.components.agents.AgentDefinitionForm.select_skills_to_equip_the_agent') }}</p>
          <GroupableTagInput
            :model-value="formData['skill_names']"
            @update:model-value="formData['skill_names'] = $event"
            :source="getComponentSource('skill_names')"
            :placeholder="$t('agents.components.agents.AgentDefinitionForm.add_skills')"
            @add-all="handleAddAllSkills"
          />
        </div>
      </div>
    </fieldset>

    <fieldset class="border-t border-gray-200 pt-8">
      <legend class="text-xl font-semibold text-gray-900">{{ $t('agents.components.agents.AgentDefinitionForm.tool_configuration') }}</legend>
      <div class="mt-4 grid grid-cols-1 gap-x-8 gap-y-8">
        <div>
          <div class="flex flex-wrap items-center gap-3">
            <label for="tool_names" class="block text-base font-medium text-gray-800">{{ $t('agents.components.agents.AgentDefinitionForm.toolsLabel') }}</label>
            <PersonalSettingMark :base="personalBase" :active="isPersonal('TOOLS')" :busy="resetting !== null" @reset="resetPersonal('TOOLS')" />
          </div>
          <p class="text-sm text-gray-500 mb-2">{{ $t('agents.components.agents.AgentDefinitionForm.select_available_tools_for_the_agent') }}</p>
          <GroupableTagInput
            :model-value="formData['tool_names']"
            @update:model-value="formData['tool_names'] = $event"
            :source="getComponentSource('tool_names')"
            :placeholder="$t('agents.components.agents.AgentDefinitionForm.add_tools')"
            :loading="toolStore.loading"
            @add-all="handleAddAllTools"
          />
        </div>
      </div>
    </fieldset>

    <DefinitionLaunchPreferencesSection
      :runtime-kind="launchPreferences.runtimeKind"
      :llm-model-identifier="launchPreferences.llmModelIdentifier"
      :seed-model-identifier="initialData?.defaultLaunchConfig?.llmModelIdentifier"
      :llm-config="launchPreferences.llmConfig"
      id-prefix="agent-definition"
      :personal-settings-base="personalBase"
      :personal="isPersonal('DEFAULT_LAUNCH_CONFIG')"
      :resetting-personal="resetting !== null"
      @reset-personal="resetPersonal('DEFAULT_LAUNCH_CONFIG')"
      @update:runtime-kind="launchPreferences.runtimeKind = $event"
      @update:llm-model-identifier="launchPreferences.llmModelIdentifier = $event"
      @update:llm-config="launchPreferences.llmConfig = $event"
    />

    <details>
      <summary class="text-xl font-semibold text-gray-900 cursor-pointer">{{ $t('agents.components.agents.AgentDefinitionForm.optional_processors_advanced') }}</summary>
      <p class="text-sm text-gray-500 mt-2 mb-4">{{ $t('agents.components.agents.AgentDefinitionForm.only_optional_processors_are_shown_here') }}</p>
      <fieldset class="mt-4 space-y-8">
        <div v-if="visibleProcessorFields.length === 0" class="text-sm text-gray-500">{{ $t('agents.components.agents.AgentDefinitionForm.no_optional_processors_available') }}</div>
        <div v-for="field in visibleProcessorFields" :key="field.name">
          <div class="flex justify-between items-baseline mb-1">
            <label :for="field.name" class="block text-base font-medium text-gray-800">{{ field.label }}</label>
            <button
              v-if="hasSelection(field.name)"
              type="button"
              @click="clearSelection(field.name)"
              class="text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 rounded-md px-2 py-1 -my-1"
            >
              {{ $t('agents.components.agents.AgentDefinitionForm.clearSelection') }}
            </button>
          </div>
          <p class="text-sm text-gray-500 mb-2">{{ field.helpText }}</p>
          <GroupableTagInput
            :model-value="formData[field.name]"
            @update:model-value="formData[field.name] = $event"
            :source="getComponentSource(field.name)"
            :placeholder="field.placeholder"
          />
        </div>
      </fieldset>
    </details>

    <div class="flex justify-end pt-4 space-x-4">
      <button
        type="button"
        @click="$emit('cancel')"
        class="inline-flex justify-center py-3 px-6 border border-gray-300 shadow-sm text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
      >
        {{ $t('agents.components.agents.AgentDefinitionForm.cancel') }}
      </button>
      <button
        type="submit"
        :disabled="isSubmitting || fileUploadStore.isUploading"
        class="inline-flex justify-center py-3 px-6 border border-transparent shadow-sm text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
      >
        <Icon v-if="isSubmitting" icon="heroicons:arrow-path-20-solid" class="animate-spin h-5 w-5 mr-3" />
        {{ submitButtonText }}
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { reactive, watch, toRefs, computed, onMounted, ref } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { useAgentDefinitionOptionsStore } from '~/stores/agentDefinitionOptionsStore';
import { useToolManagementStore } from '~/stores/toolManagementStore';
import { useSkillStore } from '~/stores/skillStore';
import { useFileUploadStore } from '~/stores/fileUploadStore';
import DefinitionLaunchPreferencesSection from '~/components/launch-config/DefinitionLaunchPreferencesSection.vue';
import PersonalSettingMark from '~/components/definitions/PersonalSettingMark.vue';
import AgentAvatarField from '~/components/agents/AgentAvatarField.vue';
import AgentExtensionsField from '~/components/agents/AgentExtensionsField.vue';
import PersonalSettingsNote from '~/components/definitions/PersonalSettingsNote.vue';
import { usePersonalSettingReset } from '~/composables/usePersonalSettingReset';
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore';
import type { PersonalSetting } from '~/types/personalSettings';
import GroupableTagInput from '~/components/agents/GroupableTagInput.vue';
import type { GroupedSource, FlatSource } from '~/components/agents/GroupableTagInput.vue';
import {
  normalizeDefaultLaunchConfig,
  toEditableDefaultLaunchConfig,
} from '~/types/launch/defaultLaunchConfig';

const props = defineProps<{
  initialData?: any;
  isSubmitting: boolean;
  submitButtonText: string;
  isCreateMode: boolean;
  variant?: 'page' | 'embedded';
}>();

const emit = defineEmits(['submit', 'cancel']);
const { initialData, isCreateMode } = toRefs(props);

const formClass = computed(() => (props.variant === 'embedded'
  ? 'space-y-6 rounded-lg border border-slate-200 bg-slate-50 p-4'
  : 'space-y-8 rounded-lg border border-gray-200 bg-white p-8 shadow-md'));

// Stores
const optionsStore = useAgentDefinitionOptionsStore();
const toolStore = useToolManagementStore();
const skillStore = useSkillStore();
const fileUploadStore = useFileUploadStore();
const { t } = useLocalization();

// Fetch required data on mount
onMounted(async () => {
  optionsStore.fetchAllAvailableOptions();
  skillStore.fetchAllSkills();
  if (toolStore.getLocalToolsByCategory.length === 0) {
    toolStore.fetchLocalToolsGroupedByCategory();
  }
  if (toolStore.getMcpServers.length === 0) {
    await toolStore.fetchMcpServers();
  }
  toolStore.getMcpServers.forEach(server => {
    if (toolStore.getToolsForServer(server.serverId).length === 0) {
      toolStore.fetchToolsForServer(server.serverId);
    }
  });
});

const componentFields = computed(() => [
  { name: 'skill_names', camelCase: 'skillNames', label: t('agents.components.agents.AgentDefinitionForm.skillsLabel'), placeholder: t('agents.components.agents.AgentDefinitionForm.add_skills'), helpText: t('agents.components.agents.AgentDefinitionForm.select_skills_to_equip_the_agent') },
  { name: 'tool_names', camelCase: 'toolNames', label: t('agents.components.agents.AgentDefinitionForm.toolsLabel'), placeholder: t('agents.components.agents.AgentDefinitionForm.add_tools'), helpText: t('agents.components.agents.AgentDefinitionForm.select_available_tools_for_the_agent') },
  { name: 'input_processor_names', camelCase: 'inputProcessorNames', label: t('agents.components.agents.AgentDefinitionForm.field.inputProcessors.label'), placeholder: t('agents.components.agents.AgentDefinitionForm.field.inputProcessors.placeholder'), helpText: t('agents.components.agents.AgentDefinitionForm.field.inputProcessors.help') },
  { name: 'llm_response_processor_names', camelCase: 'llmResponseProcessorNames', label: t('agents.components.agents.AgentDefinitionForm.field.llmResponseProcessors.label'), placeholder: t('agents.components.agents.AgentDefinitionForm.field.llmResponseProcessors.placeholder'), helpText: t('agents.components.agents.AgentDefinitionForm.field.llmResponseProcessors.help') },
  { name: 'tool_execution_result_processor_names', camelCase: 'toolExecutionResultProcessorNames', label: t('agents.components.agents.AgentDefinitionForm.field.toolResultProcessors.label'), placeholder: t('agents.components.agents.AgentDefinitionForm.field.toolResultProcessors.placeholder'), helpText: t('agents.components.agents.AgentDefinitionForm.field.toolResultProcessors.help') },
  { name: 'tool_invocation_preprocessor_names', camelCase: 'toolInvocationPreprocessorNames', label: t('agents.components.agents.AgentDefinitionForm.field.toolInvocationPreprocessors.label'), placeholder: t('agents.components.agents.AgentDefinitionForm.field.toolInvocationPreprocessors.placeholder'), helpText: t('agents.components.agents.AgentDefinitionForm.field.toolInvocationPreprocessors.help') },
  { name: 'lifecycle_processor_names', camelCase: 'lifecycleProcessorNames', label: t('agents.components.agents.AgentDefinitionForm.field.lifecycleProcessors.label'), placeholder: t('agents.components.agents.AgentDefinitionForm.field.lifecycleProcessors.placeholder'), helpText: t('agents.components.agents.AgentDefinitionForm.field.lifecycleProcessors.help') },
]);

const toolSource = computed((): GroupedSource => {
  const localToolGroups = toolStore.getLocalToolsByCategory.map(group => ({
    name: group.categoryName,
    tags: group.tools.map(t => t.name),
    allowAll: true,
  }));
  const mcpServerGroups = toolStore.getMcpServers.map(server => ({
    name: `MCP: ${server.serverId}`,
    tags: toolStore.getToolsForServer(server.serverId).map(t => t.name),
    allowAll: true,
  }));
  return { type: 'grouped', groups: [...localToolGroups, ...mcpServerGroups] };
});

const skillSource = computed((): FlatSource => {
  return {
    type: 'flat',
    tags: skillStore.skills.map(s => s.name)
  };
});

const processorFieldMap: { [key: string]: keyof typeof optionsStore } = {
  'input_processor_names': 'inputProcessors',
  'llm_response_processor_names': 'llmResponseProcessors',
  'tool_execution_result_processor_names': 'toolExecutionResultProcessors',
  'tool_invocation_preprocessor_names': 'toolInvocationPreprocessors',
  'lifecycle_processor_names': 'lifecycleProcessors',
};

const getComponentSource = (fieldName: string): GroupedSource | FlatSource => {
  if (fieldName === 'tool_names') {
    return toolSource.value;
  }
  if (fieldName === 'skill_names') {
    return skillSource.value;
  }
  const key = processorFieldMap[fieldName];
  const tags = optionsStore[key] as string[] | undefined;
  return {
    type: 'flat',
    tags: tags || []
  };
};

const visibleProcessorFields = computed(() => {
  return componentFields.value
    .filter(field => field.name in processorFieldMap)
    .filter(field => {
      const key = processorFieldMap[field.name];
      const options = optionsStore[key] as string[] | undefined;
      const selected = (formData as any)[field.name] as string[] | undefined;
      return (options && options.length > 0) || (selected && selected.length > 0);
    });
});

function hasSelection(fieldName: string) {
  const selected = (formData as any)[fieldName] as string[] | undefined;
  return Array.isArray(selected) && selected.length > 0;
}

const getInitialValue = (): { [key: string]: any } => ({
  name: '',
  role: '',
  category: '',
  description: '',
  instructions: '',
  avatar_url: '',
  extension_ids: [] as string[],
  ...Object.fromEntries(componentFields.value.map(f => [f.name, [] as string[]]))
});

const { resetting, resetError, isApplyingReset, runReset } = usePersonalSettingReset();
const formData = reactive(getInitialValue());
const launchPreferences = reactive(toEditableDefaultLaunchConfig(null));
const useAllInstalledSkills = ref(false);

/** What the form fills from a loaded definition; a re-delivery with the same values keeps the user's unsaved edits. */
const filledValuesOf = (data: any): string => JSON.stringify(data ? [
  data.name, data.role, data.category, data.description, data.instructions, data.userAvatarUrl || '', data.avatarUrl || '',
  data.defaultLaunchConfig ?? null, data.skillScope, data.extensionIds ?? [], ...componentFields.value.map(f => data[f.camelCase] || data[f.name] || []),
] : null);
let filledFrom: string | null = null;

watch(initialData, (newData) => {
  // The same definition again (a list reload after any announced change), or this editor's own reset arriving.
  const values = filledValuesOf(newData);
  const keep = values === filledFrom || isApplyingReset();
  filledFrom = values;
  if (keep) return;
  if (newData && !isCreateMode.value) {
    formData.name = newData.name || '';
    formData.role = newData.role || '';
    formData.category = newData.category || '';
    formData.description = newData.description || '';
    formData.instructions = newData.instructions || '';
    // The editable picture is the user's own only (autobyteus-669 W-6): never the package's shown one.
    formData.avatar_url = newData.userAvatarUrl || '';
    formData.extension_ids = [...(newData.extensionIds ?? [])];
    Object.assign(launchPreferences, toEditableDefaultLaunchConfig(newData.defaultLaunchConfig));
    useAllInstalledSkills.value = newData.skillScope === 'ALL_INSTALLED';
    componentFields.value.forEach(field => {
      const key = field.name as keyof typeof formData;
      formData[key] = newData[field.camelCase] || newData[key] || [];
    });
  } else {
    Object.assign(formData, getInitialValue());
    Object.assign(launchPreferences, toEditableDefaultLaunchConfig(null));
    useAllInstalledSkills.value = false;
  }
}, { immediate: true, deep: true });

// Personal settings (package and built-in agents): marks and reset.
const personalBase = computed(() => (isCreateMode.value ? null : initialData.value?.personalSettingsBase ?? null));
const isPersonal = (setting: PersonalSetting): boolean => Boolean(initialData.value?.personalSettings?.includes(setting));
const resetPersonal = (setting: PersonalSetting) => runReset(
  setting,
  () => useAgentDefinitionStore().resetAgentPersonalSetting(initialData.value.id, setting),
  (reset) => {
    filledFrom = filledValuesOf(reset);
    if (setting === 'TOOLS') formData.tool_names = [...reset.toolNames];
    else if (setting === 'SKILLS') formData.skill_names = [...reset.skillNames];
    else if (setting === 'EXTENSIONS') formData.extension_ids = [...reset.extensionIds];
    else if (setting === 'AVATAR') formData.avatar_url = reset.userAvatarUrl || '';
    else Object.assign(launchPreferences, toEditableDefaultLaunchConfig(reset.defaultLaunchConfig));
  },
);

/** The package's picture, shown while the user has none (the definition's shown picture when it had no user one). */
const packageAvatarUrl = computed(() => (!isCreateMode.value && !initialData.value?.userAvatarUrl ? initialData.value?.avatarUrl || null : null));

function handleAddAllTools(groupName: string) {
  let toolsToAdd: string[] = [];
  const mcpPrefix = 'MCP: ';
  if (groupName.startsWith(mcpPrefix)) {
    const serverId = groupName.substring(mcpPrefix.length);
    toolsToAdd = toolStore.getToolsForServer(serverId).map(t => t.name);
  } else {
    const categoryGroup = toolStore.getLocalToolsByCategory.find(g => g.categoryName === groupName);
    if (categoryGroup) {
      toolsToAdd = categoryGroup.tools.map(t => t.name);
    }
  }
  const currentTools = formData.tool_names;
  const newToolSet = new Set([...currentTools, ...toolsToAdd]);
  formData.tool_names = Array.from(newToolSet);
}

function handleAddAllSkills() {
  const allSkills = skillStore.skills.map(s => s.name);
  const currentSkills = formData.skill_names || [];
  const newSkillSet = new Set([...currentSkills, ...allSkills]);
  formData.skill_names = Array.from(newSkillSet);
}

// NEW: Reset to defaults function
function clearSelection(fieldName: string) {
  (formData as any)[fieldName] = [];
}

const handleSubmit = () => {
  const submissionData = {
    name: formData.name,
    role: formData.role || undefined,
    category: formData.category || undefined,
    description: formData.description,
    instructions: formData.instructions,
    // The user's picture only, or null to clear it; never the shown (package) one (autobyteus-669 W-6).
    avatarUrl: formData.avatar_url || null,
    skillNames: formData.skill_names,
    skillScope: useAllInstalledSkills.value ? 'ALL_INSTALLED' : 'CONFIGURED',
    toolNames: formData.tool_names,
    extensionIds: formData.extension_ids,
    inputProcessorNames: formData.input_processor_names,
    llmResponseProcessorNames: formData.llm_response_processor_names,
    toolExecutionResultProcessorNames: formData.tool_execution_result_processor_names,
    toolInvocationPreprocessorNames: formData.tool_invocation_preprocessor_names,
    lifecycleProcessorNames: formData.lifecycle_processor_names,
    defaultLaunchConfig: normalizeDefaultLaunchConfig(launchPreferences),
  };
  emit('submit', submissionData);
};
</script>
