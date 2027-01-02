export const builderPages = {
  agentBuilder: { storage: 'autobyteus.agentBuilder', route: '/agent-builder', category: 'agent-builder', preferred: 'agent-package-creator-team', mark: 'AGENT_BUILDER', tools: 'builder' },
  appBuilder: { storage: 'autobyteus.appBuilder', route: '/app-builder', category: 'app-builder', preferred: 'app-builder', mark: 'APP_BUILDER', tools: 'apps' },
} as const

export type BuilderPageId = keyof typeof builderPages
export type BuilderPageMark = typeof builderPages[BuilderPageId]['mark']
export const builderPageIds = Object.keys(builderPages) as BuilderPageId[]
export const isBuilderPage = (key: string): key is BuilderPageId => Object.hasOwn(builderPages, key)
export const pageForMark = (mark: BuilderPageMark): BuilderPageId =>
  builderPageIds.find(page => builderPages[page].mark === mark)!
