import { ref, computed, onBeforeUnmount, watch } from 'vue';
import { useBrowserShellStore } from '~/stores/browserShellStore';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { builderPages } from '~/utils/builder/builderPages';
import { useBuilderPageStore } from '~/stores/builderPageStore';
import { isFeatureAvailableInRuntime } from '~/utils/mobileFeatureGates';
import {
  getWorkspaceToolOrder,
  type WorkspaceToolName,
} from '~/utils/layout/workspaceSurfaceOrder';

export type TabName = WorkspaceToolName;

interface RightSideTabDefinition {
  name: TabName
  label: string
  /** Stays in sight while the others scroll. */
  pinned?: boolean
  ariaLabel?: string
  requires: 'any' | 'messages'
}

// Global state
const activeTab = ref<TabName>('terminal');

/*
 * Contextual default tab (D-17, AR-010): Team members for a collaboration scope, Activity for a
 * standalone run. It is applied when a tabs host mounts or the scope changes, and only when the
 * scope differs from the last one it was applied for, so reopening the same run keeps its tab.
 * A tab chosen explicitly (strip or tab bar) while no host is mounted wins at the next mount. A tab chosen while no run is
 * shown yet (the scope key is null: an open has started and its target has not arrived, or nothing is open) stays when
 * the next scope arrives: that scope's default does not take it back (autobyteus-685 REQ-H1). A tab chosen while a run
 * is shown is an ordinary choice: the next different scope gets its default.
 */
const lastAppliedScopeKey = ref<string | null | undefined>(undefined);
const pendingExplicitTab = ref<TabName | null>(null);
/** The user chose a tab while no run was shown: it holds for the next scope that arrives (REQ-H1). */
let pickHeldForNextScope = false;
let mountedTabHosts = 0;
/** The scope of the Agent Builder's page, which opens on its own tab each time (autobyteus-927). */
const BUILDER_PAGE_SCOPE = 'agent-builder';

export function useRightSideTabs() {
  const browserShellStore = useBrowserShellStore();
  const activeContextStore = useActiveContextStore();
  const { t, resolvedLocale } = useLocalization();
  const builderPage = useBuilderPageStore();
  const messages = computed(() => {
    // On the Agent Builder's page there is no conversation yet, whatever was open before.
    if (builderPage.state !== 'closed') return null;
    const target = activeContextStore.activeWorkspaceTarget;
    return target && 'collaborationMessages' in target ? target.collaborationMessages : null;
  });

  const tabLabels = computed<Record<TabName, string>>(() => {
    resolvedLocale.value;

    return {
      builder: t('agentBuilder.tab'),
      apps: t('appBuilder.tab'),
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
      computers: t('shell.rightTabs.computers'),
    };
  });

  const allTabs = computed<RightSideTabDefinition[]>(() => {
    // Projects is on desktop only; the mobile runtime has no Projects (mobileFeatureGates).
    return getWorkspaceToolOrder({
      includeBuilder: builderPage.state === 'ready' && builderPage.page === 'agentBuilder',
      includeApps: builderPage.state === 'ready' && builderPage.page === 'appBuilder',
      includeProjects: isFeatureAvailableInRuntime('projects'),
    }).map((name) => ({
      name,
      pinned: name === 'builder' || name === 'apps',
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
    if (builderPage.state !== 'closed') return builderPage.state === 'ready' ? BUILDER_PAGE_SCOPE : null;
    const target = activeContextStore.activeWorkspaceTarget;
    if (messages.value?.rootKind === 'agent') return `standalone:${messages.value.rootRunId}`;
    if (messages.value) return `${messages.value.rootKind}:${messages.value.rootRunId}`;
    return target?.kind === 'standalone_agent' ? `standalone:${target.context.state.runId}` : null;
  });

  /** A user's tab choice (strip or tab bar); it is not overridden by a contextual default. */
  const selectTabExplicitly = (tab: TabName) => {
    activeTab.value = tab;
    pickHeldForNextScope = contextualScopeKey.value === null;
    if (mountedTabHosts === 0) {
      pendingExplicitTab.value = tab;
    } else {
      lastAppliedScopeKey.value = contextualScopeKey.value;
    }
  };

  const applyContextualDefault = () => {
    const scopeKey = contextualScopeKey.value;
    if (pendingExplicitTab.value) {
      activeTab.value = pendingExplicitTab.value;
      pendingExplicitTab.value = null;
      lastAppliedScopeKey.value = scopeKey;
      // Applied for a scope already shown: it is not held for the next one.
      if (scopeKey !== null) pickHeldForNextScope = false;
      return;
    }
    if (scopeKey === lastAppliedScopeKey.value) return;
    lastAppliedScopeKey.value = scopeKey;
    if (!scopeKey) return;
    // The Agent Builder's page; a tab chosen while no run was shown still waits for a run.
    if (scopeKey === BUILDER_PAGE_SCOPE) { activeTab.value = builderPages[builderPage.page].tools; return; }
    // A tab chosen while no run was shown stays for this scope (REQ-H1).
    if (pickHeldForNextScope) { pickHeldForNextScope = false; return; }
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
