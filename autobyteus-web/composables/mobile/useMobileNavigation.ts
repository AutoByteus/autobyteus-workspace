import { computed } from 'vue';
import { useRoute, useRouter, type LocationQuery, type LocationQueryRaw, type Router } from 'vue-router';
import { NODE_DESKTOP_TARGET, type NodeDesktopTarget } from '~/utils/desktopStreamClient';

/**
 * The phone's screens (UIS-001…UIS-010); the run list is the entry without a `screen` key. `applications`: the node's
 * installed applications; `app`: one open application, its ID in `app` (autobyteus-781); `accounts`: the node's
 * provider accounts (autobyteus-902).
 */
export type MobileScreen = 'list' | 'run' | 'artifacts' | 'files' | 'messages' | 'activity' | 'desktop' | 'settings' | 'new' | 'applications' | 'app' | 'accounts';
/** `settings`: the open run's runtime and model (autobyteus-458). */
export type MobileView = 'artifacts' | 'files' | 'messages' | 'activity' | 'desktop' | 'settings';

const SCREENS: readonly MobileScreen[] = ['run', 'artifacts', 'files', 'messages', 'activity', 'desktop', 'settings', 'new', 'applications', 'app', 'accounts'];
/** `full=1`: the desktop viewer's in-page full screen (Computers, or an application's computer), its own entry, so Back leaves full screen first. */
/** `activityItem`: an Activity row's details (autobyteus-590 D-6), its activity id. */
/** `app`, `configure=1`: the open application and its Configure, an entry above it (autobyteus-781). */
/** `computer=1`: the viewer of one of the open application's computers, an entry above it (autobyteus-986). */
/** `computerId`, `nodeDesktop=1`: a viewer on the Computers screen (`screen=desktop`, itself the list): a computer's, or the node desktop's (autobyteus-996). */
const SCREEN_KEYS = ['screen', 'file', 'workspace', 'nodeFile', 'contextFile', 'contextFileName', 'reference', 'message', 'full', 'activityItem', 'app', 'configure', 'computer', 'computerId', 'nodeDesktop'] as const;
/** The Org route keys, built only by `agentOrgRouteQuery`; `activeWorkspaceTarget` resolves the open Org from them. */
const ORG_KEYS = ['rootSubjectKind', 'definitionId', 'orgRunId', 'mode', 'memberAddress', 'agentRunId'] as const;
/**
 * The open subject's keys: an Org's keys, or `row`, the run list row of an open agent run or Team subject
 * (`MobileRunTreeRow.key`, `mobileRunListRows`, autobyteus-435 DS-006), which a reload or Android's restore reopens.
 */
const SUBJECT_KEYS = [...ORG_KEYS, 'row'] as const;

/**
 * The walks back that are under way, per router: from an application's computer viewer, and from a viewer of the
 * Computers screen to its list. Every caller waits for the same one, so a second call cannot step back twice.
 */
const closingComputer = new WeakMap<Router, Promise<void>>();
const returningToComputers = new WeakMap<Router, Promise<void>>();
const sharedWalk = (walks: WeakMap<Router, Promise<void>>, router: Router, start: () => Promise<void>): Promise<void> => {
  let walk = walks.get(router);
  if (!walk) {
    walk = start().finally(() => walks.delete(router));
    walks.set(router, walk);
  }
  return walk;
};

const one = (value: LocationQuery[string] | undefined): string => String(Array.isArray(value) ? value[0] ?? '' : value ?? '').trim();
const pick = (query: LocationQuery, keys: readonly string[]): Record<string, string> =>
  Object.fromEntries(keys.flatMap((key) => (one(query[key]) ? [[key, one(query[key])]] : [])));
/** Keys this owner does not write (`unsupported`, `pairing`): kept on the list entry, never carried forward. */
const foreignOf = (query: LocationQuery): LocationQueryRaw => Object.fromEntries(Object.entries(query)
  .filter(([key]) => !(SCREEN_KEYS as readonly string[]).includes(key) && !(SUBJECT_KEYS as readonly string[]).includes(key)));

/** The subject a run screen opens: exactly one of an Org's route keys or a run list row (agent run or Team subject). */
export type MobileRunSubject = { orgQuery: Record<string, string>; rowKey?: never } | { rowKey: string; orgQuery?: never };

/**
 * The phone's screen state (autobyteus-277 DS-004): `/mobile`'s route query, so the system Back key walks
 * file → view → run → list. This is the only writer of that query, for the screen keys and the subject keys. Forward
 * moves push; ← goes back; opening a run first rewrites the list entry with the opened subject's keys (an Org's keys, or
 * the `row` of an agent run or a Team subject), so Back returns to a list where the same subject is still open, and a
 * reload or a restore after process death can reopen it (autobyteus-435 REQ-005).
 */
export function useMobileNavigation() {
  const route = useRoute();
  const router = useRouter();

  const screen = computed<MobileScreen>(() => {
    const value = one(route.query.screen) as MobileScreen;
    return SCREENS.includes(value) ? value : 'list';
  });
  const openFilePath = computed(() => (screen.value === 'files' ? one(route.query.file) || null : null));
  const openFileWorkspaceId = computed(() => (screen.value === 'files' ? one(route.query.workspace) || null : null));
  /** A node file (autobyteus-436): a file on the node's computer opened by its absolute path, read-only. */
  const openNodeFilePath = computed(() => (screen.value === 'files' ? one(route.query.nodeFile) || null : null));
  /** A file attached to a message (autobyteus-450): its node URL path (no credential) and the name it was sent with. */
  const openContextFileEntry = computed(() => {
    const locator = screen.value === 'files' ? one(route.query.contextFile) : '';
    return locator ? { locator, name: one(route.query.contextFileName) || locator.split('/').at(-1) || locator } : null;
  });
  const openReference = computed(() => {
    if (screen.value !== 'messages') return null;
    const messageId = one(route.query.message);
    const referenceId = one(route.query.reference);
    return messageId && referenceId ? { messageId, referenceId } : null;
  });

  /** The Activity row whose details are open (autobyteus-590 D-6), or null. */
  const openCallId = computed(() => screen.value === 'run' ? one(route.query.activityItem) || null : null);
  const openActivityItemId = computed(() => (screen.value === 'activity' ? one(route.query.activityItem) || null : null));

  /** The open application (autobyteus-781), and whether its Configure is open over it. */
  const openApplicationId = computed(() => (screen.value === 'app' ? one(route.query.app) || null : null));
  const applicationConfigureOpen = computed(() => openApplicationId.value !== null && one(route.query.configure) === '1');
  const applicationComputerOpen = computed(() => openApplicationId.value !== null && one(route.query.computer) === '1');
  /** The desktop whose viewer is open on the Computers screen, or null there (its list) and elsewhere. */
  const openDesktopTarget = computed<NodeDesktopTarget | null>(() => {
    if (screen.value !== 'desktop') return null;
    const computerId = one(route.query.computerId);
    if (computerId) return { kind: 'computer', computerId };
    return one(route.query.nodeDesktop) === '1' ? NODE_DESKTOP_TARGET : null;
  });
  /** The desktop viewer in full screen: the Computers view's, or an application's computer's. */
  const desktopFullScreen = computed(() => (screen.value === 'desktop' || applicationComputerOpen.value) && one(route.query.full) === '1');

  /** The run list row the route names (an agent run or a Team subject), or null. */
  const openRowKey = computed(() => one(route.query.row) || null);

  const subjectKeys = (): Record<string, string> => pick(route.query, SUBJECT_KEYS);
  /** Whether this entry has an entry of this app under it (vue-router's history state; a reload or a link has none). */
  const hasEntryBelow = (): boolean => Boolean(router.options.history.state?.back);
  const push = (query: LocationQueryRaw) => router.push({ path: route.path, query });
  /** The open application's entries: itself, and its computer viewer over it. */
  const applicationQuery = (): Record<string, string> => ({ ...subjectKeys(), screen: 'app', app: openApplicationId.value ?? '' });
  const computerQuery = (): Record<string, string> => ({ ...applicationQuery(), computer: '1' });
  /** The Computers screen's entries: its list, and a viewer over it (or over the conversation, from a tool card). */
  const computersQuery = (): Record<string, string> => ({ ...subjectKeys(), screen: 'desktop' });
  const viewerQueryOf = (target: NodeDesktopTarget): Record<string, string> => ({
    ...computersQuery(), ...(target.kind === 'computer' ? { computerId: target.computerId } : { nodeDesktop: '1' }),
  });
  /** The open viewer of the Computers screen, without full screen. */
  const desktopViewerQuery = (): Record<string, string> => (openDesktopTarget.value ? viewerQueryOf(openDesktopTarget.value) : computersQuery());

  /** One step back; a screen entered without an entry under it (a reload, a link) goes to its parent instead. */
  const back = async (): Promise<void> => {
    if (hasEntryBelow()) {
      router.back();
      return;
    }
    const parent: LocationQueryRaw = openFilePath.value || openNodeFilePath.value || openContextFileEntry.value
      ? { ...subjectKeys(), screen: 'files' }
      : desktopFullScreen.value ? (applicationComputerOpen.value ? computerQuery() : desktopViewerQuery())
      : applicationComputerOpen.value ? applicationQuery()
      // A computer's viewer goes to the list; the node desktop's, like the list itself, to the run.
      : openDesktopTarget.value?.kind === 'computer' ? computersQuery()
      : openReference.value ? { ...subjectKeys(), screen: 'messages' }
      : openCallId.value ? { ...subjectKeys(), screen: 'run' }
      : openActivityItemId.value ? { ...subjectKeys(), screen: 'activity' }
      : applicationConfigureOpen.value ? { ...subjectKeys(), screen: 'app', app: openApplicationId.value }
      : screen.value === 'app' ? { ...subjectKeys(), screen: 'applications' }
        : ['run', 'new', 'applications', 'accounts'].includes(screen.value) ? { ...subjectKeys() }
          : screen.value === 'list' ? route.query : { ...subjectKeys(), screen: 'run' };
    await router.replace({ path: route.path, query: parent });
  };

  /**
   * Names another row on the current entry, every other key kept (a draft run promoted to the node's run at its first
   * send, autobyteus-435 DS-006b). Only the current entry: the History API rewrites no other.
   */
  const replaceRowKey = async (rowKey: string): Promise<void> => {
    await router.replace({ path: route.path, query: { ...route.query, row: rowKey } });
  };

  /** Back to the run list in place of this entry (a screen whose subject is gone). */
  const toList = async (): Promise<void> => {
    await router.replace({ path: route.path, query: { ...foreignOf(route.query), ...subjectKeys() } });
  };

  const backThen = (): Promise<void> => new Promise((resolve) => {
    const stop = router.afterEach(() => { stop(); resolve(); });
    router.back();
  });

  /**
   * Opens the run screen of a subject: the current entry (the list) is rewritten with the subject's keys, then the run
   * screen is pushed with them. `replace` (New run's Create run): the New run entry gives way, so Back from the new run
   * returns to the list.
   */
  const openRun = async (input: MobileRunSubject & { replace?: boolean }): Promise<void> => {
    const subject: Record<string, string> = input.orgQuery ?? { row: input.rowKey };
    if (input.replace && screen.value === 'new' && hasEntryBelow()) {
      await backThen();
    } else if (input.replace) {
      await router.replace({ path: route.path, query: { ...subject, screen: 'run' } });
      return;
    }
    await router.replace({ path: route.path, query: { ...foreignOf(route.query), ...subject } });
    await push({ ...subject, screen: 'run' });
  };

  const openView = (view: MobileView) => push({ ...subjectKeys(), screen: view });
  const openNewRun = () => push({ ...subjectKeys(), screen: 'new' });
  /** Full screen is an entry above the desktop viewer; leaving it is `back()`. */
  const openDesktopFullScreen = () => push({ ...(applicationComputerOpen.value ? computerQuery() : desktopViewerQuery()), full: '1' });
  /** A computer's viewer, an entry above the current screen: the Computers list, or the conversation its card is in. */
  const openComputer = (computerId: string) => push(viewerQueryOf({ kind: 'computer', computerId }));
  /** The node desktop's viewer: above the list, or in its place (`replace`: the list had nothing else to offer). */
  const openNodeDesktop = async (input: { replace?: boolean } = {}): Promise<void> => {
    const query = viewerQueryOf(NODE_DESKTOP_TARGET);
    await (input.replace ? router.replace({ path: route.path, query }) : push(query));
  };
  /** Whether the entry below is the Computers list itself (vue-router's history state holds its full path). */
  const listIsBelow = (): boolean => {
    const below = router.options.history.state?.back;
    if (typeof below !== 'string') return false;
    const { query } = router.resolve(below);
    return one(query.screen) === 'desktop' && !one(query.computerId) && !one(query.nodeDesktop) && !one(query.full);
  };
  const leaveDesktopViewer = async (): Promise<void> => {
    if (!openDesktopTarget.value) return;
    // Full screen is an entry of its own over the viewer's: out of both.
    if (desktopFullScreen.value && hasEntryBelow()) await backThen();
    if (listIsBelow()) await backThen();
    else await router.replace({ path: route.path, query: computersQuery() });
  };
  /**
   * From a viewer to the Computers list: back to it when it is the entry below, else in the viewer's place, so the list is
   * never there twice and one ← from it reaches the run. A call while one walks back gets that walk.
   */
  const toComputersList = (): Promise<void> => sharedWalk(returningToComputers, router, leaveDesktopViewer);
  const openFile = (input: { workspaceId: string; path: string }) =>
    push({ ...subjectKeys(), screen: 'files', workspace: input.workspaceId, file: input.path });
  /** Opens a node file by its absolute path on the Files screen (a history entry; Back closes it). */
  const openNodeFile = (input: { path: string }) => push({ ...subjectKeys(), screen: 'files', nodeFile: input.path });
  /** Opens a message's attached file on the Files screen (a history entry; Back returns to the conversation). */
  const openContextFile = (input: { locator: string; name: string }) =>
    push({ ...subjectKeys(), screen: 'files', contextFile: input.locator, contextFileName: input.name });
  const openMessageReference = (input: { messageId: string; referenceId: string }) =>
    push({ ...subjectKeys(), screen: 'messages', message: input.messageId, reference: input.referenceId });
  /** The call opens over the chat; keep its subject and leave the chat mounted. */
  const openCallDetails = (activityId: string) => {
    if (!openCallId.value) return push({ ...subjectKeys(), screen: 'run', activityItem: activityId });
  };
  /** Opens an Activity row's details over the Activity list (a history entry; Back returns to the list). */
  const openActivityItem = (input: { activityId: string }) =>
    push({ ...subjectKeys(), screen: 'activity', activityItem: input.activityId });

  /** The computer viewer is an entry above the application; `closeApplicationComputer()` is its one way out. */
  const openApplicationComputer = () => (openApplicationId.value && !applicationComputerOpen.value
    ? push(computerQuery())
    : Promise.resolve());
  const leaveApplicationComputer = async (): Promise<void> => {
    if (!applicationComputerOpen.value) return;
    // Full screen is an entry of its own over the viewer's: out of both.
    if (desktopFullScreen.value && hasEntryBelow()) await backThen();
    if (hasEntryBelow()) await backThen();
    else await router.replace({ path: route.path, query: applicationQuery() });
  };
  /** Back to the application itself; a call while one walks back gets that walk. */
  const closeApplicationComputer = (): Promise<void> => sharedWalk(closingComputer, router, leaveApplicationComputer);

  /**
   * Applications (autobyteus-781): pushed over the current screen. From an application (the iPad's header button), back
   * to the Applications entry under it, or in its place when it has none (a reload).
   */
  const openApplications = async (): Promise<void> => {
    if (screen.value === 'applications') return;
    if (screen.value !== 'app') {
      await push({ ...subjectKeys(), screen: 'applications' });
      return;
    }
    if (applicationComputerOpen.value) await closeApplicationComputer();
    if (applicationConfigureOpen.value) {
      if (!hasEntryBelow()) {
        await router.replace({ path: route.path, query: { ...subjectKeys(), screen: 'applications' } });
        return;
      }
      await backThen();
    }
    if (hasEntryBelow()) await backThen();
    else await router.replace({ path: route.path, query: { ...subjectKeys(), screen: 'applications' } });
  };
  const openApplication = (applicationId: string) => push({ ...subjectKeys(), screen: 'app', app: applicationId });
  /** Accounts (autobyteus-902): over the current screen, so that from a failed turn's card Back returns to the chat. */
  const openAccounts = () => (screen.value === 'accounts' ? Promise.resolve() : push({ ...subjectKeys(), screen: 'accounts' }));
  /** Configure is an entry above the application; leaving it (← or a Save) is `back()`. */
  const openApplicationConfigure = () => (openApplicationId.value
    ? push({ ...subjectKeys(), screen: 'app', app: openApplicationId.value, configure: '1' })
    : Promise.resolve());

  return {
    screen, openRowKey, openFilePath, openFileWorkspaceId, openNodeFilePath, openContextFileEntry, openReference, desktopFullScreen,
    openDesktopTarget, openActivityItemId, openCallId, openCallDetails, openApplicationId, applicationConfigureOpen, applicationComputerOpen,
    back, toList, replaceRowKey, openRun, openView, openNewRun, openFile, openNodeFile, openContextFile, openMessageReference,
    openDesktopFullScreen, openActivityItem, openApplications, openApplication, openApplicationConfigure, openAccounts,
    openApplicationComputer, closeApplicationComputer, openComputer, openNodeDesktop, toComputersList,
  };
}

/**
 * What a conversation's file open needs from the phone navigation. `useMobileNavigation` reads the route through
 * `inject`, so a component takes it in setup and hands this to code that runs later (autobyteus-427).
 */
export type MobileFileNavigation = Pick<ReturnType<typeof useMobileNavigation>, 'openFile' | 'openNodeFile'>;
