import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { ControlledOrgApollo, OrgTestSocket, historyData, inspectionData } from '~/test-support/agentOrgApolloFixture'
import { registerTestWorkspace } from '~/test-support/registeredWorkspaceFixture'
import { useAgentOrgContextsStore } from '../agentOrgContextsStore'
import { useRunHistoryStore } from '../runHistoryStore'
import { parseAgentOrgHistoryItems } from '../runHistoryStoreSupport'
import { GetAgentOrgRunInspection } from '~/graphql/queries/runHistoryQueries'

const io = vi.hoisted(() => ({ client: null as any }))
// A shown agent's own stream (autobyteus-688 C-6) is not this spec's subject: the call is recorded.
const memberStreams = vi.hoisted(() => ({ show: vi.fn((_subject: unknown, _context: unknown, options?: { commit?: () => void }) => { options?.commit?.(); return Promise.resolve() }), release: vi.fn() }))
vi.mock('~/services/agentStreaming/memberAgentStreams', () => ({ MemberOpenSupersededError: class extends Error {}, showMemberStream: memberStreams.show, releaseMemberStream: memberStreams.release, shownMemberOf: () => null }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io.client }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({
  waitForBoundBackendReady: async () => true, getBoundEndpoints: () => ({ orgWs: 'ws://example.test/org' }),
}) }))
vi.mock('~/utils/remoteAccess/authorizedTransport', () => ({ getActiveRemoteAccessCredential: () => null }))
vi.mock('~/utils/remoteAccess/websocketAuth', () => ({ buildAuthenticatedWebSocketUrl: (url: string) => url }))
const ROOT = 'GetAgentOrgRunInspection', HISTORY = 'ListCollaborationRootHistory'
const AGENT_AT = { '/director': 'agent-director', '/team/lead': 'agent-lead-configured' } as const
let transport: ControlledOrgApollo
let orgs: ReturnType<typeof useAgentOrgContextsStore>, history: ReturnType<typeof useRunHistoryStore>
const observedRow = () => history.getTreeNodes().flatMap(w => w.agentOrgDefinitions).flatMap(g => g.runs)[0]!
const outcome = (p: Promise<void>) => p.then(() => null, e => e as Error)
async function requests(name: string, count: number) {
  await vi.waitFor(() => expect(transport.named(name)).toHaveLength(count))
  return transport.named(name)
}
// The Workspaces view lists an Org only under its registered root folder (workspace-tree-vs-chooser CR-001).
const ORG_ROOT = '/org-workspace'
async function seed() {
  const open = orgs.openForInspection('org-run')
  ;(await requests(ROOT, 1))[0]!.respond(inspectionData(true))
  await open
  transport.pending(HISTORY).forEach(r => r.respond(historyData(true, ORG_ROOT)))
  await flushPromises()
}
async function beginStop() {
  const stop = outcome(orgs.stopAndInspect('org-run'))
  const r = (await requests('TerminateAgentOrgRun', 1))[0]!
  expect(observedRow().isActive).toBe(true)
  r.respond({ terminateAgentOrgRun: { success: true, message: null, agentOrgRunId: 'org-run' } })
  await vi.waitFor(() => expect(observedRow().isActive).toBe(false))
  // No history I/O is released to make the existing visible projection inactive.
  return { stop }
}
beforeEach(() => {
  setActivePinia(createPinia()); transport = new ControlledOrgApollo(); io.client = transport.client
  memberStreams.show.mockClear(); memberStreams.release.mockClear()
  OrgTestSocket.instances = []; vi.stubGlobal('WebSocket', OrgTestSocket)
  orgs = useAgentOrgContextsStore(); history = useRunHistoryStore()
  registerTestWorkspace(ORG_ROOT)
  history.agentOrgHistory = parseAgentOrgHistoryItems(historyData(true, ORG_ROOT).listCollaborationRootHistory)
  expect(observedRow().isActive).toBe(true)
})
afterEach(() => { orgs.releaseContext('org-run'); transport.client.stop(); vi.unstubAllGlobals() })

/**
 * The Org's view read races (autobyteus-461 SR-045) without any member read (autobyteus-688 C-6): the selected agent is
 * shown from its own stream on the view the final read publishes.
 */
describe.each(['/director', '/team/lead'] as const)('installed Apollo final inspection %s', address => {
  it.each([false, true].flatMap(prior => [false, true].map(oldFirst => ({ prior, oldFirst }))))(
    'root completed; prior=$prior oldFirst=$oldFirst', async ({ prior, oldFirst }) => {
      if (prior) await seed()
      orgs.select('org-run', address)
      const retained = orgs.contextFor('org-run')?.selectedTarget()?.context
      if (retained) retained.requirement = 'untouched draft'
      const old = orgs.openForInspection('org-run')
      // An ordinary duplicate open still shares the store-owned current inspection.
      const duplicate = orgs.openForInspection('org-run')
      const roots = await requests(ROOT, prior ? 2 : 1)
      if (oldFirst) { roots.at(-1)!.respond(inspectionData(true)); await old }
      const { stop } = await beginStop()
      ;(await requests(ROOT, prior ? 3 : 2)).at(-1)!.respond(inspectionData(false))
      expect(await stop).toBeNull()
      if (!oldFirst) { roots.at(-1)!.respond(inspectionData(true)); await old }
      await duplicate
      const final = orgs.contextFor('org-run')!, context = final.selectedTarget()!.context
      expect(final.phase).toBe('historical'); expect(final.selectedAddress).toBe(address)
      if (retained) { expect(context).toBe(retained); expect(context.requirement).toBe('untouched draft') }
      expect((memberStreams.show.mock.lastCall ?? []).slice(0, 2)).toEqual([expect.objectContaining({ kind: 'agentOrgMember', orgRunId: 'org-run', agentRunId: AGENT_AT[address] }), context])
      expect(observedRow().isActive).toBe(false)
      const count = transport.requests.length
      await orgs.openForInspection('org-run')
      expect(transport.requests).toHaveLength(count)
      expect(orgs.contextFor('org-run')).toBe(final)
      expect(OrgTestSocket.instances.flatMap(s => s.sent)).toEqual([])
      expect(transport.named('RestoreAgentOrgRun')).toHaveLength(0)
    },
  )

  it.each([true, false])('old root still pending, oldFirst=%s', async oldFirst => {
    orgs.select('org-run', address)
    const old = orgs.openForInspection('org-run')
    const first = (await requests(ROOT, 1))[0]!
    const { stop } = await beginStop()
    const second = (await requests(ROOT, 2))[1]!
    expect(first.operation.variables).toEqual(second.operation.variables)
    if (oldFirst) { first.respond(inspectionData(true)); await old }
    second.respond(inspectionData(false))
    expect(await stop).toBeNull()
    if (!oldFirst) { first.respond(inspectionData(true)); await old }
    expect(orgs.contextFor('org-run')?.phase).toBe('historical')
    expect(observedRow().isActive).toBe(false)
    // The stopped Org's open view keeps one stream (autobyteus-461 SR-045); an earlier one is closed.
    expect(OrgTestSocket.instances.filter(socket => socket.readyState === OrgTestSocket.OPEN)).toHaveLength(1)
    expect(OrgTestSocket.instances.flatMap(socket => socket.sent)).toEqual([])
  })
})

it('keeps global Apollo deduplication enabled for unchanged ordinary options', async () => {
  const input = { query: GetAgentOrgRunInspection, variables: { orgRunId: 'org-run' }, fetchPolicy: 'network-only' as const }
  const a = transport.client.query(input), b = transport.client.query(input)
  expect(transport.named(ROOT)).toHaveLength(1)
  transport.named(ROOT)[0]!.respond(inspectionData(false)); await Promise.all([a, b])
})

it.each(['network', 'null', 'identity'])('invalid new root %s retains the stopped prior context', async failure => {
  await seed(); orgs.select('org-run', '/team/lead')
  const retained = orgs.contextFor('org-run')!, context = retained.selectedTarget()!.context
  context.requirement = 'same draft'
  const before = JSON.stringify(context.conversation)
  const old = orgs.openForInspection('org-run'); const first = (await requests(ROOT, 2))[1]!
  const { stop } = await beginStop(); const next = (await requests(ROOT, 3))[2]!
  if (failure === 'network') next.fail('inspection unavailable')
  else if (failure === 'null') next.respond({ getAgentOrgRunInspection: null })
  else next.respond({ getAgentOrgRunInspection: { ...inspectionData(false).getAgentOrgRunInspection, root_run_id: 'wrong-root' } })
  expect(await stop).toBeInstanceOf(Error)
  first.respond(inspectionData(true)); await old
  expect(orgs.contextFor('org-run')).toBe(retained)
  expect(JSON.stringify(context.conversation)).toBe(before)
  expect(context.requirement).toBe('same draft'); expect(observedRow().isActive).toBe(false)
})

it('invalidating an inspection through explicit release publishes nothing and closes the shown agent\'s stream', async () => {
  orgs.select('org-run', '/director')
  const old = orgs.openForInspection('org-run')
  const root = (await requests(ROOT, 1))[0]!
  orgs.releaseContext('org-run'); root.respond(inspectionData(true)); await old
  expect(orgs.contextFor('org-run')).toBeNull()
  expect(OrgTestSocket.instances).toHaveLength(0)
  expect(memberStreams.release).toHaveBeenCalledWith({ kind: 'agent_org', runId: 'org-run' })
})
