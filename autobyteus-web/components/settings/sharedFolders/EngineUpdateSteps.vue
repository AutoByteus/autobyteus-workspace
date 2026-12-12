<template>
  <!-- autobyteus-808 C-J (SR-024, DEC-042, UXJ-008): a failed Update of the Computer Engine. The installed version keeps
       working and the update writes its stamp last, so Update again redoes every step; these steps guide that retry
       under the card's message line ("Update to … failed: …"). Ported from the mock's EngineUpdateSteps.vue. -->
  <div class="mt-3 max-w-2xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900" role="alert" data-testid="engine-update-steps">
    <p class="font-medium">{{ t('computerEngine.updateFailed.title', { version, installed }) }}</p>
    <ol class="mt-1.5 list-decimal space-y-0.5 pl-5">
      <li>{{ t('computerEngine.updateFailed.again') }}</li>
      <li>{{ t('computerEngine.updateFailed.restart') }}</li>
      <li>{{ t('computerEngine.updateFailed.keep', { installed }) }}</li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import { useLocalization } from '~/composables/useLocalization';

/** `version`: the version the Update tried; `installed`: the version that stays. */
defineProps<{ version: string; installed: string }>();
const { t } = useLocalization();
</script>
