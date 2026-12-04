import { AgentOrgExecutionViewIndex } from './agentOrgExecutionViewIndex'
import type { AgentOrgExecutionViewDto } from '@autobyteus/collaboration-stream-contracts'
import type { WorkspaceMetadata } from '~/types/workspace/WorkspaceMetadata'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import {
  AgentOrgExecutionContext,
  type AgentOrgContextEntry,
} from './agentOrgExecutionContext'

export type { AgentSeed } from './agentOrgMemberContextFactory'
import { createAgentContext, type AgentSeed } from './agentOrgMemberContextFactory'

const collectAgentSeeds = (view: AgentOrgExecutionViewDto): readonly AgentSeed[] =>
  [...new AgentOrgExecutionViewIndex(view).agents.values()].map((agent) => Object.freeze({
    address: agent.address, agentRunId: agent.agentRunId,
    agentDefinitionId: agent.source.agentDefinitionId, launch: agent.source.launchConfiguration,
  }))

const resolveWorkspaces = async (
  seeds: readonly AgentSeed[],
  active: boolean,
): Promise<ReadonlyMap<string, WorkspaceMetadata>> => {
  const history = useRunHistoryStore()
  const byRoot = new Map<string, Promise<WorkspaceMetadata | null>>()
  const resolve = (root: string): Promise<WorkspaceMetadata | null> => {
    const existing = byRoot.get(root)
    if (existing) return existing
    const pending = (async () => {
      if (active) await history.ensureWorkspaceByRootPath(root)
      return history.resolveWorkspaceMetadataByRootPath(root)
    })()
    byRoot.set(root, pending)
    return pending
  }
  await Promise.all(seeds.map(async (seed) => {
    if (seed.launch.workspaceRootPath) await resolve(seed.launch.workspaceRootPath)
  }))
  const output = new Map<string, WorkspaceMetadata>()
  for (const [root, pending] of byRoot) {
    const metadata = await pending
    if (metadata) output.set(root, metadata)
  }
  return output
}


/**
 * Builds an Org run's context from its view. No member's conversation is read here: the shown member is folded from its
 * own stream when it is shown (autobyteus-688 C-6), and the Team tab loads its messages when it is shown.
 */
export const stageAgentOrgExecutionContext = async (input: Readonly<{
  orgRunId: string
  view: AgentOrgExecutionViewDto
  source: 'inspection' | 'stream'
  isCurrent?(): boolean
}>): Promise<AgentOrgExecutionContext> => {
  if (input.view.execution_tree.rootOrg.orgRunId !== input.orgRunId) {
    throw new Error(`AgentOrg snapshot correlation mismatch for '${input.orgRunId}'.`)
  }
  const seeds = collectAgentSeeds(input.view)
  const workspaces = await resolveWorkspaces(seeds, input.source === 'stream' && input.view.is_active)
  const entries = seeds.map((seed) => {
    const rootPath = seed.launch.workspaceRootPath
    const context = createAgentContext(seed, input.view.execution_tree.createdAt, rootPath ? workspaces.get(rootPath) ?? null : null)
    return Object.freeze({ agentRunId: seed.agentRunId, memberAddress: seed.address, context }) satisfies AgentOrgContextEntry
  })
  if (input.isCurrent && !input.isCurrent()) throw new Error('AgentOrg hydration ownership released.')
  return new AgentOrgExecutionContext({ ...input, entries })
}
