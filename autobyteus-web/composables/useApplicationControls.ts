// autobyteus-749 (DS-001, DS-002): AutoByteus's controls for the application on screen. There is no bar above the
// application any more (the founder: one header, the application's own); the same controls sit in the application's
// navigation row (⋯) and its strip tile. One place decides which items a state offers (spec "Menu Items By State") and
// runs them, so both menus always agree.
import { computed, nextTick, unref, type MaybeRef } from 'vue'
import { useAppLayoutStore } from '~/stores/appLayoutStore'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

export type ApplicationControlAction = 'fullScreen' | 'activity' | 'configure' | 'reload' | 'stop'

/** The state the navigation shows for an application: its dot (or spinner) and the items its menu offers. */
export type ApplicationControlStatus = 'running' | 'starting' | 'failed' | 'stopping'

/** Running offers everything; starting, Agent activity, Configure │ Stop; couldn't start, Agent activity, Configure. */
const ITEMS_BY_STATUS: Readonly<Record<ApplicationControlStatus, readonly ApplicationControlAction[]>> = {
  running: ['fullScreen', 'activity', 'configure', 'reload', 'stop'],
  starting: ['activity', 'configure', 'stop'],
  failed: ['activity', 'configure'],
  stopping: [],
}

/** The status of any application in the navigation: the shown one from this window's page, the others from the node. */
export function useApplicationControlStatus() {
  const host = useApplicationHostStore()
  const running = useRunningApplicationsStore()
  const statusOf = (applicationId: string): ApplicationControlStatus => {
    if (running.stateOf(applicationId) === 'STOPPING' || (host.stopPending && host.stopRequestApplicationId === applicationId)) {
      return 'stopping'
    }
    if (applicationId !== host.shownApplicationId) return 'running'
    const launch = host.launches[applicationId]
    if (launch?.status === 'failed') return 'failed'
    if (launch?.status === 'ready') return 'running'
    return 'starting'
  }
  return { statusOf }
}

/** The application's page gets focus when Full screen starts, so the keyboard stays in the application. */
const focusApplicationPage = (applicationId: string): void => {
  void nextTick(() => {
    document.querySelector<HTMLIFrameElement>(`[data-testid="application-kept-page-${applicationId}"] iframe`)?.focus()
  })
}

export function useApplicationControls(applicationId: MaybeRef<string>) {
  const host = useApplicationHostStore()
  const running = useRunningApplicationsStore()
  const appLayout = useAppLayoutStore()
  const { statusOf } = useApplicationControlStatus()

  const status = computed(() => statusOf(unref(applicationId)))
  const items = computed(() => ITEMS_BY_STATUS[status.value])
  const workingCount = computed(() => running.workingCountOf(unref(applicationId)))

  const run = (action: ApplicationControlAction): void => {
    const id = unref(applicationId)
    if (!items.value.includes(action)) return
    // In a narrow window the controls are in the navigation drawer; it closes so the result is in view.
    appLayout.closeMobileMenu()
    if (action === 'activity' || action === 'configure') host.openSidePanel(action)
    else if (action === 'reload') host.reloadPage(id)
    else if (action === 'stop') host.requestStop(id)
    else void host.enterFullScreen().then((entered) => { if (entered) focusApplicationPage(id) })
  }

  return { status, items, workingCount, run }
}
