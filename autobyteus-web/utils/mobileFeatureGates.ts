import { builderPages, builderPageIds, type BuilderPageId } from '~/utils/builder/builderPages';
import { isMobileRemoteAccessRuntime, stripMobileRuntimePrefix } from '~/utils/remoteAccess/mobileRuntime';

export type MobileFeatureId =
  | 'pairing'
  | 'serverStatus'
  | 'agentRuns'
  | 'agentTeamRuns'
  | 'runHistory'
  | 'workspaceFiles'
  | 'runArtifacts'
  | 'terminal'
  | 'desktopWorkspace'
  | 'desktopSettings'
  | 'desktopUpdates'
  | 'localFolderPicker'
  | 'projects'
  | BuilderPageId
  | 'browser';

const supportedMobileFeatures = new Set<MobileFeatureId>([
  'pairing',
  'serverStatus',
  'agentRuns',
  'agentTeamRuns',
  'runHistory',
  'workspaceFiles',
  'runArtifacts',
]);

export function isMobileFeatureSupported(featureId: MobileFeatureId): boolean {
  return supportedMobileFeatures.has(featureId);
}

export function isFeatureAvailableInRuntime(
  featureId: MobileFeatureId,
  mobileRuntime = isMobileRemoteAccessRuntime(),
): boolean {
  return !mobileRuntime || isMobileFeatureSupported(featureId);
}

export function mobileFeatureForRouteLocation(input: {
  path: string;
  query?: Record<string, unknown>;
}): MobileFeatureId | null {
  const path = stripMobileRuntimePrefix(input.path);
  if (path.startsWith('/workspace')) {
    return 'desktopWorkspace';
  }
  if (path.startsWith('/nodes')) {
    return 'desktopSettings';
  }
  if (path.startsWith('/projects')) {
    return 'projects';
  }
  for (const page of builderPageIds) if (path.startsWith(builderPages[page].route)) return page;
  if (path.startsWith('/settings')) {
    const section = String(input.query?.section ?? '').toLowerCase();
    return section === 'updates' || section === 'about' ? 'desktopUpdates' : 'desktopSettings';
  }
  return null;
}

export function canUseLocalFolderPicker(input: {
  isEmbeddedWindow: boolean;
  hasElectronFolderDialog: boolean;
  mobileRuntime?: boolean;
}): boolean {
  return input.isEmbeddedWindow
    && input.hasElectronFolderDialog
    && isFeatureAvailableInRuntime('localFolderPicker', input.mobileRuntime);
}
