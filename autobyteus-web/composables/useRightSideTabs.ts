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
 * An open is a run-tree selection, from the intent token it begins (`agentSelectionStore.beginSelectionIntent`) to the
 * first scope that arrives after it committed. The token does not live that long: the open's route push clears it in
 * `onBeforeRouteUpdate` (`useWorkspaceRouteSelection`) before the route, and so the scope, updates. So the open is tracked
 * here: it begins at a new token, is committed when that token is cleared, and ends when a scope arrives after that. A
 * scope that arrives earlier (none, or an interim view) does not end it. Once the open's scope has applied, that scope
 * coming back keeps the pick; another scope releases it and gets its default.
 */
const lastAppliedScopeKey = ref<string | null | undefined>(undefined);
const pendingExplicitTab = ref<TabName | null>(null);
/** The open in progress (the token it began with) until its scope arrives; whether its token has been cleared since. */
let openInProgress: symbol | null = null;
let openCommitted = false;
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

  /** A new token begins an open; its clearing commits the open in progress. */
  const followOpen = (intent: symbol | null) => {
    if (intent && intent !== openInProgress) { openInProgress = intent; openCommitted = false; }
    else if (!intent && openInProgress) openCommitted = true;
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
    // A scope of the open the user chose a tab during: that choice stands (REQ-H1). The first scope after the open
    // committed is the open's own: the open ends, and the pick holds for that scope.
    if (explicitTabOpen !== null && explicitTabOpen === openInProgress) {
      if (scopeKey !== null && openCommitted) { pickedScopeKey = scopeKey; openInProgress = null; }
      return;
    }
    if (scopeKey !== null && scopeKey === pickedScopeKey) return;
    // Another scope: the pick is released, and that scope gets its default.
    if (scopeKey !== null) { explicitTabOpen = null; pickedScopeKey = null; }
    // Projects is not tied to a conversation scope: opening a worker from it keeps it (REQ-009).
    if (activeTab.value === 'projects') return;
    if (!scopeKey) return;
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
