// Send one message over a run stream from the window; resolves when the stream has been quiet for a while.
import { randomUUID } from 'node:crypto'
export async function talk(page, url, payload, { quietMs = 4000, maxMs = 60000 } = {}) {
  const messageId = randomUUID()
  const full = { context_file_paths: [], image_urls: [], message_id: messageId, dedupe_key: messageId, ...payload }
  return page.evaluate(({ url, full, quietMs, maxMs }) => new Promise((resolve) => {
    const socket = new WebSocket(url)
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
  }), { url, full, quietMs, maxMs })
}

/** Upload one made-up file as a draft attachment and move it to its final owner. */
export async function attach(page, base, draftOwner, finalOwner, name, text) {
  return page.evaluate(async ({ base, draftOwner, finalOwner, name, text }) => {
    const form = new FormData()
    form.append('owner', JSON.stringify(draftOwner))
    form.append('file', new Blob([text], { type: 'text/plain' }), name)
    const uploaded = await (await fetch(`${base}/rest/context-files/upload`, { method: 'POST', body: form })).json()
    if (!uploaded.storedFilename) throw new Error(JSON.stringify(uploaded))
    const finalized = await (await fetch(`${base}/rest/context-files/finalize`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ draftOwner, finalOwner, attachments: [{ storedFilename: uploaded.storedFilename, displayName: name }] }) })).json()
    if (!finalized.attachments) throw new Error(JSON.stringify(finalized))
    return finalized.attachments[0]
  }, { base, draftOwner, finalOwner, name, text })
}
