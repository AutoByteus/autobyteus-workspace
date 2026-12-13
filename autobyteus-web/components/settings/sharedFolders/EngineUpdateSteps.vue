<template>
  <!-- autobyteus-808 C-J (SR-024, SR-025, DEC-042, UXJ-008): a failed Update of the Computer Engine. The machine and
       the computers are kept, and the update writes its full stamp last, so Update again redoes every step; these
       steps guide that retry under the card's message line ("Update to … failed: …"). They promise nothing about the
       installed version: after a replacement it reads "Not set up" until an Update succeeds. Ported from the mock's
       EngineUpdateSteps.vue. -->
  <div class="mt-3 max-w-2xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900" role="alert" data-testid="engine-update-steps">
    <p class="font-medium">{{ t('computerEngine.updateFailed.title', { version }) }}</p>
    <ol class="mt-1.5 list-decimal space-y-0.5 pl-5">
      <li>{{ t('computerEngine.updateFailed.again') }}</li>
      <li>{{ t('computerEngine.updateFailed.restart') }}</li>
      <li>{{ t('computerEngine.updateFailed.help') }}</li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import { useLocalization } from '~/composables/useLocalization';

/** `version`: the version the Update tried. */
defineProps<{ version: string }>();
const { t } = useLocalization();
</script>
