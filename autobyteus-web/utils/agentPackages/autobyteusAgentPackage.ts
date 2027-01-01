const REPOSITORY_NAME = 'autobyteus-agents'
export const AUTOBYTEUS_AGENT_PACKAGE_URL = `https://github.com/AutoByteus/${REPOSITORY_NAME}`

export const AUTOBYTEUS_AGENT_PACKAGE_IMPORT_ROUTE = {
  path: '/settings',
  query: { section: 'agent-packages', source: AUTOBYTEUS_AGENT_PACKAGE_URL },
} as const

/** The repository, a fork or a local clone. Older imports need not contain the Agent Builder. */
export const isAutobyteusAgentPackageSource = (source: string): boolean =>
  source.split(/[\\/]+/).filter(Boolean).at(-1)?.replace(/\.git$/i, '').toLowerCase() === REPOSITORY_NAME
