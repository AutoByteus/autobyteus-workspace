import { beforeEach, describe, expect, it, vi } from 'vitest';

const { runtime } = vi.hoisted(() => ({
  runtime: { mobile: false },
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/agents', query: {} }),
}));

vi.mock('~/utils/remoteAccess/mobileRuntime', () => ({
  isMobileRemoteAccessRuntime: () => runtime.mobile,
  stripMobileRuntimePrefix: (path: string) => path.replace(/^\/mobile/, '') || '/',
}));

import {
  isShellPrimaryRouteActive,
  resolveShellPrimaryRoute,
  useShellPrimaryNavigation,
} from '../useShellPrimaryNavigation';

const navKeys = () => useShellPrimaryNavigation().primaryNavItems.value.map((item) => item.key);

describe('useShellPrimaryNavigation', () => {
  beforeEach(() => {
    runtime.mobile = false;
  });

  // projects-always-on (AC-001) and autobyteus-774 (REQ-001): Projects and Applications need no setting; both are always
  // shown on desktop, Projects directly after Agent Orgs and Applications after Projects.
  it('always shows Projects and Applications on desktop', () => {
    expect(navKeys()).toEqual(['chat', 'agents', 'agentTeams', 'agentOrgs', 'projects', 'applications', 'skills', 'memory', 'nodes', 'integrations']);
  });

  it('keeps Projects and Applications hidden in the mobile remote-access runtime (AC-004)', () => {
    runtime.mobile = true;

    expect(navKeys()).toEqual(['chat', 'agents', 'agentTeams', 'agentOrgs', 'skills', 'memory']);
  });

  it('routes and matches the Projects and Applications destinations', () => {
    expect(resolveShellPrimaryRoute('projects')).toBe('/projects');
    expect(resolveShellPrimaryRoute('applications')).toBe('/applications');
    expect(isShellPrimaryRouteActive('projects', { path: '/projects/project_1', query: {} })).toBe(true);
    expect(isShellPrimaryRouteActive('projects', { path: '/applications', query: {} })).toBe(false);
    expect(isShellPrimaryRouteActive('applications', { path: '/applications/brief-studio', query: {} })).toBe(true);
  });
});
