import { EventEmitter } from 'events'
import { describe, expect, it, vi } from 'vitest'
import { createNodeRequestFetch, type NodeClientRequest } from '../nodeRequestFetch'
import { PrivateNetworkProxy, type ProxyAuthInfo } from '../privateNetworkProxy'

// autobyteus-661 CR-T6-002: the main process's node requests go through Chromium on the node-request session (whose
// route `PrivateNetworkProxy` sets); the relay's credential answers only the relay's own 407, never as a request header.

class FakeRequest extends EventEmitter {
  headers: Record<string, string> = {}
  written: string[] = []
  ended = false
  aborted = false
  setHeader(name: string, value: string) { this.headers[name] = value }
  write(chunk: string) { this.written.push(chunk) }
  end() { this.ended = true }
  abort() { this.aborted = true }
  /** The answer, after `login` challenges (each answered or not by the fetch). */
  answer(status: number, body: string) {
    const response = new EventEmitter() as EventEmitter & { statusCode: number }
    response.statusCode = status
    this.emit('response', response)
    response.emit('data', Buffer.from(body))
    response.emit('end')
  }
}

const JOINED = { joined: true, addresses: ['100.88.80.80'], relay: { port: 41000, credential: 'relay-credential' } }

const harness = async () => {
  const proxy = new PrivateNetworkProxy({ sessions: [{ setProxy: async () => undefined }], read: async () => JOINED })
  await proxy.refresh()
  const requests: Array<{ options: { method: string; url: string }; request: FakeRequest }> = []
  const fetch = createNodeRequestFetch({
    request: (options) => { const request = new FakeRequest(); requests.push({ options, request }); return request as unknown as NodeClientRequest },
    loginFor: (authInfo) => proxy.loginFor(authInfo),
    routeSettled: () => proxy.settled(),
  })
  const next = async () => { await vi.waitFor(() => expect(requests.length).toBeGreaterThan(0)); return requests.shift()! }
  return { fetch, next }
}

const challenge = (request: FakeRequest, authInfo: ProxyAuthInfo) => {
  const callback = vi.fn()
  request.emit('login', authInfo, callback)
  return callback
}

describe('createNodeRequestFetch', () => {
  it('sends the method, headers and body the caller set, and reads the answer', async () => {
    const h = await harness()
    const pending = h.fetch('http://100.88.80.80:8000/rest/node-access/setup-exchanges', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"setupCode":"c"}',
    })
    const { options, request } = await h.next()
    expect(options).toEqual({ method: 'POST', url: 'http://100.88.80.80:8000/rest/node-access/setup-exchanges' })
    expect(request.headers).toEqual({ 'content-type': 'application/json' })
    expect(request.written).toEqual(['{"setupCode":"c"}'])
    expect(request.ended).toBe(true)
    request.answer(201, '{"credentialId":"owncred_1"}')
    const response = await pending
    expect(response.status).toBe(201)
    expect(response.ok).toBe(true)
    await expect(response.json()).resolves.toEqual({ credentialId: 'owncred_1' })
  })

  it('gives the relay\'s credential only to the relay\'s own 407 on 127.0.0.1, never as a header to the node', async () => {
    const h = await harness()
    const pending = h.fetch('http://100.88.80.80:8000/rest/node-access/owner-credentials/owncred_1', { method: 'DELETE', headers: { authorization: 'Bearer own_docker' } })
    const { request } = await h.next()
    expect(challenge(request, { isProxy: true, host: '127.0.0.1', port: 41000 })).toHaveBeenCalledWith('autobyteus', 'relay-credential')
    // Any other challenge (another proxy, a node's own 401 challenge, a site) gets nothing: the login is cancelled.
    for (const other of [{ isProxy: true, host: '127.0.0.1', port: 41001 }, { isProxy: false, host: '100.88.80.80', port: 8000 }, { isProxy: true, host: '10.0.0.1', port: 41000 }]) {
      const callback = challenge(request, other)
      expect(callback).toHaveBeenCalledTimes(1)
      expect(callback).toHaveBeenCalledWith()
    }
    expect(JSON.stringify(request.headers)).not.toContain('relay-credential')
    expect(request.headers).toEqual({ authorization: 'Bearer own_docker' })
    request.answer(204, '')
    expect((await pending).status).toBe(204)
  })

  it('keeps a refusal\'s status and body (401 NODE_CREDENTIAL_INVALID reaches the caller)', async () => {
    const h = await harness()
    const pending = h.fetch('http://node.test/rest/node-access/owner-credentials', { headers: { authorization: 'Bearer x' } })
    ;(await h.next()).request.answer(401, '{"code":"NODE_CREDENTIAL_INVALID"}')
    const response = await pending
    expect(response).toMatchObject({ status: 401, ok: false })
    await expect(response.json()).resolves.toEqual({ code: 'NODE_CREDENTIAL_INVALID' })
  })

  it('rejects on a network error and aborts on the signal (the timeout)', async () => {
    const h = await harness()
    const failing = h.fetch('http://100.88.80.80:8000/x')
    ;(await h.next()).request.emit('error', new Error('net::ERR_CONNECTION_REFUSED'))
    await expect(failing).rejects.toThrow('net::ERR_CONNECTION_REFUSED')

    const controller = new AbortController()
    const slow = h.fetch('http://100.88.80.80:8000/x', { signal: controller.signal })
    const { request } = await h.next()
    const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' })
    controller.abort(timeout)
    await expect(slow).rejects.toBe(timeout)
    expect(request.aborted).toBe(true)
  })
})
