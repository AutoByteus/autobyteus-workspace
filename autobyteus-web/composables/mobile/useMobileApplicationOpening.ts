import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { ApplicationSurfaceLaunchState } from '~/components/applications/ApplicationSurface.vue';
import { useApplicationRefusalReason } from '~/composables/useApplicationRefusalReason';
import { useLocalization } from '~/composables/useLocalization';
import { useApplicationHostStore } from '~/stores/applicationHostStore';
import { useApplicationStore } from '~/stores/applicationStore';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { applicationSetupFixPlace, readApplicationLaunchReadiness } from '~/utils/application/applicationLaunchReadiness';

/** What the phone itself says about the application, before or instead of its page's launch. */
type PhoneState =
  | { kind: 'checking' }
  | { kind: 'not_set_up'; text: string; place: 'phone' | 'computer' }
  | { kind: 'read_failed'; reason: string }
  | { kind: 'restarted' }
  | { kind: 'stopped' };

/** A state the application's area shows: busy, or a stopped or failed state with its buttons in order. */
export type MobileApplicationStateView =
  | { kind: 'busy'; label: string }
  | {
    kind: 'message';
    id: 'not_set_up' | 'start_failed' | 'open_failed' | 'restarted' | 'stopped';
    title: string;
    text: string;
    actions: ReadonlyArray<'configure' | 'try-again'>;
  };

export type MobileApplicationStateId = 'none' | 'busy' | 'open' | Extract<MobileApplicationStateView, { kind: 'message' }>['id'];

const errorText = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/**
 * The phone's application sequence (autobyteus-781, `MobileApplicationHost`'s; DS-002, DS-005, DS-008, DS-009): open an
 * application (one kept page at a time; a not-running one is read for whether it can run, and started only when it can),
 * the state its area shows, and the reaction to the node's restart and to a stop on the computer. Entering, kept pages and
 * reloads are `applicationHostStore`'s; the page's launch is `ApplicationSurface`'s, read through `surfaceState`.
 */
export function useMobileApplicationOpening(input: {
  nodeName: () => string;
  surfaceState: () => ApplicationSurfaceLaunchState | null;
  retryPage: () => void;
}) {
  const { t } = useLocalization();
  const refusalReason = useApplicationRefusalReason();
  const route = useRoute();
  const host = useApplicationHostStore();
  const running = useRunningApplicationsStore();
  const applicationStore = useApplicationStore();
  const windowNode = useWindowNodeContextStore();

  /** The application this phone holds: the one shown, or last shown with its page kept. */
  const currentId = ref<string | null>(null);
  const phoneState = ref<PhoneState | null>(null);
  /** This launch starts the application ("Starting…" until its page is there, no "Opening…" after it). */
  const starting = ref(false);
  let openToken = 0;

  const launch = computed(() => (currentId.value ? host.launches[currentId.value] ?? null : null));
  const application = computed(() => {
    const id = currentId.value;
    if (!id) return null;
    return applicationStore.getCatalogEntryById(id) ?? applicationStore.unavailableApplications.find(app => app.id === id);
  });
  const appEntry = computed(() => {
    const app = application.value;
    return { name: app?.name ?? '', iconAssetPath: app && 'iconAssetPath' in app ? app.iconAssetPath : null };
  });

  const enter = (id: string): void => host.enter(id, route.fullPath);

  /** Opens an application: DS-008 (another kept page is dropped), then its kept page, Enter, or DS-009 first. */
  const open = async (id: string, retry = false): Promise<void> => {
    const token = ++openToken;
    for (const other of host.keptApplicationIds) if (other !== id) host.closePage(other);
    currentId.value = id;
    phoneState.value = null;
    const status = host.launches[id]?.status;
    if (status === 'ready' || status === 'preparing') {
      if (status === 'ready' && input.surfaceState()?.state === 'failed') input.retryPage();
      enter(id);
      return;
    }
    if (running.stateOf(id) === 'RUNNING') {
      starting.value = false;
      enter(id);
      return;
    }
    starting.value = true;
    phoneState.value = { kind: 'checking' };
    try {
      await applicationStore.fetchApplications(retry);
      if (token !== openToken) return;
      const app = application.value;
      if (app && 'refusal' in app) {
        phoneState.value = { kind: 'read_failed', reason: refusalReason(app.refusal) };
        return;
      }
      const reading = await readApplicationLaunchReadiness({
        restBaseUrl: windowNode.getBoundEndpoints().rest.replace(/\/+$/, ''),
        applicationId: id,
        appName: appEntry.value.name,
        nodeName: input.nodeName(),
        t,
      });
      if (token !== openToken) return;
      if (!reading.isLaunchReady) {
        const place = applicationSetupFixPlace(reading);
        phoneState.value = {
          kind: 'not_set_up',
          place,
          text: place === 'computer' ? 'Finish setting it up in AutoByteus on your computer.' : reading.blockingReason ?? '',
        };
        return;
      }
      phoneState.value = null;
      enter(id);
    } catch (cause) {
      if (token === openToken) phoneState.value = { kind: 'read_failed', reason: errorText(cause) };
    }
  };

  /** Whether the held application is there or on its way (a route naming it again shows it as it is). */
  const isLive = (): boolean => {
    if (phoneState.value) return phoneState.value.kind === 'checking';
    const status = launch.value?.status;
    return status === 'preparing' || (status === 'ready' && input.surfaceState()?.state !== 'failed');
  };

  /** Reload page (DEC-013): a new page of the running application. */
  const reload = (): void => {
    if (!currentId.value) return;
    starting.value = false;
    host.reloadPage(currentId.value);
  };

  /** Try again: a page that failed loads again; anything else opens the application again (and starts it). */
  const tryAgain = (): void => {
    if (!currentId.value) return;
    if (!phoneState.value && launch.value?.status === 'ready' && input.surfaceState()?.state === 'failed') {
      input.retryPage();
      return;
    }
    void open(currentId.value, true);
  };

  // DS-005 (a): the node restarted; its pages are gone. The kept page closes and the area says so.
  watch(() => running.nodeRestarts, () => {
    const id = currentId.value;
    const status = id ? host.launches[id]?.status : undefined;
    if (!id || !status || status === 'preparing') return;
    openToken += 1;
    phoneState.value = { kind: 'restarted' };
    host.closePage(id);
  });
  // DS-005 (b): stopped on the computer: the running store closed the kept page.
  watch(() => (currentId.value ? Boolean(host.launches[currentId.value]) : null), (kept, wasKept) => {
    const id = currentId.value;
    if (id && wasKept === true && kept === false && !phoneState.value && running.stoppedApplicationIds.includes(id)) {
      phoneState.value = { kind: 'stopped' };
    }
  });

  const busy = (): MobileApplicationStateView => ({ kind: 'busy', label: `${starting.value ? 'Starting' : 'Opening'} ${appEntry.value.name}…` });
  const message = (id: Extract<MobileApplicationStateView, { kind: 'message' }>['id'], title: string, text: string, buttons: Array<'configure' | 'try-again'>): MobileApplicationStateView =>
    ({ kind: 'message', id, title, text, actions: buttons });

  /** The state over the page area, or null while the page is there. */
  const stateView = computed<MobileApplicationStateView | null>(() => {
    if (!currentId.value) return null;
    const name = appEntry.value.name;
    const state = phoneState.value;
    if (state?.kind === 'checking') return { kind: 'busy', label: `Opening ${name}…` };
    if (state?.kind === 'not_set_up') {
      return message('not_set_up', `${name} isn’t set up yet`, state.text, state.place === 'phone' ? ['configure'] : ['try-again']);
    }
    if (state?.kind === 'read_failed') return message('open_failed', `Couldn’t open ${name}`, state.reason, ['try-again']);
    if (state?.kind === 'restarted') return message('restarted', `${input.nodeName()} restarted`, `${name} stopped.`, ['try-again']);
    if (state?.kind === 'stopped') return message('stopped', `${name} was stopped`, 'Stopped from your computer.', ['try-again']);
    const status = launch.value?.status;
    if (status === 'failed') {
      return message('start_failed', `Couldn’t start ${name}`, launch.value?.lastError ?? '', ['configure', 'try-again']);
    }
    if (status !== 'ready') return busy();
    const surface = input.surfaceState();
    if (surface?.state === 'failed') return message('open_failed', `Couldn’t open ${name}`, surface.reason ?? '', ['try-again']);
    return surface?.state === 'bootstrapped' ? null : busy();
  });

  const stateId = computed<MobileApplicationStateId>(() => {
    if (!currentId.value) return 'none';
    const view = stateView.value;
    if (!view) return 'open';
    return view.kind === 'busy' ? 'busy' : view.id;
  });

  return { currentId, launch, appEntry, stateView, stateId, open, isLive, reload, tryAgain };
}
