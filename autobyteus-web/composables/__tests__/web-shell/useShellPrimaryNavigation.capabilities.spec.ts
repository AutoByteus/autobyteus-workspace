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
} from '../../useShellPrimaryNavigation';

const navKeys = () => useShellPrimaryNavigation().primaryNavItems.value.map((item) => item.key);

describe('useShellPrimaryNavigation', () => {
  beforeEach(() => {
    runtime.mobile = false;
  });

  // projects-always-on (AC-001) and autobyteus-774 (REQ-001): Projects and Applications need no setting; both are always
  // shown on desktop, Projects directly after Agent Builder (which follows Agent Orgs, autobyteus-927) and Applications
  // after Projects.
  it('always shows Projects and Applications on desktop', () => {
    expect(navKeys()).toEqual(['chat', 'agents', 'agentTeams', 'agentOrgs', 'agentBuilder', 'applications', 'appBuilder', 'projects', 'skills', 'memory', 'nodes', 'integrations']);
  });

  // autobyteus-781: Applications is no longer gated; the phone's `/applications` opens its own Applications screen.
  it('keeps Projects and Agent Builder hidden in the mobile remote-access runtime (AC-004); Applications stays', () => {
    runtime.mobile = true;

    expect(navKeys()).toEqual(['chat', 'agents', 'agentTeams', 'agentOrgs', 'applications', 'skills', 'memory']);
  });

  it('routes and matches the Projects and Applications destinations', () => {
    expect(resolveShellPrimaryRoute('projects')).toBe('/projects');
    expect(resolveShellPrimaryRoute('applications')).toBe('/applications');
    expect(isShellPrimaryRouteActive('projects', { path: '/projects/project_1', query: {} })).toBe(true);
    expect(isShellPrimaryRouteActive('projects', { path: '/applications', query: {} })).toBe(false);
    expect(isShellPrimaryRouteActive('applications', { path: '/applications/brief-studio', query: {} })).toBe(true);
  });
});
