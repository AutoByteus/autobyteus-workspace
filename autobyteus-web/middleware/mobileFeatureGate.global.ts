import {
  isFeatureAvailableInRuntime,
  mobileFeatureForRouteLocation,
} from '~/utils/mobileFeatureGates';
import {
  isMobileRemoteAccessRuntime,
  mobileRemoteAccessHomePath,
  stripMobileRuntimePrefix,
} from '~/utils/remoteAccess/mobileRuntime';

export default defineNuxtRouteMiddleware((to) => {
  if (!process.client || !isMobileRemoteAccessRuntime()) {
    return;
  }

  // autobyteus-781: the desktop's Applications address opens the phone's Applications screen.
  const path = stripMobileRuntimePrefix(to.path);
  const app = /^\/applications\/([^/]+)$/.exec(path);
  if (app) return navigateTo({ path: mobileRemoteAccessHomePath(), query: { screen: 'app', app: decodeURIComponent(app[1]!) } });
  if (path === '/applications' || path.startsWith('/applications/')) {
    return navigateTo({ path: mobileRemoteAccessHomePath(), query: { screen: 'applications' } });
  }

  const featureId = mobileFeatureForRouteLocation({
    path: to.path,
    query: to.query as Record<string, unknown>,
  });
  if (!featureId || isFeatureAvailableInRuntime(featureId, true)) {
    return;
  }

  return navigateTo({
    path: mobileRemoteAccessHomePath(),
    query: { unsupported: featureId },
  });
});
