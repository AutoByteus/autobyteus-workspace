// Runs requests from inside an isolated instance's window over CDP, so they carry the app's own node
// credential exactly as the product's requests do. `connect(controlPort)` returns { evaluate, gql, rest, close }.
export async function connect(controlPort) {
  const targets = await (await fetch(`http://127.0.0.1:${controlPort}/json/list`)).json()
  const page = targets.find((t) => t.type === 'page' && t.url.includes('renderer'))
  if (!page) throw new Error('no app window')
  const socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error('cdp socket failed')) })
  let id = 0
  const waiting = new Map()
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data)
    const entry = waiting.get(message.id)
    if (entry) { waiting.delete(message.id); message.error ? entry.reject(new Error(message.error.message)) : entry.resolve(message.result) }
  }
  const send = (method, params) => new Promise((resolve, reject) => {
    id += 1; waiting.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async (fn, arg) => {
    const result = await send('Runtime.evaluate', { expression: `(${fn})(${JSON.stringify(arg ?? null)})`, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'page error')
    return result.result.value
  }
  return { evaluate, send, close: () => socket.close() }
}

/** The calls against one node, from the window. */
export function nodeClient(page, baseUrl) {
  const gql = async (query, variables) => {
    const answer = await page.evaluate(async ({ url, query, variables }) => {
      const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })
      return { status: response.status, body: await response.json().catch(() => null) }
    }, { url: `${baseUrl}/graphql`, query, variables: variables ?? {} })
    if (answer.status !== 200 || answer.body?.errors) throw new Error(`GraphQL ${answer.status}: ${JSON.stringify(answer.body?.errors ?? answer.body).slice(0, 600)}`)
    return answer.body.data
  }
  const rest = (method, route, body) => page.evaluate(async ({ url, method, body }) => {
    const response = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
    const text = await response.text()
    let json = null
    try { json = JSON.parse(text) } catch { /* not JSON */ }
    return { status: response.status, json, text: json ? undefined : text.slice(0, 2000) }
  }, { url: `${baseUrl}${route}`, method, body: body ?? null })
  return { gql, rest }
}
