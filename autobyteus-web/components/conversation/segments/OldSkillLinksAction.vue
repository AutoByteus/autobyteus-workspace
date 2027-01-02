<template>
  <!-- autobyteus-7: the one thing to do on a start that old skill links refused. Shown where the user can write to the run. -->
  <div v-if="active.canContinueFailedTurn(runId)" class="mt-3" data-testid="old-skill-links-action">
    <p v-if="done" class="flex items-start gap-1.5 text-sm font-medium text-red-900 dark:text-red-200" role="status" data-testid="old-skill-links-done">
      <Icon icon="heroicons:check-circle-20-solid" class="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <span>{{ t('chat.oldSkillLinks.done') }}</span>
    </p>
    <template v-else>
      <TurnFailureButton variant="primary" :disabled="pending" :aria-busy="pending ? 'true' : undefined" data-testid="old-skill-links-replace" @click="replace">
        <Icon v-if="pending" icon="heroicons:arrow-path" class="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        {{ pending ? t('chat.oldSkillLinks.replacing') : t('chat.oldSkillLinks.useNewLocation') }}
      </TurnFailureButton>
      <p v-if="reason" class="mt-2 flex items-start gap-1.5 text-sm font-medium text-red-900 dark:text-red-200" role="status" data-testid="old-skill-links-error">
        <Icon icon="heroicons:information-circle-20-solid" class="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
        <span class="min-w-0 break-words">{{ t('chat.oldSkillLinks.failed', { reason }) }}</span>
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Icon } from '@iconify/vue';
import TurnFailureButton from '~/components/conversation/TurnFailureButton.vue';
import { useLocalization } from '~/composables/useLocalization';
import { ReplaceOldSkillLinks } from '~/graphql/mutations/agentMutations';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { getApolloClient } from '~/utils/apolloClient';

const props = defineProps<{
  /** The run whose start was refused. */
  runId: string;
}>();

const { t } = useLocalization();
const active = useActiveContextStore();
const pending = ref(false);
const done = ref(false);
/** Why the node did not replace the links (e.g. an agent began to use one); the button stays. */
const reason = ref('');

const replace = async () => {
  pending.value = true;
  reason.value = '';
  try {
    const { errors } = await getApolloClient().mutate({ mutation: ReplaceOldSkillLinks, variables: { agentRunId: props.runId } });
    if (errors?.length) reason.value = errors.map((error) => error.message).join(' ');
    else done.value = true;
  } catch (error) {
    reason.value = error instanceof Error ? error.message : String(error);
  } finally {
    pending.value = false;
  }
};
</script>
