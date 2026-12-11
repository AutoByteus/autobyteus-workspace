<template>
  <!-- autobyteus-781 implementation self-check only (never committed under pages/): the phone's Applications components
       over the real stores, with the catalog and the running list seeded here and the node's REST answers faked by the
       preview script. -->
  <div>
    <MobileApplicationsScreen v-if="view === 'list'" node-name="Office Mac" :connected="connected" :in-pane="false" />
    <MobileApplicationHost v-else-if="view === 'host'" node-name="Office Mac" :connected="connected" />
    <MobileApplicationConfigure v-else-if="view === 'configure'" application-id="week" app-name="Week Planner" node-name="Office Mac" />
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import MobileApplicationConfigure from '~/components/mobile/applications/MobileApplicationConfigure.vue';
import MobileApplicationHost from '~/components/mobile/applications/MobileApplicationHost.vue';
import MobileApplicationsScreen from '~/components/mobile/applications/MobileApplicationsScreen.vue';
import { useApplicationLinksStore } from '~/stores/applicationLinksStore';
import { useApplicationStore } from '~/stores/applicationStore';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';

definePageMeta({ layout: false });

const route = useRoute();
const view = String(route.query.view ?? 'list');
const scenario = String(route.query.scenario ?? '');
const connected = scenario !== 'offline';

const APPS = [
  { id: 'atlas', packageId: 'p', name: 'Atlas Notebook', description: 'Notes that write themselves from your meetings, with action items and owners.', iconAssetPath: null },
  { id: 'signal', packageId: 'p', name: 'Signal Desk', description: 'Finds leads on Reddit and X and drafts the first reply for you to check.', iconAssetPath: null },
  { id: 'tide', packageId: 'p', name: 'Tide Planner', description: 'Plans the week.', iconAssetPath: null },
  { id: 'vault', packageId: 'p', name: 'Proofline', description: 'Checks a document against its sources.', iconAssetPath: null },
  { id: 'week', packageId: 'p', name: 'Week Planner', description: 'Your week, planned by your own agents.', iconAssetPath: null },
];

const applicationStore = useApplicationStore();
const running = useRunningApplicationsStore();
const links = useApplicationLinksStore();
applicationStore.applications = scenario === 'empty' ? [] : APPS;
applicationStore.hasFetched = scenario !== 'loading';
applicationStore.fetchApplications = async () => {
  if (scenario === 'loading') return await new Promise(() => undefined);
  if (scenario === 'offline') throw new Error('offline');
  return applicationStore.applications;
};
const feed = (ids: string[], stopped: string[] = [], nodeInstanceId = 'node-1') => running.applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: { applications: ids.map((applicationId) => ({ applicationId, state: 'RUNNING' as const, workingAgentCount: applicationId === 'atlas' ? 2 : 0, agentActivityRevision: 0 })), stoppedApplicationIds: stopped, nodeInstanceId },
});
feed(['atlas']);

(window as unknown as Record<string, unknown>).__phonePreview = {
  restart: () => feed(['atlas'], [], 'node-2'),
  stop: () => feed([], ['atlas'], 'node-2'),
  link: (applicationId: string) => { links.pending = { applicationId, url: 'https://docs.example.com/guide/getting-started', shownAt: Date.now() } as never; },
};
</script>
