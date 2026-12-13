<template>
  <div
    class="rounded-xl border border-gray-200 bg-white shadow-sm focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-300"
    :class="hasMenus ? 'relative' : 'overflow-hidden'"
  >
    <!-- With a `/` or `@` menu, only the Context Files area clips, so the menu can open above the box. -->
    <!-- autobyteus-278: a run another node runs takes text only (attachments across nodes come later). -->
    <div v-if="!remote" :class="hasMenus ? 'overflow-hidden rounded-t-xl' : ''">
      <ContextFilePathInputArea ref="attachments" :target="target" />
    </div>
    <div :class="[remote ? '' : 'border-t border-gray-100', hasMenus ? (remote ? 'rounded-xl' : 'rounded-b-xl') : '']">
      <div
        v-if="skillTagging && requestedSkillNames.length"
        class="flex flex-wrap items-center gap-1.5 px-3 pt-2.5"
        data-test="agent-input-skill-chips"
      >
        <SkillTagChips :names="requestedSkillNames" @remove="removeSkill" />
      </div>
      <AgentUserInputTextArea @attach-files="attachments?.attachFiles($event)" :target="target" :before-send="beforeSend" :skill-tagging="skillTagging" :placeholder="placeholder" />
    </div>
  </div>
</template>

<script setup lang="ts">
import ContextFilePathInputArea from '~/components/agentInput/ContextFilePathInputArea.vue';
import { useRemoteRun } from '~/composables/remoteRuns/useRemoteRun';
import AgentUserInputTextArea from '~/components/agentInput/AgentUserInputTextArea.vue';
import SkillTagChips from '~/components/chat/SkillTagChips.vue';
import { computed, useTemplateRef } from 'vue';
import { useComposerTarget } from '~/composables/agentInput/useComposerTarget';
import type { SkillTaggingCapability } from '~/composables/agentInput/useSkillTagMenu';

const props = defineProps<{
  beforeSend?: () => void | Promise<void>;
  /** `/` skill tags and their chip row; supplied only for standalone agent runs. */
  skillTagging?: SkillTaggingCapability | null;
  placeholder?: string | null;
}>();

const target = useComposerTarget();
const attachments = useTemplateRef<InstanceType<typeof ContextFilePathInputArea>>('attachments');
const remote = useRemoteRun(() => target.value?.context.state.runId);
const requestedSkillNames = computed(() => target.value?.context.requestedSkillNames ?? []);
const hasMenus = computed(() => Boolean(props.skillTagging) || Boolean(target.value?.mentionScope));
const removeSkill = (name: string) => {
  const context = target.value?.context;
  if (!context) return;
  context.requestedSkillNames = context.requestedSkillNames.filter((entry) => entry !== name);
};
</script>
