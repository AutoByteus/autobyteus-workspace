<template>
  <!-- autobyteus-781 (UIS-003 states): what shows in the application's area while its page is not there: the app's icon,
       then the busy line ("Opening…", "Starting…") or a title, one sentence and its buttons. -->
  <div
    class="flex h-full flex-col items-center bg-slate-50 px-8 pt-[22vh] text-center"
    :role="view.kind === 'busy' ? 'status' : 'alert'"
    data-testid="mobile-application-state"
    :data-kind="view.kind === 'busy' ? 'busy' : view.id"
  >
    <ApplicationIconTile :application="application" size="page" :class="view.kind === 'busy' ? 'opacity-90' : 'opacity-60'" />
    <p v-if="view.kind === 'busy'" class="mt-4 flex items-center gap-2 text-[0.9375rem] font-medium text-slate-600" data-testid="mobile-application-busy">
      <Icon icon="heroicons:arrow-path-20-solid" class="h-4 w-4 animate-spin text-slate-400 motion-reduce:animate-none" aria-hidden="true" />
      {{ view.label }}
    </p>
    <template v-else>
      <p class="mt-4 text-base font-semibold text-slate-900" data-testid="mobile-application-state-title">{{ view.title }}</p>
      <p class="mt-1 max-w-xs text-sm leading-5 text-slate-500" data-testid="mobile-application-state-text">{{ view.text }}</p>
      <div class="mt-5 flex gap-3">
        <button
          v-for="action in view.actions"
          :key="action"
          type="button"
          class="h-12 rounded-xl px-6 text-sm font-semibold focus:outline-none"
          :class="action === 'configure' && view.id === 'not_set_up'
            ? 'bg-blue-600 text-white active:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2'
            : 'border border-slate-300 bg-white text-slate-700 active:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-500'"
          :data-testid="`mobile-application-state-${action}`"
          @click="act(action)"
        >{{ action === 'configure' ? 'Configure' : 'Try again' }}</button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue';
import type { MobileApplicationStateView } from '~/composables/mobile/useMobileApplicationOpening';
import type { ApplicationCatalogEntry } from '~/stores/applicationStore';

defineProps<{
  application: Pick<ApplicationCatalogEntry, 'name' | 'iconAssetPath'>;
  view: MobileApplicationStateView;
}>();
const emit = defineEmits<{ (event: 'configure'): void; (event: 'try-again'): void }>();
const act = (action: 'configure' | 'try-again'): void => { if (action === 'configure') emit('configure'); else emit('try-again'); };
</script>
