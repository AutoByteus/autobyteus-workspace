<template>
  <div>
    <div class="conv-turn conv-turn-user flex items-start gap-3 pr-8">
      <!-- The person's picture (autobyteus-674): given for a run of this node; a run of another node shows the icon. A
           message another node's owner wrote shows that owner with the icon, never this node's picture (autobyteus-677). -->
      <PersonAvatar
        class="conv-avatar h-9 w-9 shrink-0 rounded-full bg-white border border-sky-200"
        :avatar-url="peerOwnerNode ? null : userAvatarUrl"
        :label="displayUserName"
        :data-peer-owner-node="peerOwnerNode || undefined"
      />

      <!-- The phone's speaker line (autobyteus-506); hidden on the desktop. -->
      <span class="conv-speaker" aria-hidden="true">{{ displayUserName }}</span>
      <div class="conv-body min-w-0 flex-1 pt-0.5">
        <span class="sr-only">{{ displayUserName }}</span>
        <SkillRequestChips
          v-if="skillRequest"
          :skill-names="skillRequest.skillNames"
          :sent-text="message.text"
        />
        <div v-if="displayText" class="whitespace-pre-wrap break-words text-gray-900 leading-6" :class="{ 'long-unbroken-text': hasLongUnbrokenRun(displayText) }"><template
          v-for="(part, index) in displayParts"
          :key="index"
        ><span
          v-if="part.kind === 'mention'"
          class="rounded bg-sky-50 px-1 py-0.5 font-medium text-sky-800 ring-1 ring-inset ring-sky-200"
          data-test="user-message-mention"
        >@{{ part.value }}</span><template v-else>{{ part.value }}</template></template></div>

        <p v-if="message.pendingInput && message.pendingInput.state !== 'forwarded'" role="status" class="mt-2 text-xs text-amber-700">
          {{ message.pendingInput.state === 'held' ? $t('workspace.components.conversation.UserMessage.compaction_held') : $t('workspace.components.conversation.UserMessage.queued') }}
        </p>
        <div v-if="displayedAttachments.length" class="mt-2">
          <p class="text-xs font-medium text-gray-500">{{ $t('workspace.components.conversation.UserMessage.context_files') }}</p>
          <ul class="mt-1 flex flex-wrap gap-2">
            <li v-for="item in displayedAttachments" :key="item.attachment.id">
              <button
                v-if="item.isOpenable"
                type="button"
                :class="
                  item.previewUrl
                    ? 'message-attachment-thumbnail-button h-12 w-12 overflow-hidden rounded-md border border-sky-200 bg-sky-50 hover:bg-sky-100'
                    : 'message-attachment-chip max-w-full text-xs px-2 py-1 rounded-md border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 truncate'
                "
                :title="`Open ${item.label}`"
                :aria-label="`Open ${item.label}`"
                @click="handleAttachmentClick(item)"
              >
                <MessageAttachmentThumbnail
                  v-if="item.previewUrl"
                  :url="item.previewUrl"
                  :alt="item.label"
                  class="message-attachment-thumbnail h-full w-full object-cover"
                  @failed="markAttachmentPreviewAsFailed(item.attachment.id)"
                />
                <span v-else>{{ item.label }}</span>
              </button>
              <span
                v-else
                class="message-attachment-chip inline-block max-w-full truncate rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-xs text-gray-600"
              >
                {{ item.label }}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>

</template>

<script setup lang="ts">
import { hasLongUnbrokenRun } from '~/utils/text/longUnbrokenRun';
import { computed, ref, watch } from 'vue';
import { useFileExplorerStore } from '~/stores/fileExplorer';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useWorkspaceStore } from '~/stores/workspace';
import type { ContextAttachment, UserMessage } from '~/types/conversation';
import { contextAttachmentPresentation } from '~/utils/contextFiles/contextAttachmentPresentation';
import { skillRequestInstruction } from '~/utils/skills/skillRequestInstruction';
import { presentSentUserMessage, splitMentionText } from '~/utils/collaborators/collaboratorMentionText';
import SkillRequestChips from '~/components/conversation/SkillRequestChips.vue';
import MessageAttachmentThumbnail from '~/components/conversation/MessageAttachmentThumbnail.vue';
import PersonAvatar from '~/components/common/PersonAvatar.vue';
import { useLocalization } from '~/composables/useLocalization';
import { useMobileAttachmentOpening } from '~/composables/mobile/useMobileAttachmentOpening';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';
import { useRunViewFiles } from '~/composables/remoteRuns/remoteRunFile';

const props = defineProps<{
  message: UserMessage;
  userDisplayName?: string;
  /** The person's picture address, or null (the default icon): null for a run of another node (autobyteus-674 REQ-004). */
  userAvatarUrl?: string | null;
  /** A run another node runs: its messages' peer-owner marks are not this node's (autobyteus-677). */
  peerRun?: boolean;
}>();

const { t } = useLocalization();
const fileExplorerStore = useFileExplorerStore();
const windowNodeContextStore = useWindowNodeContextStore();
const workspaceStore = useWorkspaceStore();
// The phone opens attachments in its own viewer (autobyteus-450). Taken in setup: its navigation reads the route through inject.
const mobileAttachments = isMobileRemoteAccessRuntime() ? useMobileAttachmentOpening() : null;
const failedAttachmentPreviewKeys = ref(new Set<string>());
// The run view this message is shown in: a path of a remote run is on that run's node (autobyteus-471 REQ-003).
const runViewFiles = useRunViewFiles();

// Skill tags travel as an instruction prefix in the content; show them as chips and the user's own text.
const skillRequest = computed(() => skillRequestInstruction.parse(props.message.text ?? ''));
// `@` mentions: the server appends a `[Mentioned agents]` note (earlier messages carry `[Mentioned collaborators]`); show the words with inline `@Name` chips.
const presentation = computed(() => presentSentUserMessage(props.message.text ?? '', props.message.mentionNames ?? []));
const displayText = computed(() => presentation.value.text);
const displayParts = computed(() => splitMentionText(displayText.value, presentation.value.mentionNames));

/**
 * autobyteus-677 W-2: the node whose owner wrote this message into a run of this node; "You" only for this node's
 * person. In a run another node runs the mark is that node's view of its own peers, so it names nobody here (the run
 * shows as it did, 674's rule for its pictures).
 */
const peerOwnerNode = computed(() => (props.peerRun ? null : props.message.peerOwnerNode?.trim() || null));
const displayUserName = computed(() => peerOwnerNode.value
  ? t('workspace.components.conversation.UserMessage.peerOwner', { name: peerOwnerNode.value })
  : props.userDisplayName?.trim() || 'You');
const workspaceId = computed(() => workspaceStore.activeWorkspace?.workspaceId ?? null);
const isEmbeddedElectronRuntime = computed(
  () => windowNodeContextStore.isEmbeddedWindow && typeof window !== 'undefined' && Boolean(window.electronAPI),
);
const displayedAttachments = computed(() =>
  (props.message.contextFilePaths ?? []).map((attachment) => ({
    attachment,
    label: contextAttachmentPresentation.getDisplayLabel(attachment),
    isOpenable: contextAttachmentPresentation.isOpenable(attachment),
    previewUrl: contextAttachmentPresentation.resolveImagePreviewUrl(attachment, {
      workspaceId: workspaceId.value,
      isEmbeddedElectronRuntime: isEmbeddedElectronRuntime.value,
      failedKeys: failedAttachmentPreviewKeys.value,
    }),
  })),
);

watch(
  () => (props.message.contextFilePaths ?? []).map((attachment) => attachment.id),
  (attachmentIds) => {
    const activeIds = new Set(attachmentIds);
    const nextFailedKeys = Array.from(failedAttachmentPreviewKeys.value).filter((key) => activeIds.has(key));
    if (nextFailedKeys.length !== failedAttachmentPreviewKeys.value.size) {
      failedAttachmentPreviewKeys.value = new Set(nextFailedKeys);
    }
  },
);

const markAttachmentPreviewAsFailed = (attachmentId: string): void => {
  if (failedAttachmentPreviewKeys.value.has(attachmentId)) {
    return;
  }
  failedAttachmentPreviewKeys.value = new Set([...failedAttachmentPreviewKeys.value, attachmentId]);
};

const handleAttachmentClick = (item: (typeof displayedAttachments.value)[number]): void => {
  openAttachment(item.attachment);
};

const openAttachment = (attachment: ContextAttachment): void => {
  if (mobileAttachments) {
    void mobileAttachments.open(attachment);
    return;
  }
  if (attachment.kind === 'workspace_path' && runViewFiles?.refuseRemoteRunPath()) return;
  contextAttachmentPresentation.openAttachment(attachment, {
    workspaceId: workspaceId.value,
    isEmbeddedElectronRuntime: isEmbeddedElectronRuntime.value,
    failedKeys: failedAttachmentPreviewKeys.value,
    preferFileViewerForPreviewableImages: true,
    openWorkspaceFile: (locator, resolvedWorkspaceId) => fileExplorerStore.openFile(locator, resolvedWorkspaceId),
    openFilePreview: (url, resolvedWorkspaceId) => fileExplorerStore.openFilePreview(url, resolvedWorkspaceId),
  });
};
</script>
