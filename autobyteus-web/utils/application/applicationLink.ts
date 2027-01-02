export function applicationLinkId(href: string | null): string | null {
  const match = /^\/applications\/([^/?#]+)$/.exec(href ?? '')
  if (!match) return null
  try { return decodeURIComponent(match[1]!) } catch { return null }
}

type LinkTarget = { id: string; localApplicationId: string; projectFolder: string | null }
type Resolution = { kind: 'app'; id: string } | { kind: 'gone' | 'several' }

export function resolveApplicationLink(id: string, apps: readonly LinkTarget[]): Resolution {
  if (apps.some(app => app.id === id)) return { kind: 'app', id }
  const short = apps.filter(app => app.localApplicationId === id)
  const built = short.filter(app => app.projectFolder)
  const candidates = built.length ? built : short
  return candidates.length === 1 ? { kind: 'app', id: candidates[0]!.id }
    : { kind: candidates.length ? 'several' : 'gone' }
}
