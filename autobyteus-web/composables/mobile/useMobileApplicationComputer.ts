import { computed, shallowRef, watch, type Ref } from 'vue';
import type { ApplicationComputerViewerCall } from '~/components/applications/ApplicationSurface.vue';
import type { MobileApplicationStateId } from '~/composables/mobile/useMobileApplicationOpening';
import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation';
import { useApplicationHostStore, type ApplicationHostLaunchState } from '~/stores/applicationHostStore';
import { useApplicationLinksStore } from '~/stores/applicationLinksStore';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { applicationComputerStreamUrl } from '~/utils/application/applicationHostTransport';
import type { DesktopMode, DesktopTarget } from '~/utils/desktopStreamClient';

/** The open view of one of the application's computers, asked for by its page. */
export type MobileApplicationComputerView = Readonly<{
  viewId: string;
  applicationId: string;
  iframeLaunchId: string;
  /** The viewer's first mode: `control` when the page asked to take over. */
  mode: DesktopMode;
  target: DesktopTarget;
  reply: ApplicationComputerViewerCall['reply'];
}>;

/**
 * The phone's view of an application's computer (autobyteus-986, DS-002, DS-003, DS-006): whether a page's request may
 * open one now, and when it ends. It opens only for the application the user sees, with nothing over it, one at a time;
 * it adds the route entry the viewer stands on, and the view ends when that entry is gone, and in no other way: Back,
 * the page's `close` and a page that is no longer there only remove the entry. The page then hears `closed`.
 */
export function useMobileApplicationComputer(input: {
  currentId: Readonly<Ref<string | null>>;
  launch: Readonly<Ref<ApplicationHostLaunchState | null>>;
  stateId: Readonly<Ref<MobileApplicationStateId>>;
}) {
  const navigation = useMobileNavigation();
  const host = useApplicationHostStore();
  const links = useApplicationLinksStore();
  const running = useRunningApplicationsStore();
  const windowNode = useWindowNodeContextStore();
  const view = shallowRef<MobileApplicationComputerView | null>(null);

  /** Whether that page is the one the application's area shows. */
  const isThePageShown = (page: { applicationId: string; iframeLaunchId: string }): boolean =>
    input.currentId.value === page.applicationId
    && input.launch.value?.iframeLaunchId === page.iframeLaunchId
    && input.stateId.value === 'open';

  const handle = ({ page, request, reply }: ApplicationComputerViewerCall): void => {
    if (request.kind === 'watch') {
      reply({ kind: 'available' });
      return;
    }
    if (request.kind === 'close') {
      const held = view.value;
      if (held?.viewId === request.viewId && held.iframeLaunchId === page.iframeLaunchId) void navigation.closeApplicationComputer();
      return;
    }
    if (view.value || !isThePageShown(page) || !running.isShownAndRunning(page.applicationId) || host.isPageCovered || links.pending) {
      reply({ kind: 'closed', viewId: request.viewId });
      return;
    }
    view.value = {
      viewId: request.viewId,
      applicationId: page.applicationId,
      iframeLaunchId: page.iframeLaunchId,
      mode: request.mode,
      target: {
        kind: 'application-computer',
        streamUrl: applicationComputerStreamUrl(windowNode.getBoundEndpoints(), page.pagePath, request.computerId),
      },
      reply,
    };
    void navigation.openApplicationComputer();
  };

  // The one end: the route entry is gone.
  watch(() => navigation.applicationComputerOpen.value, (open) => {
    if (open) {
      // An entry with no view behind it: a reload with `computer=1`, or the browser's Forward.
      if (!view.value) void navigation.closeApplicationComputer();
      return;
    }
    const ended = view.value;
    if (!ended) return;
    view.value = null;
    ended.reply({ kind: 'closed', viewId: ended.viewId });
  }, { immediate: true });

  // The page behind the view is gone (reload, Stop, the node's restart): the view goes with it.
  watch([input.currentId, () => input.launch.value?.iframeLaunchId, input.stateId], () => {
    if (view.value && !isThePageShown(view.value)) void navigation.closeApplicationComputer();
  });

  return { handle, view: computed(() => view.value) };
}
