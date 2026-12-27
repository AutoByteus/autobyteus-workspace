// A scripted OpenAI-compatible model that also lists itself as an LM Studio host. It never reaches a provider.
// It logs each request's path and Authorization header; only made-up keys are ever configured against it.
import http from 'node:http'
import fs from 'node:fs'
const [port, logPath] = process.argv.slice(2)
let counter = 0
const text = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => p?.text ?? '').join(' ') : '')
http.createServer((req, res) => {
  const chunks = []
  req.on('data', (c) => chunks.push(c))
  req.on('end', () => {
    const log = (extra) => fs.appendFileSync(logPath, `${JSON.stringify({ n: counter, method: req.method, url: req.url, auth: req.headers.authorization ?? null, ...extra })}\n`)
    if (req.method === 'GET') {
      log({})
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ object: 'list', data: [{ id: 'fake-model', object: 'model', owned_by: 'test' }],
        models: [{ key: 'fake-model', max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }))
    }
    if (!req.url.includes('/chat/completions')) { log({ unknown: true }); res.writeHead(404); return res.end() }
    const body = JSON.parse(Buffer.concat(chunks).toString() || '{}')
    const messages = body.messages ?? []
    counter += 1
    const last = messages.at(-1) ?? {}
    const content = `FAKE-REPLY ${counter} to: ${text(last.content).replace(/\s+/g, ' ').slice(-80)}`
    log({ model: body.model, messages: messages.length, lastRole: last.role, saw: messages.map((m) => text(m.content)).join(' ').match(/seed-[a-z0-9-]+/g) ?? [] })
    const base = { id: `chatcmpl-${counter}`, created: Math.floor(Date.now() / 1000), model: body.model ?? 'fake-model' }
    const usage = { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30 }
    if (!body.stream) {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ ...base, object: 'chat.completion', usage, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content } }] }))
    }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
    const send = (delta, finish = null) => res.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`)
    send({ role: 'assistant' }); send({ content }); send({}, 'stop')
    res.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [], usage })}\n\n`)
    res.end('data: [DONE]\n\n')
  })
}).listen(Number(port), '127.0.0.1', () => console.log(`fake model on ${port}`))
