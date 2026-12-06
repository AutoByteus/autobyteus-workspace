// autobyteus-732 (DS-001): the one way into an application. An entered app is its route with `?view=app`, so browser
// Back leaves it like any navigation (AC-002); the layout's host (ApplicationFullModeHost) follows the route.
import { useRoute, type RouteLocationNormalizedLoaded, type RouteLocationRaw } from 'vue-router'
import { useApplicationHostStore } from '~/stores/applicationHostStore'

export const applicationFullModeRoute = (applicationId: string): RouteLocationRaw => ({
  path: `/applications/${encodeURIComponent(applicationId)}`,
  query: { view: 'app' },
})

/** The application this route shows entered, or null. */
export const fullModeApplicationIdOf = (route: Pick<RouteLocationNormalizedLoaded, 'path' | 'query'>): string | null => {
  const match = /^\/applications\/([^/]+)$/.exec(route.path)
  return match && route.query.view === 'app' ? decodeURIComponent(match[1]!) : null
}

/** The screen to return to: the one used before entering; an application's own page or another entered app counts as Applications. */
export const returnPathFor = (route: Pick<RouteLocationNormalizedLoaded, 'path' | 'query' | 'fullPath'>): string => {
  if (fullModeApplicationIdOf(route) || /^\/applications\/[^/]+$/.test(route.path)) return '/applications'
  return route.fullPath
}

/** Enter: the card's, the page's, the running row's (Try again uses the host store directly). */
export const useApplicationEntry = () => {
  const route = useRoute()
  const host = useApplicationHostStore()
  const enterApplication = (applicationId: string) => {
    if (fullModeApplicationIdOf(route) !== applicationId) host.enter(applicationId, returnPathFor(route))
    else host.enter(applicationId, host.returnRoute)
    return navigateTo(applicationFullModeRoute(applicationId))
  }
  return { enterApplication }
}
