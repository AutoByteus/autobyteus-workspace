<template>
  <!-- autobyteus-816 (UC-003, REQ-005): an installed application the node refused, on the phone: a neutral tile, its name,
       why it does not open and what to do on the computer (the phone installs and updates nothing, DEC-004). It is not
       a button: a tap opens nothing. -->
  <div
    class="flex w-full items-start gap-3 px-4 py-3.5"
    :data-testid="`mobile-unavailable-application-row-${application.id}`"
    :data-refusal="application.refusal"
  >
    <ApplicationIconTile :application="{ name: application.name, iconAssetPath: null }" size="row" class="mt-0.5 grayscale opacity-60" />
    <span class="min-w-0 flex-1">
      <span class="block min-w-0 truncate text-base font-semibold leading-6 text-slate-500">{{ application.name }}</span>
      <span class="mt-0.5 block text-sm font-medium leading-5 text-amber-800" data-testid="mobile-unavailable-application-reason">{{ reason }}</span>
      <span class="mt-0.5 block text-sm leading-5 text-slate-500" data-testid="mobile-unavailable-application-remedy">{{ remedy }}</span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue';
import { useLocalization } from '~/composables/useLocalization';
import type { UnavailableApplication } from '~/stores/applicationStore';

const props = defineProps<{ application: UnavailableApplication }>();

const { t } = useLocalization();

/** The desktop card's label, shortened to its first words for a row. */
const reason = computed(() => {
  switch (props.application.refusal) {
    case 'MADE_FOR_OLDER_AUTOBYTEUS': return t('applicationsPage.unavailable.needsUpdate');
    case 'NEEDS_NEWER_AUTOBYTEUS': return t('applicationsPage.unavailable.needsNewer');
    default: return t('applicationsPage.unavailable.invalid');
  }
});

/** The Words table's phone remedy: the phone cannot read AutoByteus's list, so the computer decides the rest. */
const remedy = computed(() => {
  const application = props.application;
  if (application.sourceKind === 'BUILT_IN' || application.refusal === 'NEEDS_NEWER_AUTOBYTEUS') return t('applicationsPage.unavailable.phone.updateAutoByteus');
  if (application.refusal === 'INVALID') return t('applicationsPage.unavailable.phone.check');
  return t('applicationsPage.unavailable.phone.updateOnComputer');
});
</script>
