import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  launches: [] as Array<{ kind: 'agent' | 'team'; deps: any }>,
  subject: null as { kind: 'agent' | 'team'; id: string; name: string } | null,
  finishSent: vi.fn(),
  write: vi.fn(),
}))
vi.mock('~/services/chat/chatLaunchService', () => ({
  launchAgentChat: async (_draft: unknown, deps: unknown) => { mocks.launches.push({ kind: 'agent', deps }) },
  launchTeamChat: async (_draft: unknown, deps: unknown) => { mocks.launches.push({ kind: 'team', deps }) },
}))
vi.mock('~/stores/agentBuilderStore', () => ({
  useAgentBuilderStore: () => ({ get subject() { return mocks.subject }, finishSent: mocks.finishSent }),
  agentBuilderLastModel: { write: mocks.write },
}))

import { createAgentBuilderComposerTarget } from '~/composables/builder/agentBuilderComposerTarget'
import { AgentContext } from '~/types/agent/AgentContext'
import { AgentRunState } from '~/types/agent/AgentRunState'
import type { RunDraft } from '~/types/chat/RunDraft'

const draftFor = (target: RunDraft['target'], text: string): RunDraft => {
  const context = new AgentContext({
    agentDefinitionId: 'builder', agentDefinitionName: 'Builder', llmModelIdentifier: 'm', runtimeKind: 'autobyteus',
    workspaceId: null, workspaceMetadata: null, autoExecuteTools: true, isLocked: false,
  }, new AgentRunState('temp-1', { id: 'temp-1', messages: [], createdAt: '', updatedAt: '', agentDefinitionId: 'builder' }))
  context.requirement = text
  return { id: 'draft-1', context, target, starting: false } as RunDraft
}
const agentBuilderDraft = (text: string) => draftFor({ kind: 'agent', agentDefinitionId: 'builder' }, text)
const writer = { kind: 'agent' as const, id: 'writer', name: 'Documentation Writer' }
const send = (draft: RunDraft) => createAgentBuilderComposerTarget(draft, { navigate: vi.fn() }).send()

describe('sending from the Agent Builder page (autobyteus-927)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.launches = []
    mocks.subject = null
  })

  it('starts the builder\'s run marked and titled by the agent in the field, with the composed order as the message', async () => {
    mocks.subject = writer
    const draft = agentBuilderDraft('  Start with the headings.  ')

    await send(draft)

    const { kind, deps } = mocks.launches[0]!
    expect(kind).toBe('agent')
    expect(deps.builderStart).toEqual({ page: 'agentBuilder', title: 'Documentation Writer' })
    const message = deps.message(draft.context)
    expect(message.text).toBe('Documentation Writer: evaluate this agent, and improve it where you find a reason. '
      + 'Keep a new version only if I say yes. This comes first:\n\nStart with the headings.')
    // A message that does not arrive comes back into the conversation's field: the whole order, to be sent again.
    expect(message.draft.requirement).toBe(message.text)
    expect(message.draft.requestedMentions).toEqual([])
  })

  it('sends the order alone when he wrote nothing, and says team for a team', async () => {
    mocks.subject = { kind: 'team', id: 'writers', name: 'Writers' }
    const draft = agentBuilderDraft('')

    await send(draft)

    expect(mocks.launches[0]!.deps.message(draft.context).text)
      .toBe('Writers: evaluate this team, and improve it where you find a reason. Keep a new version only if I say yes.')
  })

  it('sends his words as they are, and takes no title, when nobody is in the field', async () => {
    const draft = agentBuilderDraft('Make an agent for {name}.')

    await send(draft)

    expect(mocks.launches[0]!.deps.builderStart).toEqual({ page: 'agentBuilder', title: null })
    expect(mocks.launches[0]!.deps.message(draft.context).text).toBe('Make an agent for {name}.')
  })

  it('keeps who was in the field at the moment of sending', async () => {
    mocks.subject = writer
    const draft = agentBuilderDraft('')
    await send(draft)
    mocks.subject = null

    expect(mocks.launches[0]!.deps.message(draft.context).text).toContain('Documentation Writer')
  })

  it('starts a Team when the builder is one', async () => {
    await send(draftFor({ kind: 'team', teamDefinitionId: 'creator' }, 'Make one.'))

    expect(mocks.launches.map((launch) => launch.kind)).toEqual(['team'])
  })

  it('remembers its own model and empties its own field, not New chat\'s', async () => {
    const draft = agentBuilderDraft('Make one.')
    await send(draft)
    const { deps } = mocks.launches[0]!
    const model = { runtimeKind: 'autobyteus', llmModelIdentifier: 'm' }

    deps.rememberModel(model)
    deps.finishSent(draft)

    expect(mocks.write).toHaveBeenCalledWith(model)
    expect(mocks.finishSent).toHaveBeenCalledWith(draft)
  })

  it('does not send a draft that is on its way', async () => {
    const draft = agentBuilderDraft('Make one.')
    draft.starting = true

    await send(draft)

    expect(mocks.launches).toEqual([])
  })
})
