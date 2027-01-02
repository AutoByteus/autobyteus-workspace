import { builderPages, isBuilderPage, type BuilderPageId } from '~/utils/builder/builderPages';
import { computed, type ComputedRef } from 'vue';
import { useRoute, type LocationQuery, type RouteLocationRaw } from 'vue-router';
import { useBuilderRunsStore } from '~/stores/builderRunsStore';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import {
  chatRouteRunId,
  isAgentOrgLaunchRoute,
  isAgentOrgRunRoute,
} from '~/services/workspace/workspaceNavigationService';
import { isFeatureAvailableInRuntime } from '~/utils/mobileFeatureGates';

export type ShellPrimaryNavKey =
  | 'chat'
  | 'agents'
  | 'agentTeams'
  | 'agentOrgs'
  | BuilderPageId
  | 'applications'
  | 'skills'
  | 'integrations'
  | 'memory'
  | 'nodes'
  | 'projects';

export interface ShellPrimaryNavItem {
  key: ShellPrimaryNavKey;
  labelKey: string;
  icon: string;
}

export const SHELL_NODES_NETWORK_ICON = 'autobyteus:nodes-network';

const allShellPrimaryNavItems: readonly ShellPrimaryNavItem[] = [
  { key: 'chat', labelKey: 'shell.navigation.chat', icon: 'heroicons:chat-bubble-left-right' },
  { key: 'agents', labelKey: 'shell.navigation.agents', icon: 'heroicons:users' },
  { key: 'agentTeams', labelKey: 'shell.navigation.agentTeams', icon: 'heroicons:user-group' },
  { key: 'agentOrgs', labelKey: 'shell.navigation.agentOrgs', icon: 'heroicons:building-office-2' },
  { key: 'agentBuilder', labelKey: 'shell.navigation.agentBuilder', icon: 'heroicons:wrench-screwdriver' },
  { key: 'applications', labelKey: 'shell.navigation.applications', icon: 'heroicons:squares-2x2' },
  { key: 'appBuilder', labelKey: 'shell.navigation.appBuilder', icon: 'heroicons:squares-plus' },
  { key: 'projects', labelKey: 'shell.navigation.projects', icon: 'heroicons:briefcase' },
  { key: 'skills', labelKey: 'shell.navigation.skills', icon: 'heroicons:sparkles' },
  { key: 'memory', labelKey: 'shell.navigation.memory', icon: 'ph:brain' },
  { key: 'nodes', labelKey: 'shell.navigation.nodes', icon: SHELL_NODES_NETWORK_ICON },
  { key: 'integrations', labelKey: 'shell.navigation.integrations', icon: 'heroicons:puzzle-piece' },
];

export function resolveShellPrimaryRoute(key: ShellPrimaryNavKey): RouteLocationRaw {
  switch (key) {
    case 'chat':
      return '/chat';
    case 'agents':
      return { path: '/agents', query: { view: 'list' } };
    case 'agentTeams':
      return { path: '/agent-teams', query: { view: 'team-list' } };
    case 'agentOrgs':
      return { path: '/agent-orgs', query: { view: 'org-list' } };
    case 'agentBuilder':
    case 'appBuilder':
      return builderPages[key].route;
    case 'applications':
      return '/applications';
    case 'skills':
      return '/skills';
    case 'integrations':
      return '/integrations';
    case 'memory':
      return '/memory';
    case 'nodes':
      return '/nodes';
    case 'projects':
      return '/projects';
  }
}

export interface ShellRouteLocation {
  path: string;
  query: LocationQuery;
}

export function isShellPrimaryRouteActive(key: ShellPrimaryNavKey, { path, query }: ShellRouteLocation): boolean {
  switch (key) {
    case 'chat':
      // Chat means New chat: an open run (`/chat?id=…`) lights Workspaces instead.
      return path.startsWith('/chat') && chatRouteRunId(query) === null;
    case 'agents':
      return path.startsWith('/agents');
    case 'agentTeams':
      return path.startsWith('/agent-teams');
    case 'agentOrgs':
      return path.startsWith('/agent-orgs');
    case 'agentBuilder':
    case 'appBuilder':
      // Its main page: an open conversation of it lights its row, as a run does under Workspaces.
      return path.startsWith(builderPages[key].route);
    case 'applications':
      return path.startsWith('/applications');
    case 'skills':
      return path.startsWith('/skills');
    case 'integrations':
      return path.startsWith('/integrations');
    case 'memory':
      return path.startsWith('/memory');
    case 'nodes':
      return path.startsWith('/nodes');
    case 'projects':
      return path.startsWith('/projects');
  }
}

export function useShellPrimaryNavigation(): {
  primaryNavItems: ComputedRef<readonly ShellPrimaryNavItem[]>;
  resolvePrimaryRoute: (key: ShellPrimaryNavKey) => RouteLocationRaw;
  isPrimaryNavActive: (key: ShellPrimaryNavKey) => boolean;
  isWorkspacesActive: ComputedRef<boolean>;
  builderPage: ComputedRef<BuilderPageId | null>;
  builderRunId: ComputedRef<string | null>;
} {
  const route = useRoute();
  const agentContextsStore = useAgentContextsStore();
  const selectionStore = useAgentSelectionStore();
  const builderRuns = useBuilderRunsStore();

  /** The Agent or Team run the center shows: a registered Agent run on `/chat`, a selected Team run on `/workspace`. */
  const shownRunId = computed<string | null>(() => {
    if (route.path.startsWith('/chat')) {
      const runId = chatRouteRunId(route.query);
      return runId && agentContextsStore.getRun(runId) ? runId : null;
    }
    if (!route.path.startsWith('/workspace') || isAgentOrgLaunchRoute(route.query) || isAgentOrgRunRoute(route.query)) return null;
    return selectionStore.selectedType === 'team' ? selectionStore.selectedRunId || null : null;
  });

  const builderPage = computed(() => shownRunId.value ? builderRuns.pageOf(shownRunId.value) : null);
  const builderRunId = computed(() => builderPage.value ? shownRunId.value : null);

  // Workspaces is lit while the center shows one of its runs (DEC-005): an Agent, Team or Org run. Not New chat, the Org
  // launch page, an empty `/workspace`, a run that is still opening, or a conversation of the Agent Builder.
  const isWorkspacesActive = computed(() => {
    if (route.path.startsWith('/workspace') && !isAgentOrgLaunchRoute(route.query) && isAgentOrgRunRoute(route.query)) return true;
    return Boolean(shownRunId.value) && !builderRunId.value;
  });

  const primaryNavItems = computed(() => {
    return allShellPrimaryNavItems.filter((item) => {
      if (item.key === 'nodes' || item.key === 'integrations') {
        // Node administration (Integrations holds tokens, as the Settings card did): not in the mobile runtime.
        return isFeatureAvailableInRuntime('desktopSettings');
      }
      if (item.key === 'projects') {
        return isFeatureAvailableInRuntime('projects');
      }
      if (isBuilderPage(item.key)) {
        return isFeatureAvailableInRuntime(item.key);
      }
      return true;
    });
  });

  return {
    primaryNavItems,
    resolvePrimaryRoute: resolveShellPrimaryRoute,
    isPrimaryNavActive: (key: ShellPrimaryNavKey) => isShellPrimaryRouteActive(key, route),
    isWorkspacesActive,
    builderPage,
    builderRunId,
  };
}
