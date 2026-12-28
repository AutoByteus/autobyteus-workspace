<template>
  <template v-if="shares.length">
    <h4 class="px-3 pb-1 pt-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-gray-400">{{ t('chat.workspace.shared.group') }}</h4>
    <button
      v-for="share in shares"
      :key="share.path"
      type="button"
      role="option"
      data-option
      aria-selected="false"
      :data-test="`chat-workspace-shared-${share.name}`"
      class="flex w-full items-start gap-2.5 px-3 py-1.5 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
      @click="emit('choose', share.path)"
    >
      <Icon icon="heroicons:folder" class="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-500" aria-hidden="true" />
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-medium text-gray-900">{{ share.name }}</span>
        <span class="block truncate text-xs text-gray-500" data-test="chat-workspace-shared-line">{{ lineOf(share) }}</span>
      </span>
    </button>
  </template>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import type { FileShare } from '~/stores/fileSharesStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

/**
 * The workspace menu's group "Shared File System" (autobyteus-834): each share's name, then where it is, or why it
 * cannot be used now. A share's state word is the extension's (contract 5).
 */
defineProps<{ shares: readonly FileShare[] }>()
const emit = defineEmits<{ (event: 'choose', path: string): void }>()

const { t } = useLocalization()
const windowNode = useWindowNodeContextStore()
const nodeStore = useNodeStore()

/** The node's own share: "This computer" in its own window, the node's name in another computer's window. */
const ownLine = (path: string) => {
  const name = windowNode.isEmbeddedWindow ? undefined : nodeStore.getEntryById(windowNode.entryId)?.name
  return name ? `${name} · ${path}` : t('chat.workspace.shared.thisComputer', { path })
}

const lineOf = (share: FileShare): string => {
  const computer = share.computer ?? ''
  switch (share.state) {
    case 'unreachable': return t('chat.workspace.shared.unreachable', { computer })
    case 'off': return t('chat.workspace.shared.off', { computer })
    case 'diskAway': return share.computer
      ? t('chat.workspace.shared.diskAway', { computer })
      : t('chat.workspace.shared.diskAwayHere')
    case 'notAllowed':
    case 'notAllowedHere': return t('chat.workspace.shared.notAllowed')
    case 'notAllowedThere': return t('chat.workspace.shared.notAllowedThere', { computer })
    case 'folderGone': return t('chat.workspace.shared.folderGone')
    case 'ended': return t('chat.workspace.shared.ended')
    // Usable, or on its way (`starting`, `connecting`): where it is.
    default: return share.computer ? `${share.computer} · ${share.path}` : ownLine(share.path)
  }
}
</script>
