<template>
  <!-- autobyteus-781 (UC-001, UIS-002): the node's installed applications, a screen of the phone like a run's views: the
       48 px bar with ← and the title, the phone's "Can't reach" banner, then one row per application. Nothing to install,
       update, remove or configure here: those stay on the computer. -->
  <section class="fixed inset-0 z-20 flex h-[100dvh] flex-col bg-white text-slate-900" data-testid="mobile-applications">
    <MobileScreenBar title="Applications" :back="!inPane" @back="$emit('back')" />

    <div v-if="!connected" class="flex flex-shrink-0 items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert" data-testid="mobile-applications-offline-banner">
      <Icon icon="heroicons:exclamation-triangle-20-solid" class="h-5 w-5 flex-shrink-0 text-amber-500" aria-hidden="true" />
      <p class="min-w-0 flex-1">Can’t reach {{ nodeName }}.</p>
      <button type="button" class="h-11 flex-shrink-0 rounded-lg px-3 text-sm font-semibold text-amber-900 underline active:bg-amber-100" data-testid="mobile-applications-offline-check" @click="$emit('open-connection')">Check</button>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-8" data-testid="mobile-applications-scroll">
      <div v-if="listState === 'loading'" class="animate-pulse motion-reduce:animate-none" role="status" aria-label="Loading applications" data-testid="mobile-applications-loading">
        <div v-for="n in 3" :key="n" class="flex items-center gap-3 px-4 py-3.5">
          <span class="h-11 w-11 flex-shrink-0 rounded-xl bg-slate-100" />
          <span class="flex-1 space-y-2"><span class="block h-3.5 w-2/5 rounded bg-slate-100" /><span class="block h-3 w-4/5 rounded bg-slate-100" /></span>
        </div>
      </div>

      <div v-else-if="listState === 'error'" class="flex flex-col items-center px-8 pt-24 text-center" role="alert" data-testid="mobile-applications-error">
        <Icon icon="heroicons:exclamation-triangle-20-solid" class="h-8 w-8 text-slate-400" aria-hidden="true" />
        <p class="mt-3 text-base font-semibold">Couldn’t load applications.</p>
        <button type="button" class="mt-4 h-12 rounded-xl border border-slate-300 px-6 text-sm font-semibold text-slate-700 active:bg-slate-100" data-testid="mobile-applications-retry" @click="load">Retry</button>
      </div>

      <!-- autobyteus-816: "No applications" only when nothing is installed at all, runnable or refused. -->
      <div v-else-if="applicationStore.applications.length === 0 && applicationStore.unavailableApplications.length === 0" class="flex flex-col items-center px-8 pt-24 text-center" data-testid="mobile-applications-empty">
        <p class="text-base font-semibold">No applications on {{ nodeName }}</p>
        <p class="mt-1 text-sm text-slate-500">Install them from AutoByteus on your computer.</p>
      </div>

      <ul v-else aria-label="Applications" data-testid="mobile-applications-list">
        <li v-for="application in applicationStore.applications" :key="application.id" class="border-b border-slate-100 last:border-b-0">
          <MobileApplicationRow :application="application" :not-set-up="notSetUpIds.has(application.id)" @open="$emit('open', $event)" />
        </li>
        <!-- autobyteus-816 (UC-003): then the applications the node refused, which do not open -->
        <li v-for="application in applicationStore.unavailableApplications" :key="`unavailable:${application.id}`" class="border-b border-slate-100 last:border-b-0">
          <MobileUnavailableApplicationRow :application="application" />
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { onMounted, ref } from 'vue';
import MobileScreenBar from '~/components/mobile/common/MobileScreenBar.vue';
import MobileApplicationRow from '~/components/mobile/applications/MobileApplicationRow.vue';
import MobileUnavailableApplicationRow from '~/components/mobile/applications/MobileUnavailableApplicationRow.vue';
import { useLocalization } from '~/composables/useLocalization';
import { useApplicationStore } from '~/stores/applicationStore';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { readApplicationLaunchReadiness } from '~/utils/application/applicationLaunchReadiness';

const props = defineProps<{
  nodeName: string;
  connected: boolean;
  /** In the iPad's right pane (the runs stay on the left): no ←. */
  inPane: boolean;
}>();
defineEmits<{ (event: 'back'): void; (event: 'open', applicationId: string): void; (event: 'open-connection'): void }>();

const { t } = useLocalization();
const applicationStore = useApplicationStore();
const running = useRunningApplicationsStore();
const windowNode = useWindowNodeContextStore();

const listState = ref<'loading' | 'error' | 'ready'>('loading');
/** Applications whose saved setup can't run, read on this opening of the screen only (DS-001), never stored. */
const notSetUpIds = ref<ReadonlySet<string>>(new Set());

/**
 * DS-001: the installed list, then each application the node does not run is read for whether it can run, all at once.
 * A reading that fails marks nothing: opening the application says why.
 */
async function load(): Promise<void> {
  listState.value = applicationStore.hasFetched ? 'ready' : 'loading';
  try {
    await applicationStore.fetchApplications(true);
  } catch {
    listState.value = 'error';
    return;
  }
  listState.value = 'ready';
  const restBaseUrl = windowNode.getBoundEndpoints().rest.replace(/\/+$/, '');
  const readings = await Promise.all(applicationStore.applications
    .filter((application) => !running.stateOf(application.id))
    .map(async (application) => {
      try {
        const reading = await readApplicationLaunchReadiness({ restBaseUrl, applicationId: application.id, appName: application.name, nodeName: props.nodeName, t });
        return reading.isLaunchReady ? null : application.id;
      } catch {
        return null;
      }
    }));
  notSetUpIds.value = new Set(readings.filter((id): id is string => id !== null));
}
onMounted(load);
</script>
