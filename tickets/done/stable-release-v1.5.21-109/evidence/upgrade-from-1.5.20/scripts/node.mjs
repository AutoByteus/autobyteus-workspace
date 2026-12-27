// The node's own API, called from inside its container over loopback.
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'

export const BASE = 'http://127.0.0.1:8000'
export const WS = 'ws://127.0.0.1:8000'
const owner = fs.readFileSync('/root/abt/owner', 'utf8').trim()
const auth = { authorization: `Bearer ${owner}` }

export async function gql(query, variables = {}) {
  const response = await fetch(`${BASE}/graphql`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })
  const body = await response.json().catch(() => null)
  if (response.status !== 200 || body?.errors) throw new Error(`GraphQL ${response.status}: ${JSON.stringify(body?.errors ?? body).slice(0, 700)}`)
  return body.data
}

export async function rest(method, route, body) {
  const response = await fetch(`${BASE}${route}`, { method, headers: body ? { ...auth, 'content-type': 'application/json' } : auth, body: body ? JSON.stringify(body) : undefined })
  const text = await response.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* not JSON */ }
  return { status: response.status, json, text: json ? undefined : text.slice(0, 2000) }
}

/** Send one message over a run stream; resolves when the stream has been quiet for a while. */
export function talk(path, payload, { quietMs = 4000, maxMs = 60000 } = {}) {
  const messageId = randomUUID()
  const full = { context_file_paths: [], image_urls: [], message_id: messageId, dedupe_key: messageId, ...payload }
  return new Promise((resolve) => {
    const socket = new WebSocket(`${WS}${path}?access_token=${owner}`)
    const types = []
    const problems = []
    let sent = false
    let quiet = null
    const done = (why) => { clearTimeout(quiet); clearTimeout(limit); try { socket.close() } catch {} resolve({ why, sent, types: [...new Set(types)], problems: problems.slice(0, 6) }) }
    const limit = setTimeout(() => done('limit'), maxMs)
    const send = () => { if (sent) return; sent = true; socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: full })) }
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data)
      types.push(message.type)
      const body = JSON.stringify(message.payload ?? {})
      if (/ERROR|REJECT/i.test(message.type) || /"state":"(rejected|failed)"/.test(body)) problems.push(`${message.type} ${body.slice(0, 300)}`)
      if (!sent && (message.type === 'CONNECTED' || /SNAPSHOT/.test(message.type))) setTimeout(send, 300)
      if (sent) { clearTimeout(quiet); quiet = setTimeout(() => done('quiet'), quietMs) }
    }
    socket.onclose = (event) => done(`closed ${event.code}`)
    setTimeout(send, 3000)
  })
}
