import type { BuiltAppState } from './builtAppState'

/** autobyteus-1083: the four sentences below the message field: what to build, or what to change about the app in the field. The first one follows from where that app stands. */
const BUILD = ['recipes', 'club', 'quiz', 'paper'] as const
const FIRST: Partial<Record<BuiltAppState, 'goOn' | 'going' | 'repair'>> = { stopped: 'goOn', building: 'going', refused: 'repair' }
const CHANGE = ['add', 'broken', 'simpler', 'next'] as const
export type AppIdeaKey = (typeof BUILD | typeof CHANGE)[number] | 'goOn' | 'going' | 'repair'

export const appIdeasFor = (app: { state: BuiltAppState | null } | null): AppIdeaKey[] => {
  if (!app) return [...BUILD]
  const first = app.state ? FIRST[app.state] : undefined
  return first ? [first, ...CHANGE.slice(0, 3)] : [...CHANGE]
}
