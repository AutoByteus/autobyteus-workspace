<template>
  <!-- autobyteus-83 REQ-011: a row whose input carried a platform preface (the runtime hand-over) offers the complete message
       the agent read: the preface, a blank line, the row's own text. Collapsed, so the chat stays calm; one component for
       every row kind that can carry it (your message, a notice, an agent's message). -->
  <details v-if="fullMessage" class="mt-1 text-xs" data-testid="full-message">
    <summary class="cursor-pointer select-none font-medium text-gray-500 hover:text-gray-700 dark:text-slate-400" data-testid="full-message-toggle">{{ t('turnFailure.notice.showFullMessage') }}</summary>
    <pre
      class="mt-1 whitespace-pre-wrap break-words rounded bg-gray-50 p-2 font-mono text-[0.75rem] leading-5 text-gray-700 dark:bg-gray-800 dark:text-gray-200"
      data-testid="full-message-text"
    >{{ fullMessage }}</pre>
  </details>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { fullMessageOf } from '~/utils/conversation/fullMessage';

const props = defineProps<{
  /** The platform text the agent read in front of the row's input; absent when it carried none. */
  preface?: string | null;
  /** The row's own text, as the agent read it. */
  text: string;
  /** A notice that shows a summary instead of its input also offers the original without a preface. */
  summarized?: boolean;
}>();

const { t } = useLocalization();
const fullMessage = computed(() => fullMessageOf(props.preface, props.text) || (props.summarized ? props.text : ''));
</script>
