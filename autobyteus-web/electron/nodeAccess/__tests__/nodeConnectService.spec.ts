import { describe, expect, it, vi } from 'vitest'
import type { NodeEntry } from '../../nodeRegistryTypes'
import { NodeConnectService, unreachableReasonOf, type NodeAccessFetch } from '../nodeConnectService'
import { NodeCredentialStore } from '../nodeCredentialStore'

vi.mock('../../logger', () => ({ logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }))

const node = (id: string, baseUrl: string, nodeType: NodeEntry['nodeType'] = 'remote'): NodeEntry =>
  ({ id, name: id, baseUrl, nodeType, createdAt: '', updatedAt: '' })
const NODES = [node('embedded-local', 'http://127.0.0.1:29695', 'embedded'), node('docker', 'http://localhost:8001')]
const memoryStore = () => new NodeCredentialStore('/nonexistent/node-credentials.json', {
  isEncryptionAvailable: () => false, encryptString: () => Buffer.alloc(0), decryptString: () => '{}',
})
const respond = (status: number, body: unknown) => Promise.resolve({ status, json: async () => body })

const service = (fetch: NodeAccessFetch, store = memoryStore()) => {
  const attacher = { setCredentials: vi.fn() }
  const onChange = vi.fn()
  return {
    store, attacher, onChange,
    service: new NodeConnectService({
      store, attacher: attacher as never, nodes: () => NODES, fetch, desktopName: 'Test Desktop', onChange,
      embedded: () => ({ baseUrl: 'http://127.0.0.1:29695', credential: 'own_launch' }),
    }),
  }
}

describe('NodeConnectService (design DS-003)', () => {
  it('NAS-02 a remote node without a credential needs connecting; the embedded node is connected by its launch credential', () => {
    const f = service(vi.fn())
    expect(f.service.states()).toEqual({ 'embedded-local': 'connected', docker: 'needs_connecting' })
    f.service.refresh()
    expect(f.attacher.setCredentials).toHaveBeenCalledWith([
      { baseUrl: 'http://127.0.0.1:29695', credential: 'own_launch' },
      { baseUrl: 'http://localhost:29695', credential: 'own_launch' },
      { baseUrl: 'http://[::1]:29695', credential: 'own_launch' },
    ])
  })

  it('NAS-03 exchanges a setup code for an owner credential, keeps it in the main process and attaches it', async () => {
    const fetch = vi.fn<NodeAccessFetch>(() => respond(201, { credentialId: 'owncred_1', credential: 'own_docker' }))
    const f = service(fetch)
    await expect(f.service.connect('docker', ' code-from-node ')).resolves.toEqual({ ok: true, states: { 'embedded-local': 'connected', docker: 'connected' } })
    expect(fetch).toHaveBeenCalledWith('http://localhost:8001/rest/node-access/setup-exchanges', expect.objectContaining({
      method: 'POST', body: JSON.stringify({ setupCode: 'code-from-node', desktopName: 'Test Desktop' }),
    }))
    expect(f.attacher.setCredentials).toHaveBeenLastCalledWith(expect.arrayContaining([{ baseUrl: 'http://localhost:8001', credential: 'own_docker' }]))
    expect(f.onChange).toHaveBeenLastCalledWith({ 'embedded-local': 'connected', docker: 'connected' })
    expect(f.service.credentialFor('http://localhost:8001/')).toBe('own_docker')
    expect(f.service.credentialFor('http://127.0.0.1:29695')).toBe('own_launch')
  })

  it('NAS-13 a wrong or used setup code is refused with the node\'s code; NAS-35 a refused network says so', async () => {
    const wrong = service(() => respond(401, { code: 'NODE_SETUP_CODE_INVALID', message: 'This setup code is not valid.' }))
    await expect(wrong.service.connect('docker', 'guess')).resolves.toEqual({ ok: false, code: 'NODE_SETUP_CODE_INVALID', message: 'This setup code is not valid.' })
    expect(wrong.service.states().docker).toBe('needs_connecting')
    const network = service(() => respond(403, { code: 'NODE_NETWORK_REFUSED', message: 'This node does not accept connections from your network.' }))
    await expect(network.service.connect('docker', 'code')).resolves.toMatchObject({ ok: false, code: 'NODE_NETWORK_REFUSED' })
  })

  it('NAS-33 Disconnect revokes this desktop\'s credential on the node and forgets it here', async () => {
    const fetch = vi.fn<NodeAccessFetch>()
      .mockImplementationOnce(() => respond(201, { credentialId: 'owncred_1', credential: 'own_docker' }))
      .mockImplementationOnce(() => respond(204, null))
    const f = service(fetch)
    await f.service.connect('docker', 'code')
    await expect(f.service.disconnect('docker')).resolves.toMatchObject({ ok: true, states: { docker: 'needs_connecting' } })
    expect(fetch).toHaveBeenLastCalledWith('http://localhost:8001/rest/node-access/owner-credentials/owncred_1', expect.objectContaining({
      method: 'DELETE', headers: { authorization: 'Bearer own_docker' },
    }))
    expect(f.service.credentialFor('http://localhost:8001')).toBeNull()
  })

  // autobyteus-685 E3-1: a removed entry's revocation answers its outcome, for the window that removed it.
  it.each([
    ['204: revoked', () => respond(204, null), { outcome: 'revoked' }],
    ['404: nothing left there, revoked', () => respond(404, null), { outcome: 'revoked' }],
    ['401: the credential was no longer valid there, revoked', () => respond(401, { code: 'NODE_CREDENTIAL_INVALID' }), { outcome: 'revoked' }],
    ['500: refused, with the node\'s code and words', () => respond(500, { code: 'INTERNAL', message: 'Something broke.' }), { outcome: 'refused', code: 'INTERNAL', message: 'Something broke.' }],
    ['no answer: unreachable, with its reason', () => Promise.reject(new Error('net::ERR_CONNECTION_REFUSED')), { outcome: 'unreachable', message: 'net::ERR_CONNECTION_REFUSED', reason: 'refused' }],
  ] as const)('a removed node\'s revocation, %s; the credential is forgotten here either way', async (_case, revocation, outcome) => {
    const fetch = vi.fn<NodeAccessFetch>()
      .mockImplementationOnce(() => respond(201, { credentialId: 'owncred_1', credential: 'own_docker' }))
      .mockImplementationOnce(revocation as never)
    const f = service(fetch)
    await f.service.connect('docker', 'code')
    await expect(f.service.nodeRemoved('docker', 'http://localhost:8001')).resolves.toEqual(outcome)
    expect(f.service.credentialFor('http://localhost:8001')).toBeNull()
  })

  it('a removed node this desktop held no credential for: noCredential, nothing sent', async () => {
    const fetch = vi.fn<NodeAccessFetch>()
    await expect(service(fetch).service.nodeRemoved('docker', 'http://localhost:8001')).resolves.toEqual({ outcome: 'noCredential' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('autobyteus-661 CR-T6-003: a node that is not reached is NODE_UNREACHABLE with a plain-words reason', async () => {
    const timeout = Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' })
    for (const [error, reason] of [[timeout, 'timeout'], [new Error('net::ERR_CONNECTION_REFUSED'), 'refused'],
      [new Error('net::ERR_NAME_NOT_RESOLVED'), 'not_found'], [new Error('net::ERR_CONNECTION_TIMED_OUT'), 'timeout'],
      [new Error('net::ERR_ADDRESS_UNREACHABLE'), 'unreachable'], [new TypeError('fetch failed'), 'unreachable']] as const) {
      expect(unreachableReasonOf(error)).toBe(reason)
      await expect(service(() => Promise.reject(error)).service.connect('docker', 'code')).resolves.toMatchObject({ ok: false, code: 'NODE_UNREACHABLE', reason })
    }
  })

  describe('autobyteus-661 CR-T6-004: a credential the node no longer accepts', () => {
    const connected = async (check: () => ReturnType<NodeAccessFetch>) => {
      const fetch = vi.fn<NodeAccessFetch>()
        .mockImplementationOnce(() => respond(201, { credentialId: 'owncred_1', credential: 'own_docker' }))
        .mockImplementation(check)
      const f = service(fetch)
      await f.service.connect('docker', 'code')
      f.onChange.mockClear()
      return { ...f, fetch }
    }

    it('is checked by the service itself and forgotten on 401 NODE_CREDENTIAL_INVALID: the entry needs connecting, windows follow', async () => {
      const f = await connected(() => respond(401, { code: 'NODE_CREDENTIAL_INVALID', message: 'This node does not accept this credential.' }))
      await expect(f.service.checkCredential('docker')).resolves.toEqual({ 'embedded-local': 'connected', docker: 'needs_connecting' })
      expect(f.fetch).toHaveBeenLastCalledWith('http://localhost:8001/rest/node-access/owner-credentials', expect.objectContaining({
        method: 'GET', headers: { authorization: 'Bearer own_docker' },
      }))
      expect(f.service.credentialFor('http://localhost:8001')).toBeNull()
      expect(f.onChange).toHaveBeenLastCalledWith({ 'embedded-local': 'connected', docker: 'needs_connecting' })
      expect(f.attacher.setCredentials).toHaveBeenLastCalledWith(expect.not.arrayContaining([expect.objectContaining({ baseUrl: 'http://localhost:8001' })]))
    })

    it('is kept on a timeout, a refused connection, a 5xx, 401 without the code, 403 or 200', async () => {
      const timeout = Object.assign(new Error('timeout'), { name: 'TimeoutError' })
      for (const answer of [() => Promise.reject(timeout), () => Promise.reject(new Error('net::ERR_CONNECTION_REFUSED')),
        () => respond(503, { code: 'NODE_IDENTITY_NOT_MIGRATED' }), () => respond(500, { code: 'NODE_CREDENTIAL_INVALID' }),
        () => respond(401, { code: 'NODE_CREDENTIAL_REQUIRED' }), () => respond(401, null), () => respond(403, { code: 'NODE_ROUTE_NOT_PERMITTED' }),
        () => respond(200, { credentials: [] })]) {
        const f = await connected(answer as () => ReturnType<NodeAccessFetch>)
        await expect(f.service.checkCredential('docker')).resolves.toMatchObject({ docker: 'connected' })
        expect(f.service.credentialFor('http://localhost:8001')).toBe('own_docker')
        expect(f.onChange).not.toHaveBeenCalled()
      }
    })

    it('one check at a time per entry; a credential connected again meanwhile is not forgotten', async () => {
      let answer: (value: Awaited<ReturnType<NodeAccessFetch>>) => void = () => undefined
      const f = await connected(() => new Promise((resolve) => { answer = resolve }))
      const first = f.service.checkCredential('docker')
      const second = f.service.checkCredential('docker')
      expect(f.fetch).toHaveBeenCalledTimes(2)
      f.store.set('docker', { credentialId: 'owncred_2', credential: 'own_docker_new' })
      answer({ status: 401, json: async () => ({ code: 'NODE_CREDENTIAL_INVALID' }) })
      await Promise.all([first, second])
      expect(f.service.credentialFor('http://localhost:8001')).toBe('own_docker_new')
    })

    it('by base URL (the node update client), and nothing for the embedded node or an unknown entry', async () => {
      const f = await connected(() => respond(401, { code: 'NODE_CREDENTIAL_INVALID' }))
      await f.service.checkCredentialAt('http://127.0.0.1:29695')
      await f.service.checkCredential('embedded-local')
      await f.service.checkCredential('unknown')
      expect(f.fetch).toHaveBeenCalledTimes(1)
      await f.service.checkCredentialAt('http://localhost:8001/')
      expect(f.service.states().docker).toBe('needs_connecting')
    })
  })
})
