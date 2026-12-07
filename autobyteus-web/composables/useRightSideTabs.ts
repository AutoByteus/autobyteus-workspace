import { ref, computed, onBeforeUnmount, watch } from 'vue';
import { useBrowserShellStore } from '~/stores/browserShellStore';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { isFeatureAvailableInRuntime } from '~/utils/mobileFeatureGates';
import {
  getWorkspaceToolOrder,
  type WorkspaceToolName,
} from '~/utils/layout/workspaceSurfaceOrder';

export type TabName = WorkspaceToolName;

interface RightSideTabDefinition {
  name: TabName
  label: string
  ariaLabel?: string
  requires: 'any' | 'messages'
}

// Global state
const activeTab = ref<TabName>('terminal');

/*
 * Contextual default tab (D-17, AR-010): Team members for a collaboration scope, Activity for a
 * standalone run. It is applied when a tabs host mounts or the scope changes, and only when the
 * scope differs from the last one it was applied for, so reopening the same run keeps its tab.
 * A tab chosen explicitly (strip or tab bar) while no host is mounted wins at the next mount. A tab chosen while an open is
 * in progress belongs to that open: its scope, when it arrives, does not take the tab back (autobyteus-685 REQ-H1).
 * An open is a run-tree selection: it begins with a new intent token (`agentSelectionStore.beginSelectionIntent`) and is
 * settled once its scope is shown. Its token does not mark its end: the open's route push clears it in
 * `onBeforeRouteUpdate` (`useWorkspaceRouteSelection`) before the scope arrives, and an open that pushes no route never
 * clears it. So the open settles at the first scope shown after it began: a scope key applied (a `null` key, no target
 * yet, is not a scope), or another run shown in the same scope (another member of the Org already shown). Once it has
 * settled, a pick is an ordinary one, and the next different scope gets its default. The scope of a picked open keeps
 * the pick when it comes back; another scope releases it and gets its default.
 */
const lastAppliedScopeKey = ref<string | null | undefined>(undefined);
const pendingExplicitTab = ref<TabName | null>(null);
/** The open in progress (the token it began with) until it settles: its scope shown. */
let openInProgress: symbol | null = null;
/** The open in progress when the user last chose a tab; null when none was. */
let explicitTabOpen: symbol | null = null;
/** The scope of the open the user chose a tab during, once it arrived: the pick holds for it until another applies. */
let pickedScopeKey: string | null = null;
let mountedTabHosts = 0;

export function useRightSideTabs() {
  const browserShellStore = useBrowserShellStore();
  const activeContextStore = useActiveContextStore();
  const selectionStore = useAgentSelectionStore();
  const { t, resolvedLocale } = useLocalization();
  const messages = computed(() => {
    const target = activeContextStore.activeWorkspaceTarget;
    return target && 'collaborationMessages' in target ? target.collaborationMessages : null;
  });

  const tabLabels = computed<Record<TabName, string>>(() => {
    resolvedLocale.value;

    return {
      projects: t('shell.rightTabs.projects'),
      files: t('shell.rightTabs.files'),
      // A standalone run has no team: its tab is its agent's messages (autobyteus-565 DEC-003).
      teamMembers: messages.value?.rootKind === 'agent_org'
        ? t('shell.rightTabs.org')
        : messages.value?.rootKind === 'agent' ? t('shell.rightTabs.messages') : t('shell.rightTabs.team'),
      terminal: t('shell.rightTabs.terminal'),
      progress: t('shell.rightTabs.activity'),
      usage: t('shell.rightTabs.usage'),
      artifacts: t('shell.rightTabs.artifacts'),
      browser: t('shell.rightTabs.browser'),
      vnc: t('shell.rightTabs.vncViewer'),
    };
  });

  const allTabs = computed<RightSideTabDefinition[]>(() => {
    // Projects is on desktop only; the mobile runtime has no Projects (mobileFeatureGates).
    return getWorkspaceToolOrder({ includeProjects: isFeatureAvailableInRuntime('projects') }).map((name) => ({
      name,
      label: tabLabels.value[name],
      ariaLabel: name === 'teamMembers' && messages.value?.rootKind === 'agent_org'
        ? t('shell.rightTabs.agentOrg')
        : undefined,
      requires: name === 'teamMembers' ? 'messages' : 'any',
    }));
  });

  const visibleTabs = computed(() => {
    return allTabs.value.filter(tab => {
      if (tab.name === 'browser' && !browserShellStore.browserAvailable) return false;
      if (tab.requires === 'any') return true;
      return tab.requires === 'messages' && Boolean(messages.value);
    });
  });

  const setActiveTab = (tab: TabName) => {
    activeTab.value = tab;
  };

  /**
   * The Team's or Org's collaboration scope key; else `standalone:<runId>` for a standalone run, or a run it delegated
   * selected under it (its Messages tab is the run's, autobyteus-565: it no longer implies a collaboration scope); else null.
   */
  const contextualScopeKey = computed<string | null>(() => {
    const target = activeContextStore.activeWorkspaceTarget;
    if (messages.value?.rootKind === 'agent') return `standalone:${messages.value.rootRunId}`;
    if (messages.value) return `${messages.value.rootKind}:${messages.value.rootRunId}`;
    return target?.kind === 'standalone_agent' ? `standalone:${target.context.state.runId}` : null;
  });

  /** A user's tab choice (strip or tab bar); it is not overridden by a contextual default. */
  const selectTabExplicitly = (tab: TabName) => {
    activeTab.value = tab;
    explicitTabOpen = openInProgress;
    pickedScopeKey = null;
    if (mountedTabHosts === 0) {
      pendingExplicitTab.value = tab;
    } else {
      lastAppliedScopeKey.value = contextualScopeKey.value;
    }
  };

  /** A new token begins an open. A cleared token changes nothing: an open ends when it settles (see the module comment). */
  const followOpen = (intent: symbol | null) => {
    if (intent && intent !== openInProgress) openInProgress = intent;
  };

  /** The open in progress settles at its scope; whether the user chose a tab during it (that choice then stands). */
  const settleOpen = (scopeKey: string): boolean => {
    if (openInProgress === null) return false;
    const picked = explicitTabOpen === openInProgress;
    openInProgress = null;
    if (picked) pickedScopeKey = scopeKey;
    return picked;
  };

  /** The run shown in the current scope; null while no scope is shown. */
  const shownRunKey = computed<string | null>(() => {
    const scopeKey = contextualScopeKey.value;
    const runId = activeContextStore.activeWorkspaceTarget?.context?.state?.runId ?? null;
    return scopeKey && runId ? `${scopeKey}|${runId}` : null;
  });

  /** Another run shown in the same scope (another member of the Org shown): an open in progress settles there. */
  const followShownRun = (runKey: string | null) => {
    const scopeKey = contextualScopeKey.value;
    if (runKey !== null && scopeKey !== null && scopeKey === lastAppliedScopeKey.value) settleOpen(scopeKey);
  };

  const applyContextualDefault = () => {
    const scopeKey = contextualScopeKey.value;
    if (pendingExplicitTab.value) {
      activeTab.value = pendingExplicitTab.value;
      pendingExplicitTab.value = null;
      lastAppliedScopeKey.value = scopeKey;
      return;
    }
    if (scopeKey === lastAppliedScopeKey.value) return;
    lastAppliedScopeKey.value = scopeKey;
    // No target yet (a null key): not a scope. It neither settles an open nor changes the tab.
    if (scopeKey === null) return;
    // The first scope since the open began is the open's own: it settles, and a tab chosen during it stands (REQ-H1).
    if (settleOpen(scopeKey)) return;
    if (scopeKey === pickedScopeKey) return;
    // Another scope: the pick is released, and that scope gets its default.
    explicitTabOpen = null;
    pickedScopeKey = null;
    // Projects is not tied to a conversation scope: opening a worker from it keeps it (REQ-009).
    if (activeTab.value === 'projects') return;
    // A Team or an Org opens on its members' messages; a standalone run on its Activity (autobyteus-565).
    activeTab.value = messages.value && messages.value.rootKind !== 'agent' ? 'teamMembers' : 'progress';
  };

  /**
   * Registers the calling component as a mounted tabs host: applies the contextual default now
   * (consuming a pending explicit choice) and whenever the scope changes.
   */
  const useContextualDefaultTab = () => {
    applyContextualDefault();
    mountedTabHosts += 1;
    // Before the scope watcher: an open's token is seen before the scope that open brings (see the module comment).
    watch(() => selectionStore.selectionIntent, followOpen, { immediate: true, flush: 'sync' });
    watch(contextualScopeKey, applyContextualDefault);
    watch(shownRunKey, followShownRun);
    onBeforeUnmount(() => { mountedTabHosts -= 1; });
  };

  return {
    activeTab,
    visibleTabs,
    setActiveTab,
    selectTabExplicitly,
    contextualScopeKey,
    useContextualDefaultTab,
    allTabs // Exporting allTabs if needed for icons mapping
  };
}
