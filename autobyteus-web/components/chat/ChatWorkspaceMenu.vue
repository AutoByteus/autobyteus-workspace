<template>
  <div ref="rootRef" class="relative">
    <button
      ref="triggerRef"
      type="button"
      data-test="chat-workspace-trigger"
      class="inline-flex max-w-[15rem] items-center gap-1.5 rounded-md px-2 py-1 text-[0.8125rem] leading-5 text-gray-600 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
      :class="popover.open.value ? 'bg-gray-100' : ''"
      :aria-expanded="popover.open.value ? 'true' : 'false'"
      aria-haspopup="listbox"
      :aria-label="selectedProject ? t('projectsTree.chipAria', { name: triggerLabel }) : $t('chat.workspace.triggerAria', { name: selectedName })"
      :title="selectedProject ? t('projectsTree.chipTitle', { name: selectedProject.name }) : selectedPath"
      @click="toggle"
    >
      <Icon :icon="selectedProject ? 'heroicons:briefcase' : 'heroicons:folder'" class="h-4 w-4 flex-shrink-0 text-gray-500" aria-hidden="true" />
      <span class="truncate">{{ triggerLabel }}</span>
      <Icon icon="heroicons:chevron-down" class="h-3.5 w-3.5 flex-shrink-0 text-gray-400" aria-hidden="true" />
    </button>

    <div v-if="popover.open.value && popover.narrow.value" class="fixed inset-0 z-40 bg-black/20" aria-hidden="true"></div>
    <div
      v-if="popover.open.value"
      ref="menuRef"
      data-test="chat-workspace-menu"
      class="z-50 flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white text-left shadow-lg"
      :class="popover.narrow.value
        ? 'fixed inset-x-2 bottom-2 max-h-[80vh]'
        : ['absolute left-0 w-96 max-w-[calc(100vw-1.5rem)]', popover.placement.value === 'above' ? 'bottom-full mb-1.5' : 'top-full mt-1.5']"
      :style="popover.narrow.value ? undefined : { maxHeight: `${popover.maxHeight.value}px`, ...inBoundary.style.value }"
    >
      <!-- projects-left-navigation (REQ-004): the left panel's flat Workspaces | Projects tabs, only when the node has a Project. -->
      <div v-if="projects.length" role="tablist" :aria-label="t('projectsTree.switchLabel')" class="flex flex-shrink-0 items-center gap-1 px-2 pb-0.5 pt-2" data-test="chat-target-switch">
        <button
          v-for="option in VIEWS"
          :key="option"
          type="button"
          role="tab"
          :data-test="`chat-target-tab-${option}`"
          :aria-selected="view === option ? 'true' : 'false'"
          class="cursor-pointer rounded-md px-2 py-1 text-sm leading-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          :class="view === option ? 'font-semibold text-gray-900' : 'font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900'"
          @click="showView(option)"
        >{{ t(option === 'workspaces' ? 'shell.navigation.workspaces' : 'shell.navigation.projects') }}</button>
      </div>
      <ChatProjectOptions v-if="view === 'projects'" ref="projectOptionsRef" :projects="projects" :project-id="projectId" @choose="chooseProject" />
      <div v-if="view === 'workspaces'" class="flex flex-shrink-0 items-center gap-2 border-b border-gray-100 px-3 py-2">
        <Icon icon="heroicons:magnifying-glass" class="h-3.5 w-3.5 flex-shrink-0 text-gray-400" aria-hidden="true" />
        <input
          ref="searchRef"
          v-model="query"
          data-test="chat-workspace-search"
          type="text"
          class="w-full border-0 bg-transparent p-0 text-[0.8125rem] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0"
          :placeholder="$t('chat.workspace.search')"
          :aria-label="$t('chat.workspace.search')"
          @keydown.down.prevent="focusOption(0)"
          @keydown.enter="chooseFirstMatch"
        >
      </div>
      <div v-if="view === 'workspaces'" ref="listRef" role="listbox" :aria-label="$t('chat.workspace.menuAria')" class="min-h-0 flex-1 overflow-y-auto pb-1 pt-1.5" @keydown="onKeydown">
        <button
          v-if="tempVisible && tempWorkspace"
          type="button"
          role="option"
          data-option
          :aria-selected="isSelected(tempWorkspace.workspaceId) ? 'true' : 'false'"
          data-test="chat-workspace-option-temp"
          class="flex w-full items-start gap-2.5 px-3 py-1.5 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
          @click="chooseExisting(tempWorkspace.workspaceId)"
        >
          <Icon icon="heroicons:folder" class="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" aria-hidden="true" />
          <span class="min-w-0 flex-1">
            <span class="flex items-center gap-1.5 text-sm font-medium" :class="isSelected(tempWorkspace.workspaceId) ? 'text-blue-700' : 'text-gray-900'">
              <span class="truncate">{{ $t('chat.workspace.temp') }}</span>
              <span v-if="!projectFolder" class="rounded bg-gray-100 px-1.5 py-px text-[0.625rem] font-medium uppercase tracking-wide text-gray-500">{{ $t('chat.workspace.defaultBadge') }}</span>
            </span>
            <span class="block truncate text-xs text-gray-500">{{ $t('chat.workspace.tempDescription') }}</span>
          </span>
          <Icon v-if="isSelected(tempWorkspace.workspaceId)" icon="heroicons:check" class="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" aria-hidden="true" />
        </button>

        <template v-if="filteredUserWorkspaces.length">
          <h4 class="px-3 pb-1 pt-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-gray-400">{{ $t('chat.workspace.yourWorkspaces') }}</h4>
          <!-- workspace-tree-vs-chooser (REQ-002): every folder is offered; "Remove" (hover or focus; always below md)
               takes a folder out of every list, after a confirmation. Temp workspace has none. -->
          <div
            v-for="item in filteredUserWorkspaces"
            :key="item.workspaceId"
            role="none"
            class="group/folder-row flex items-start hover:bg-gray-100 focus-within:bg-gray-100"
          >
            <button
              type="button"
              role="option"
              data-option
              :aria-selected="isSelected(item.workspaceId) ? 'true' : 'false'"
              :data-test="`chat-workspace-option-${item.workspaceId}`"
              class="flex min-w-0 flex-1 items-start gap-2.5 py-1.5 pl-3 pr-2 text-left focus:outline-none"
              @click="chooseExisting(item.workspaceId)"
            >
              <Icon icon="heroicons:folder" class="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-500" aria-hidden="true" />
              <span class="min-w-0 flex-1">
                <span class="flex items-center gap-1.5 text-sm font-medium" :class="isSelected(item.workspaceId) ? 'text-blue-700' : 'text-gray-900'">
                  <span class="truncate">{{ item.name }}</span>
                  <!-- The folder a run under the chosen Project starts in (REQ-005). -->
                  <span v-if="isProjectFolder(item.absolutePath)" class="rounded bg-gray-100 px-1.5 py-px text-[0.625rem] font-medium uppercase tracking-wide text-gray-500" data-test="chat-workspace-project-badge">{{ t('projectsTree.folderProject') }}</span>
                </span>
                <span class="block truncate text-xs text-gray-500">{{ item.absolutePath }}</span>
              </span>
              <Icon v-if="isSelected(item.workspaceId)" icon="heroicons:check" class="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="mr-2 inline-flex h-7 w-7 flex-shrink-0 items-center justify-center self-center rounded text-gray-400 transition-[opacity,color,background-color] duration-150 hover:bg-red-50 hover:text-red-600 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 md:opacity-0 md:group-hover/folder-row:opacity-100 md:group-focus-within/folder-row:opacity-100"
              :data-test="`chat-workspace-remove-${item.workspaceId}`"
              :title="t('workspaceFolders.chooserRemove', { name: item.name })"
              :aria-label="t('workspaceFolders.chooserRemove', { name: item.name })"
              @click.stop="askToRemove(item)"
            >
              <Icon icon="heroicons:x-mark-20-solid" class="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </template>

        <button
          v-if="pendingVisible && pendingFolder"
          type="button"
          role="option"
          data-option
          aria-selected="true"
          class="flex w-full items-start gap-2.5 px-3 py-1.5 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
          @click="popover.close(true)"
        >
          <Icon icon="heroicons:folder-plus" class="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-500" aria-hidden="true" />
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-medium text-blue-700">{{ folderName(pendingFolder) }}</span>
            <span class="block truncate text-xs text-gray-500">{{ pendingFolder }}</span>
          </span>
          <Icon icon="heroicons:check" class="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" aria-hidden="true" />
        </button>

        <ChatSharedFolderOptions :shares="sharedFolders" @choose="chooseSharedFolder" />

        <p v-if="noMatches" class="px-3 py-3 text-center text-[0.8125rem] text-gray-500" data-test="chat-workspace-search-empty">
          {{ $t('chat.workspace.noMatch', { query: query.trim() }) }}
        </p>
      </div>

      <form v-if="adding && view === 'workspaces'" class="space-y-2 border-t border-gray-100 px-3 py-2.5" data-test="chat-workspace-folder-form" @submit.prevent="confirmFolder">
        <label for="chat-workspace-path" class="text-xs font-medium text-gray-600">{{ $t('chat.workspace.folderPath') }}</label>
        <div class="flex items-center gap-2">
          <input
            id="chat-workspace-path"
            ref="pathRef"
            v-model="path"
            type="text"
            class="min-w-0 flex-1 rounded-md border px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            :class="error ? 'border-red-300' : 'border-gray-200'"
            :aria-invalid="error ? 'true' : undefined"
            :aria-describedby="error ? 'chat-workspace-path-error' : pickerError ? 'chat-workspace-picker-error' : 'chat-workspace-path-hint'"
            :placeholder="$t('chat.workspace.folderPlaceholder')"
            @input="error = ''; pickerError = false; refusedFolder = ''"
          >
          <button
            v-if="pickerEligible"
            ref="browseRef"
            type="button"
            data-test="chat-workspace-browse"
            class="flex-shrink-0 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:cursor-wait disabled:opacity-60"
            :disabled="picking"
            :aria-busy="picking ? 'true' : undefined"
            @click="browseFolder"
          >{{ picking ? t('chat.workspace.openingPicker') : t('chat.workspace.browse') }}</button>
        </div>
        <WindowsFolderRefusal v-if="refusedFolder" :path="refusedFolder" @again="browseFolder" />
        <p v-else-if="pickerError" id="chat-workspace-picker-error" class="text-xs leading-4 text-red-600" role="alert" data-test="chat-workspace-picker-error">{{ t('chat.workspace.pickerError') }}</p>
        <p v-else id="chat-workspace-path-hint" class="text-xs leading-4 text-gray-500">{{ pickerEligible ? t('chat.workspace.localPathHint') : t('chat.workspace.serverPathHint') }}</p>
        <p v-if="error" id="chat-workspace-path-error" class="text-xs text-red-600" data-test="chat-workspace-path-error">{{ error }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="rounded-md border border-gray-300 bg-white px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50" @click="cancelFolder">{{ $t('chat.workspace.cancel') }}</button>
          <button type="submit" :disabled="picking" class="rounded-md border border-blue-200 bg-white px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50">{{ $t('chat.workspace.useFolder') }}</button>
        </div>
      </form>
      <footer v-else-if="view === 'workspaces'" class="border-t border-gray-100 p-1">
        <button type="button" data-test="chat-workspace-open-folder" class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-100 focus:bg-gray-100 focus:outline-none" @click="startFolder">
          <Icon icon="heroicons:plus" class="h-4 w-4 text-gray-500" aria-hidden="true" /> {{ $t('chat.workspace.openAnotherFolder') }}
        </button>
      </footer>
    </div>
    <ConfirmationModal
      :show="showRemoveConfirmation"
      :title="t('workspaceFolders.removeTitle')"
      :message="removeConfirmationMessage"
      :pending="removing"
      :confirm-button-text="t('workspaceFolders.removeConfirm')"
      variant="danger"
      typography-size="large"
      @confirm="confirmRemoveWorkspace"
      @cancel="closeRemoveConfirmation"
    />
  </div>
</template>

<script setup lang="ts">
import WindowsFolderRefusal from '~/components/folderPicker/WindowsFolderRefusal.vue'
import { pickFolderPath } from '~/composables/useNativeFolderDialog'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { useAnchoredPopover } from '~/composables/popover/useAnchoredPopover'
import { useWorkspaceStore } from '~/stores/workspace'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { canUseLocalFolderPicker } from '~/utils/mobileFeatureGates'
import { useMenuInBoundary } from '~/composables/popover/useMenuInBoundary'
import type { RunWorkspaceChoice } from '~/types/runSettings/RunWorkspaceChoice'
import { isAbsoluteFolderPath } from '~/utils/chat/chatDefaults'
import { useLocalization } from '~/composables/useLocalization'
import { filterWorkspaceOptions } from '~/utils/chat/chatComposerMenus'
import ChatProjectOptions from '~/components/chat/ChatProjectOptions.vue'
import ChatSharedFolderOptions from '~/components/chat/ChatSharedFolderOptions.vue'
import { useFileSharesStore } from '~/stores/fileSharesStore'
import ConfirmationModal from '~/components/common/ConfirmationModal.vue'
import { useToasts } from '~/composables/useToasts'
import { useWorkspaceHistoryWorkspaceRemoval } from '~/composables/useWorkspaceHistoryWorkspaceRemoval'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import type { WorkspaceInfo } from '~/stores/workspace'
import { projectFolderOf } from '~/stores/chatDraftProjectChoice'
import type { Project } from '~/types/project'
import { isRunnableWorkspaceKind } from '~/utils/workspace/runnableWorkspaceKind'

const props = withDefaults(defineProps<{
  workspace: RunWorkspaceChoice
  /** Run-settings rows open the menu where it fits. */
  placement?: 'above' | 'auto'
  /** projects-left-navigation (REQ-004): the node's Projects (none: no Projects tab) and the one the run starts under. */
  projects?: readonly Project[]
  projectId?: string | null
}>(), { placement: 'above', projects: () => [], projectId: null })
const emit = defineEmits<{ (event: 'select', value: RunWorkspaceChoice): void; (event: 'select-project', projectId: string | null): void }>()

const { t } = useLocalization()
const workspaceStore = useWorkspaceStore()
const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLElement | null>(null)
const listRef = ref<HTMLElement | null>(null)
const pathRef = ref<HTMLInputElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
const popover = useAnchoredPopover(rootRef, triggerRef, 420, { placement: props.placement })
const menuRef = ref<HTMLElement | null>(null)
const inBoundary = useMenuInBoundary(menuRef, computed(() => popover.open.value), computed(() => !popover.narrow.value))
const adding = ref(false)
const path = ref('')
const error = ref('')
const query = ref('')
const nodeContext = useWindowNodeContextStore()
const pickerEligible = computed(() => canUseLocalFolderPicker({
  isEmbeddedWindow: nodeContext.isEmbeddedWindow,
  hasElectronFolderDialog: typeof window !== 'undefined' && typeof window.electronAPI?.showFolderDialog === 'function',
}))
const browseRef = ref<HTMLButtonElement | null>(null)
const picking = ref(false)
const pickerError = ref(false)
const refusedFolder = ref('')
let formGeneration = 0
let disposed = false
// A dismissed form or changed destination must not receive a late native reply.
watch([
  popover.open, adding, () => nodeContext.bindingRevision,
  () => props.workspace.kind,
  () => props.workspace.kind === 'existing' ? props.workspace.workspaceId : props.workspace.rootPath,
], () => { formGeneration += 1 }, { flush: 'sync' })
onBeforeUnmount(() => { disposed = true })

const tempWorkspace = computed(() => workspaceStore.tempWorkspace)
// Only places to run (DEC-003): a skill's or a semantic memory folder's workspace is a view, never offered here.
const userWorkspaces = computed(() => workspaceStore.allWorkspaces
  .filter((workspace) => !workspace.isTemp && workspace.workspaceId !== tempWorkspace.value?.workspaceId
    && isRunnableWorkspaceKind(workspace.kind || 'filesystem'))
  .slice()
  .sort((left, right) => left.name.localeCompare(right.name)))

const folderName = (rootPath: string) => rootPath.replace(/[/\\]+$/, '').split(/[/\\]/).pop() || rootPath
const pendingFolder = computed(() => (props.workspace.kind === 'folder' ? props.workspace.rootPath : null))
const matches = (candidates: { name: string; path: string }[]) => filterWorkspaceOptions(candidates, query.value).length > 0
const tempVisible = computed(() => !!tempWorkspace.value && matches([
  { name: t('chat.workspace.temp'), path: tempWorkspace.value.absolutePath ?? '' },
  { name: t('chat.workspace.tempDescription'), path: '' },
]))
const filteredUserWorkspaces = computed(() => filterWorkspaceOptions(
  userWorkspaces.value.map((workspace) => ({ name: workspace.name, path: workspace.absolutePath ?? '', workspace })),
  query.value,
).map((option) => option.workspace))
const pendingVisible = computed(() => !!pendingFolder.value && matches([{ name: folderName(pendingFolder.value), path: pendingFolder.value }]))
// autobyteus-834: a shared folder is offered until it is one of the workspaces (or the one chosen).
const fileShares = useFileSharesStore()
const sharedFolders = computed(() => {
  const taken = new Set([pendingFolder.value, ...userWorkspaces.value.map((workspace) => workspace.absolutePath)]
    .map((folder) => (folder ?? '').replace(/[/\\]+$/, '')))
  return filterWorkspaceOptions(
    fileShares.shares.filter((share) => !taken.has(share.path))
      .map((share) => ({ name: share.name, path: share.path, share }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    query.value,
  ).map((option) => option.share)
})
const noMatches = computed(() => !tempVisible.value && !filteredUserWorkspaces.value.length && !pendingVisible.value
  && !sharedFolders.value.length)
const isSelected = (workspaceId: string) => props.workspace.kind === 'existing' && props.workspace.workspaceId === workspaceId
const selectedName = computed(() => {
  if (props.workspace.kind === 'folder') return folderName(props.workspace.rootPath)
  const info = workspaceStore.workspaces[props.workspace.workspaceId]
  if (!info || info.isTemp || info.workspaceId === tempWorkspace.value?.workspaceId) return t('chat.workspace.temp')
  return info.name
})
const selectedPath = computed(() => (props.workspace.kind === 'folder'
  ? props.workspace.rootPath
  : workspaceStore.workspaces[props.workspace.workspaceId]?.absolutePath ?? ''))

// projects-left-navigation: the chip shows one place the run works: the Project, with the folder only when it is not the
// Project's own; or the folder (REQ-004, REQ-005). The menu opens on the tab of what the chip shows.
const VIEWS = ['workspaces', 'projects'] as const
const view = ref<(typeof VIEWS)[number]>('workspaces')
const projectOptionsRef = ref<InstanceType<typeof ChatProjectOptions> | null>(null)
const selectedProject = computed(() => props.projects.find((project) => project.projectId === props.projectId) ?? null)
const projectFolder = computed(() => projectFolderOf(selectedProject.value))
const trimmed = (value: string) => value.replace(/[/\\]+$/, '')
const isProjectFolder = (path: string | null | undefined) => Boolean(projectFolder.value) && trimmed(path ?? '') === trimmed(projectFolder.value!)
const isTempSelected = computed(() => props.workspace.kind === 'existing'
  && (workspaceStore.workspaces[props.workspace.workspaceId]?.isTemp || props.workspace.workspaceId === tempWorkspace.value?.workspaceId))
const triggerLabel = computed(() => {
  const project = selectedProject.value
  if (!project) return selectedName.value
  const own = projectFolder.value ? isProjectFolder(selectedPath.value) : isTempSelected.value
  return own ? project.name : `${project.name} · ${selectedName.value}`
})
const showView = async (next: (typeof VIEWS)[number]) => {
  view.value = next
  await nextTick()
  if (next === 'workspaces') searchRef.value?.focus()
  else projectOptionsRef.value?.focusSelected()
}
const chooseProject = (next: string | null) => {
  emit('select-project', next)
  popover.close(true)
}

const toggle = async () => {
  adding.value = false
  if (!popover.open.value) {
    query.value = ''
    view.value = selectedProject.value ? 'projects' : 'workspaces'
    void fileShares.refresh()
  }
  await popover.toggle()
  if (popover.open.value) await showView(view.value)
}

const options = () => Array.from(listRef.value?.querySelectorAll<HTMLElement>('[data-option]') ?? [])
const focusOption = (index: number) => options()[index]?.focus()
const chooseFirstMatch = (event: KeyboardEvent) => {
  if (event.isComposing) return // Enter confirms an IME composition, not a pick.
  event.preventDefault()
  options()[0]?.click()
}

// workspace-tree-vs-chooser (DS-006): the deliberate removal. A removed chosen folder leaves the chip on Temp workspace.
const { addToast } = useToasts()
const runHistoryStore = useRunHistoryStore()
const {
  removeConfirmationMessage, removing, showRemoveConfirmation, onRemoveWorkspace, closeRemoveConfirmation, confirmRemoveWorkspace,
} = useWorkspaceHistoryWorkspaceRemoval({
  removeWorkspace: (workspaceId) => workspaceStore.removeWorkspace(workspaceId),
  pruneWorkspaceHistory: (workspaceId, rootPath) => runHistoryStore.pruneWorkspace(workspaceId, rootPath),
  onRemoved: (workspaceId) => {
    if (isSelected(workspaceId) && tempWorkspace.value) emit('select', { kind: 'existing', workspaceId: tempWorkspace.value.workspaceId })
  },
  addToast: (message, type) => addToast(message, type === 'warning' ? 'info' : type),
})
const askToRemove = (workspace: WorkspaceInfo) => {
  popover.close(true)
  onRemoveWorkspace({ workspaceId: workspace.workspaceId, name: workspace.name, rootPath: workspace.absolutePath ?? '' })
}

const chooseExisting = (workspaceId: string) => {
  emit('select', { kind: 'existing', workspaceId })
  popover.close(true)
}

/** As "Open another folder…" does with a folder that is no workspace yet. */
const chooseSharedFolder = (rootPath: string) => {
  emit('select', { kind: 'folder', rootPath })
  popover.close(true)
}

const startFolder = async () => {
  adding.value = true
  path.value = ''
  error.value = ''
  pickerError.value = false
  refusedFolder.value = ''
  await nextTick()
  pathRef.value?.focus()
}

const cancelFolder = () => {
  adding.value = false
  triggerRef.value?.focus()
}

const browseFolder = async () => {
  if (!pickerEligible.value || picking.value || !adding.value || !popover.open.value) return
  const generation = formGeneration
  const isCurrentForm = () => !disposed && generation === formGeneration && pickerEligible.value
  picking.value = true
  pickerError.value = false
  refusedFolder.value = ''
  let chosen = false
  try {
    const result = await pickFolderPath(() => { if (isCurrentForm()) pickerError.value = true })
    if (!isCurrentForm()) return
    if (result && 'refused' in result) {
      refusedFolder.value = result.windowsPath
    } else if (result) {
      path.value = result.path
      error.value = ''
      chosen = true
    }
  } catch {
    if (isCurrentForm()) pickerError.value = true
  } finally {
    // Keep the single outstanding request pending even across close/reopen.
    picking.value = false
  }
  await nextTick()
  if (isCurrentForm()) (chosen ? pathRef.value : browseRef.value)?.focus()
}

const confirmFolder = () => {
  if (picking.value) return
  const rootPath = path.value.trim()
  if (!isAbsoluteFolderPath(rootPath)) {
    error.value = t('chat.workspace.absolutePathRequired')
    return
  }
  const existing = workspaceStore.findWorkspaceInfoByRootPath(rootPath)
  emit('select', existing ? { kind: 'existing', workspaceId: existing.workspaceId } : { kind: 'folder', rootPath })
  adding.value = false
  popover.close(true)
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const items = options()
  const index = items.indexOf(document.activeElement as HTMLElement)
  event.preventDefault()
  if (event.key === 'ArrowUp' && index <= 0) {
    searchRef.value?.focus()
    return
  }
  items[event.key === 'ArrowDown' ? Math.min(items.length - 1, index + 1) : index - 1]?.focus()
}
</script>
