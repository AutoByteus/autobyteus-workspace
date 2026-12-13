<template>
  <!-- application-full-mode-exit-732, Addition 3 (founder): two choices. "Default folder" (the application's own folder,
       shown, nothing to fill in; an empty value) and "Custom folder" (one path field with Browse; no list of the user's
       folders: a folder is opened by its path either way). A custom path that cannot be found says so, with "Use the
       default folder". Without a default folder (a team slot) only the field is shown. -->
  <div class="space-y-2">
    <div v-if="defaultPath" class="flex rounded-lg bg-slate-100 p-0.5" role="radiogroup" :aria-label="$t(`${k}.folderChoice`)">
      <button
        type="button"
        role="radio"
        data-testid="application-folder-default-tab"
        :aria-checked="mode === 'default'"
        :class="tabClasses(mode === 'default')"
        :disabled="disabled"
        @click="chooseDefault"
      >
        {{ $t(`${k}.defaultFolder`) }}
      </button>
      <button
        type="button"
        role="radio"
        data-testid="application-folder-custom-tab"
        :aria-checked="mode === 'custom'"
        :class="tabClasses(mode === 'custom')"
        :disabled="disabled"
        @click="chooseCustom"
      >
        {{ $t(`${k}.customFolder`) }}
      </button>
    </div>

    <p
      v-if="mode === 'default' && defaultPath"
      data-testid="application-folder-default-path"
      class="flex min-w-0 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
      :title="defaultPath"
    >
      <Icon icon="heroicons:folder" class="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      <!-- Cut from the start, so the application's own name stays visible. -->
      <span class="min-w-0 flex-1 truncate text-left [direction:rtl]"><span dir="ltr">{{ defaultPath }}</span></span>
    </p>

    <div v-else class="space-y-1.5">
      <div class="flex gap-2">
        <div class="min-w-0 flex-1">
          <input
            ref="pathInput"
            v-model="customPath"
            type="text"
            data-testid="application-folder-custom-path"
            class="block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
            :class="pathMissing ? 'border-amber-300' : 'border-slate-300'"
            :disabled="disabled"
            :placeholder="$t(`${k}.customPathPlaceholder`)"
            @input="emitCustomPath"
          >
        </div>
        <button
          v-if="canBrowseForFolder"
          type="button"
          class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
          :disabled="disabled"
          @click="browseForFolder"
        >
          <Icon icon="heroicons:folder-open-20-solid" class="h-4 w-4" aria-hidden="true" />
          {{ $t(`${k}.browse`) }}
        </button>
      </div>
      <WindowsFolderRefusal v-if="refusedFolder" :path="refusedFolder" @again="browseForFolder" />
      <p v-if="pathMissing" data-testid="application-folder-missing" class="flex flex-wrap items-center gap-x-2 text-sm text-amber-700">
        {{ $t(`${k}.folderMissing`) }}
        <button
          v-if="defaultPath"
          type="button"
          class="font-medium text-blue-600 hover:text-blue-700 focus:outline-none focus-visible:underline"
          @click="chooseDefault"
        >
          {{ $t(`${k}.useDefaultFolder`) }}
        </button>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import WindowsFolderRefusal from '~/components/folderPicker/WindowsFolderRefusal.vue'
import { Icon } from '@iconify/vue'
import { computed, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { pickFolderPath } from '~/composables/useNativeFolderDialog'
import { useLocalization } from '~/composables/useLocalization'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useWorkspaceStore } from '~/stores/workspace'
import { canUseLocalFolderPicker } from '~/utils/mobileFeatureGates'

const props = withDefaults(defineProps<{
  modelValue: string
  disabled?: boolean
  /** The application's own folder, used when nothing else is chosen (empty value). */
  defaultPath?: string | null
}>(), {
  disabled: false,
  defaultPath: null,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const k = 'applications.components.applications.ApplicationWorkspaceRootSelector'
const { t: $t } = useLocalization()
const workspaceStore = useWorkspaceStore()
const windowNodeContextStore = useWindowNodeContextStore()
const { isEmbeddedWindow } = storeToRefs(windowNodeContextStore)
const canBrowseForFolder = computed(() => canUseLocalFolderPicker({
  isEmbeddedWindow: isEmbeddedWindow.value,
  hasElectronFolderDialog: typeof window !== 'undefined' && Boolean(window.electronAPI?.showFolderDialog),
}))

const mode = ref<'default' | 'custom'>('custom')
const customPath = ref(props.modelValue)
const pathInput = ref<HTMLInputElement | null>(null)
const customChosen = ref(false)

// The user's workspace folders: a path among them is known to exist (the missing-folder check below).
void workspaceStore.fetchAllWorkspaces().catch(() => undefined)
const workspacePaths = computed(() => workspaceStore.allWorkspaces.map((workspace) => workspace.absolutePath).filter(Boolean) as string[])

/**
 * A custom folder that cannot be found. The node checks the path in the product; this reference has no file system, so a
 * path that is neither one of the user's workspace folders nor absolute (`/…`, `~/…`) stands in for a missing one.
 */
const pathMissing = computed(() => {
  if (mode.value !== 'custom') return false
  const value = customPath.value.trim()
  if (!value || workspacePaths.value.includes(value)) return false
  return !(value.startsWith('/') || value.startsWith('~/'))
})

const tabClasses = (active: boolean): string => [
  'flex-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium transition-colors',
  active ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900',
].join(' ')

watch(
  () => [props.modelValue, props.defaultPath] as const,
  ([value]) => {
    customPath.value = value
    // Clearing the field while on "Custom folder" keeps that choice; an empty value otherwise is the default folder.
    if (value.trim()) mode.value = 'custom'
    else if (!customChosen.value) mode.value = props.defaultPath ? 'default' : 'custom'
  },
  { immediate: true },
)

const chooseDefault = (): void => {
  customChosen.value = false
  mode.value = 'default'
  emit('update:modelValue', '')
}
const chooseCustom = (): void => {
  customChosen.value = true
  mode.value = 'custom'
  void nextTick(() => pathInput.value?.focus())
}
const emitCustomPath = (): void => { emit('update:modelValue', customPath.value) }
const refusedFolder = ref('')
const browseForFolder = async (): Promise<void> => {
  if (!canBrowseForFolder.value) return
  const selectedPath = await pickFolderPath()
  refusedFolder.value = selectedPath && 'refused' in selectedPath ? selectedPath.windowsPath : ''
  if (!selectedPath || !('path' in selectedPath)) return
  customPath.value = selectedPath.path
  emit('update:modelValue', selectedPath.path)
}
</script>
