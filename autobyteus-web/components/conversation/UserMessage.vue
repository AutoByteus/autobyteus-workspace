<template>
  <div>
    <div class="conv-turn conv-turn-user flex items-start gap-3 pr-8">
      <!-- The person's picture (autobyteus-674) only on a message this node's person wrote; a message another node's
           owner wrote shows that owner with the icon, never this node's picture (autobyteus-677, autobyteus-685 D2). -->
      <PersonAvatar
        class="conv-avatar h-9 w-9 shrink-0 rounded-full bg-white border border-sky-200"
        :avatar-url="otherOwnerNode ? null : userAvatarUrl"
        :label="displayUserName"
        :data-peer-owner-node="otherOwnerNode || undefined"
      />

      <!-- The phone's speaker line (autobyteus-506); hidden on the desktop. -->
      <span class="conv-speaker" aria-hidden="true">{{ displayUserName }}</span>
      <div class="conv-body min-w-0 flex-1 pt-0.5">
        <span class="sr-only">{{ displayUserName }}</span>
        <SkillRequestChips
          v-if="presentation.skillNames.length"
          :skill-names="presentation.skillNames"
          :sent-text="message.text"
        />
        <div v-if="presentation.answers.length" class="break-words leading-6 text-gray-900" :class="{ 'mb-3': displayText }" data-testid="user-request-answer">
          <ol v-if="numbered" class="space-y-1">
            <li v-for="part in shownAnswers" :key="part.number" :value="part.number" class="flex gap-2">
              <span class="tabular-nums">{{ part.number }}.</span>
              <span class="min-w-0 whitespace-pre-wrap">{{ part.answer }}</span>
            </li>
          </ol>
          <p v-else class="whitespace-pre-wrap">{{ presentation.answers[0]?.answer ?? t('userRequest.noAnswer') }}</p>
        </div>
        <div v-if="displayText" class="whitespace-pre-wrap break-words text-gray-900 leading-6" :class="{ 'long-unbroken-text': hasLongUnbrokenRun(displayText) }"><template
          v-for="(part, index) in displayParts"
          :key="index"
        ><span
          v-if="part.kind === 'mention'"
          class="rounded bg-sky-50 px-1 py-0.5 font-medium text-sky-800 ring-1 ring-inset ring-sky-200"
          data-test="user-message-mention"
        >@{{ part.value }}</span><template v-else>{{ part.value }}</template></template></div>
        <FullMessageToggle :preface="message.preface" :text="message.text" />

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
import { CONTEXT_FILE_ACCESS_INTENT } from '~/stores/fileExplorerState';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useWorkspaceStore } from '~/stores/workspace';
import type { ContextAttachment, UserMessage } from '~/types/conversation';
import { contextAttachmentPresentation } from '~/utils/contextFiles/contextAttachmentPresentation';
import { presentSentUserMessage } from '~/utils/conversation/sentUserMessage';
import { splitMentionText } from '~/utils/collaborators/collaboratorMentionText';
import SkillRequestChips from '~/components/conversation/SkillRequestChips.vue';
import FullMessageToggle from '~/components/conversation/FullMessageToggle.vue';
import MessageAttachmentThumbnail from '~/components/conversation/MessageAttachmentThumbnail.vue';
import PersonAvatar from '~/components/common/PersonAvatar.vue';
import { useLocalization } from '~/composables/useLocalization';
import { useMobileAttachmentOpening } from '~/composables/mobile/useMobileAttachmentOpening';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';
import { useRunViewFiles } from '~/composables/remoteRuns/remoteRunFile';

const props = defineProps<{
  message: UserMessage;
  userDisplayName?: string;
  /** This node's person's picture address, or null (the default icon) (autobyteus-674). */
  userAvatarUrl?: string | null;
  /** The node that runs this run, as this node labels it, when another node runs it; absent for a run of this node. */
  peerRunNode?: string | null;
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
// `@` mentions: the server appends a `[Mentioned agents]` note (earlier messages carry `[Mentioned collaborators]`); show the words with inline `@Name` chips.
const presentation = computed(() => presentSentUserMessage(props.message.text ?? '', props.message.mentionNames ?? []));
const displayText = computed(() => presentation.value.text);
const numbered = computed(() => presentation.value.answers.length > 1 && presentation.value.answers.some(part => part.answer !== null));
const shownAnswers = computed(() => presentation.value.answers.flatMap(({ answer }, index) =>
  answer === null && displayText.value ? [] : [{ number: index + 1, answer: answer ?? t('userRequest.noAnswer') }]));
const displayParts = computed(() => splitMentionText(displayText.value, presentation.value.mentionNames));

/**
 * Who wrote this message: "You" for this node's person (with their picture), or "Owner of node <name>" (with the icon).
 * - A run of this node (autobyteus-677 W-2): a message marked with a peer owner node was written by that node's owner;
 *   an unmarked one by this node's person.
 * - A run another node runs (autobyteus-685 D2): only the node whose delegation started a run can post an owner message
 *   into it or read it (`admitsOwner`, autobyteus-server-ts `remote-run-links.ts:151`; proven on every route by RC-35).
 *   So the viewer here is that node: a message the run's node marks with a peer owner was written by this node's person,
 *   and an unmarked one by the run's node's owner. If the access model ever admits another poster, this rule changes too.
 */
const otherOwnerNode = computed<string | null>(() => {
  const marked = props.message.peerOwnerNode?.trim() || null;
  const runNode = props.peerRunNode?.trim() || null;
  if (runNode) return marked ? null : runNode;
  return marked;
});
const displayUserName = computed(() => otherOwnerNode.value
  ? t('workspace.components.conversation.UserMessage.peerOwner', { name: otherOwnerNode.value })
  : props.userDisplayName?.trim() || 'You');
const workspaceId = computed(() => workspaceStore.activeWorkspace?.workspaceId ?? null);
const isEmbeddedElectronRuntime = computed(
  () => windowNodeContextStore.sharesThisComputersFiles && typeof window !== 'undefined' && Boolean(window.electronAPI),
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
    openWorkspaceFile: (locator, resolvedWorkspaceId) => fileExplorerStore.openFile(locator, resolvedWorkspaceId),
    openFilePreview: (url, resolvedWorkspaceId, source) => fileExplorerStore.openFilePreview(url, resolvedWorkspaceId,
      source.contextFile ? { accessIntent: CONTEXT_FILE_ACCESS_INTENT } : undefined),
  });
};
</script>
