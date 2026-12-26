<template>
  <div>
    <div class="flex flex-wrap items-center gap-3">
      <label class="block text-base font-medium text-gray-800">{{ $t('agents.components.agents.AgentDefinitionForm.avatar') }}</label>
      <PersonalSettingMark :base="personalBase" :active="Boolean(personal)" :busy="resetting" @reset="$emit('reset')" />
    </div>
    <p class="mt-1 text-sm text-gray-500">{{ $t('agents.components.agents.AgentDefinitionForm.upload_an_image_to_represent_this') }}</p>
    <div class="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div class="h-24 w-24 rounded-2xl border border-gray-200 bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-500 p-0.5">
        <DefinitionAvatar
          class="h-full w-full rounded-2xl bg-slate-900 text-xl font-semibold tracking-wide text-white"
          kind="agent"
          :name="name || 'Agent'"
          :avatar-url="previewAvatarUrl"
          :initials="avatarInitials"
          :alt="$t('agents.components.agents.AgentDefinitionForm.agent_avatar_preview')"
          data-test="agent-avatar-preview"
        />
      </div>

      <div class="space-y-2">
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center rounded-md border border-indigo-300 px-3 py-1.5 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="fileUploadStore.isUploading"
            @click="fileInputRef?.click()"
          >{{ $t('agents.components.agents.AgentDefinitionForm.upload_avatar') }}</button>
          <!-- Only the user's own picture can be removed (autobyteus-669 W-6); the package's is not theirs. -->
          <button
            v-if="modelValue"
            type="button"
            data-test="agent-avatar-remove"
            class="inline-flex items-center rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white hover:bg-gray-100"
            @click="clearAvatar"
          >
            {{ $t('agents.components.agents.AgentDefinitionForm.removeAvatar') }}
          </button>
        </div>
        <p v-if="previewFromPackage" class="text-sm text-gray-500" data-test="agent-avatar-from-package">{{ $t('agents.components.agents.AgentDefinitionForm.avatarFromPackage') }}</p>
        <p v-if="fileUploadStore.isUploading" class="text-sm text-indigo-600">{{ $t('agents.components.agents.AgentDefinitionForm.uploading_avatar') }}</p>
        <p v-else-if="uploadError" class="text-sm text-red-600">{{ uploadError }}</p>
        <p v-else class="text-sm text-gray-500">{{ $t('agents.components.agents.AgentDefinitionForm.supported_jpg_png_gif_webp') }}</p>
      </div>
    </div>
    <input
      ref="fileInputRef"
      type="file"
      class="hidden"
      accept="image/jpeg,image/png,image/gif,image/webp"
      @change="upload"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import DefinitionAvatar from '~/components/common/DefinitionAvatar.vue'
import PersonalSettingMark from '~/components/definitions/PersonalSettingMark.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useFileUploadStore } from '~/stores/fileUploadStore'
import type { PersonalSettingsBase } from '~/types/personalSettings'

/**
 * The agent's picture in the editor: the user's own (`modelValue`), with none the package's, captioned "From the
 * package"; else the initials.
 */
const props = defineProps<{
  modelValue: string
  name: string
  /** The package's picture to show while the user has none. */
  packageAvatarUrl?: string | null
  personalBase?: PersonalSettingsBase | null
  personal?: boolean
  resetting?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [url: string]; reset: [] }>()
const { t } = useLocalization()
const fileUploadStore = useFileUploadStore()
const fileInputRef = ref<HTMLInputElement | null>(null)
const uploadError = ref<string | null>(null)

const previewAvatarUrl = computed(() => props.modelValue || props.packageAvatarUrl || null)
const previewFromPackage = computed(() => !props.modelValue && Boolean(props.packageAvatarUrl))

const avatarInitials = computed(() => {
  const parts = (props.name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2)
  return parts.map((part) => part[0]?.toUpperCase() || '').join('') || 'AI'
})

const clearAvatar = (): void => {
  emit('update:modelValue', '')
  uploadError.value = null
}

async function upload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadError.value = null
  try {
    emit('update:modelValue', await fileUploadStore.uploadFile(file))
  } catch (error: any) {
    uploadError.value = fileUploadStore.error || error?.response?.data?.detail || error?.message
      || t('agents.components.agents.AgentDefinitionForm.avatarUploadFailed')
  } finally {
    input.value = ''
  }
}
</script>
