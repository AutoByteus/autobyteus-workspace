import { onMounted, onUnmounted, watch, watchEffect, type Ref } from 'vue'
import { useApplicationOpening } from '~/composables/useApplicationOpening'
import { getRunningApplicationsFeed } from '~/services/runningApplications/runningApplicationsFeed'
import { useApplicationStore } from '~/stores/applicationStore'
import { applicationLinkId, resolveApplicationLink } from '~/utils/application/applicationLink'

/** Only conversation Markdown opts in. Keep the original URL for redraw after a removal or reinstall. */
export function useApplicationLinks(container: Ref<HTMLElement | null>, content: Ref<unknown>) {
  const { openApplication } = useApplicationOpening()
  const resolve = (id: string) => {
    const store = useApplicationStore()
    return resolveApplicationLink(id, [...store.applications, ...store.unavailableApplications])
  }
  let release: (() => void) | undefined
  onUnmounted(() => release?.())
  onMounted(() => {
    watch(content, (_, __, cleanup) => {
      const links = [...container.value?.querySelectorAll<HTMLAnchorElement>('a[data-application-link]') ?? []]
      if (!links.length) { release?.(); release = undefined; return }
      const catalog = useApplicationStore()
      release ??= getRunningApplicationsFeed().retain()
      if (!catalog.hasFetched) void catalog.fetchApplications().catch(() => undefined)
      const stop = watchEffect(() => {
        for (const link of links) {
          const href = link.dataset.applicationLink!
          const id = applicationLinkId(href)
          if (!id) continue
          const gone = catalog.hasFetched && resolve(id).kind === 'gone'
          const parent = link.parentElement
          const alone = parent?.tagName === 'P' && parent.childElementCount === 1
            && parent.textContent?.trim() === link.textContent?.trim()
          link.classList.toggle('app-open-gone', gone)
          link.classList.toggle('app-open-button', alone && !gone && catalog.hasFetched)
          if (gone) link.removeAttribute('href')
          else link.setAttribute('href', href)
        }
      })
      cleanup(stop)
    }, { immediate: true, flush: 'post' })
  })

  return async (id: string) => {
    const catalog = useApplicationStore()
    if (!catalog.hasFetched) {
      try { await catalog.fetchApplications() }
      catch { return navigateTo('/applications') }
    }
    const match = resolve(id)
    if (match.kind === 'several') return navigateTo('/applications')
    if (match.kind === 'app') return openApplication(match.id)
  }
}
