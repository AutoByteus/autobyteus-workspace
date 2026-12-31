/** `builder` is only on the Agent Builder's page (autobyteus-927). */
export type WorkspaceToolName = 'builder' | 'projects' | 'files' | 'teamMembers' | 'terminal' | 'progress' | 'usage' | 'artifacts' | 'browser' | 'computers'

/** Projects comes first, before Files (projects-always-on D-002). */
export const WORKSPACE_TOOL_ORDER: readonly WorkspaceToolName[] = [
  'builder',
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
  includeProjects?: boolean
  includeFiles?: boolean
  includeTeam?: boolean
  includeBrowser?: boolean
}

export const getWorkspaceToolOrder = ({
  includeBuilder = false,
  includeProjects = true,
  includeFiles = true,
  includeTeam = true,
  includeBrowser = true,
}: WorkspaceToolOrderInput = {}): WorkspaceToolName[] => {
  return WORKSPACE_TOOL_ORDER.filter((tool) => {
    if (tool === 'builder') return includeBuilder
    if (tool === 'projects') return includeProjects
    if (tool === 'files') return includeFiles
    if (tool === 'teamMembers') return includeTeam
    if (tool === 'browser') return includeBrowser
    return true
  })
}

export const compareWorkspaceToolOrder = (left: WorkspaceToolName, right: WorkspaceToolName): number => {
  return WORKSPACE_TOOL_ORDER.indexOf(left) - WORKSPACE_TOOL_ORDER.indexOf(right)
}
