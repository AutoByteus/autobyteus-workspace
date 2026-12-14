import { describe, expect, it } from 'vitest';
import {
  assertMobileFeatureSupported,
  canUseLocalFolderPicker,
  isFeatureAvailableInRuntime,
  isMobileFeatureSupported,
  mobileFeatureForRouteLocation,
} from '~/utils/mobileFeatureGates';

describe('mobile feature gates', () => {
  it('allows mobile parity features and rejects Electron-only features', () => {
    expect(isMobileFeatureSupported('agentRuns')).toBe(true);
    expect(isMobileFeatureSupported('runArtifacts')).toBe(true);
    expect(isMobileFeatureSupported('terminal')).toBe(false);
    expect(isMobileFeatureSupported('browser')).toBe(false);
    expect(isMobileFeatureSupported('desktopUpdates')).toBe(false);
    expect(() => assertMobileFeatureSupported('localFolderPicker')).toThrow(/not available/);
  });

  it('maps mobile desktop routes to unsupported feature ids', () => {
    expect(mobileFeatureForRouteLocation({ path: '/settings', query: {} })).toBe('desktopSettings');
    expect(mobileFeatureForRouteLocation({ path: '/mobile/settings', query: { section: 'updates' } })).toBe('desktopUpdates');
    // autobyteus-781: Applications are on the phone (the middleware opens the phone's Applications screen).
    expect(mobileFeatureForRouteLocation({ path: '/applications/app-1', query: {} })).toBeNull();
    expect(mobileFeatureForRouteLocation({ path: '/mobile/workspace', query: {} })).toBe('desktopWorkspace');
  });

  it('keeps Projects desktop-only', () => {
    expect(isMobileFeatureSupported('projects')).toBe(false);
    expect(mobileFeatureForRouteLocation({ path: '/projects', query: {} })).toBe('projects');
    expect(mobileFeatureForRouteLocation({ path: '/mobile/projects/project_1', query: {} })).toBe('projects');
    expect(isFeatureAvailableInRuntime('projects', false)).toBe(true);
    expect(isFeatureAvailableInRuntime('projects', true)).toBe(false);
  });

  it('keeps desktop-only controls available outside mobile but blocked in mobile', () => {
    expect(isFeatureAvailableInRuntime('desktopSettings', false)).toBe(true);
    expect(isFeatureAvailableInRuntime('desktopSettings', true)).toBe(false);
    expect(canUseLocalFolderPicker({
      isEmbeddedWindow: true,
      hasElectronFolderDialog: true,
      mobileRuntime: false,
    })).toBe(true);
    expect(canUseLocalFolderPicker({
      isEmbeddedWindow: true,
      hasElectronFolderDialog: true,
      mobileRuntime: true,
    })).toBe(false);
  });
});
