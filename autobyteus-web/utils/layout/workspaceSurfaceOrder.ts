/** `builder` is on Agent Builder and `apps` on App Builder (autobyteus-927). */
export type WorkspaceToolName = 'builder' | 'apps' | 'projects' | 'files' | 'teamMembers' | 'terminal' | 'progress' | 'usage' | 'artifacts' | 'browser' | 'computers'

/** Projects comes first, before Files (projects-always-on D-002). */
export const WORKSPACE_TOOL_ORDER: readonly WorkspaceToolName[] = [
  'builder',
  'apps',
  'projects',
  'files',
  'teamMembers',
  'terminal',
  'progress',
  'usage',
  'artifacts',
  'browser',
  'computers',
]

export interface WorkspaceToolOrderInput {
  includeBuilder?: boolean
  includeApps?: boolean
  includeProjects?: boolean
  includeFiles?: boolean
  includeTeam?: boolean
  includeBrowser?: boolean
}

export const getWorkspaceToolOrder = ({
  includeBuilder = false,
  includeApps = false,
  includeProjects = true,
  includeFiles = true,
  includeTeam = true,
  includeBrowser = true,
}: WorkspaceToolOrderInput = {}): WorkspaceToolName[] => {
  return WORKSPACE_TOOL_ORDER.filter((tool) => {
    if (tool === 'apps') return includeApps
    if (tool === 'builder') return includeBuilder
    if (tool === 'projects') return includeProjects
    if (tool === 'files') return includeFiles
    if (tool === 'teamMembers') return includeTeam
    if (tool === 'browser') return includeBrowser
    return true
  })
}
