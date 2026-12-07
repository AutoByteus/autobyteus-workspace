// A minimal OpenAI-compatible model for the upgrade test (autobyteus-756). It never reaches a provider.
// A user message containing `CALL_TOOL:{"name":...,"arguments":{...}}` (one line) makes the model call that tool;
// a tool result is answered with a short text; anything else is echoed. Usage: node fake-model.mjs <port> <log>
import http from 'node:http'
import fs from 'node:fs'

const [port, logPath] = process.argv.slice(2)
let counter = 0
const text = (content) => (typeof content === 'string' ? content
  : Array.isArray(content) ? content.map((p) => (typeof p?.text === 'string' ? p.text : p?.type ? `[${p.type}]` : '')).join(' ') : '')

const decide = (messages) => {
  const last = messages[messages.length - 1] ?? {}
  if (last.role === 'tool') return { content: `FAKE-TOOL-DONE ${text(last.content).slice(0, 120)}` }
  const body = text(last.content)
  const line = body.split('\n').find((l) => l.includes('CALL_TOOL:'))
  if (line) {
    try {
      const call = JSON.parse(line.slice(line.indexOf('CALL_TOOL:') + 'CALL_TOOL:'.length).trim())
      return { tool: call }
    } catch (error) { return { content: `FAKE-BAD-CALL ${error.message}` } }
  }
  return { content: `FAKE-REPLY to: ${body.replace(/\s+/g, ' ').slice(0, 100)}` }
}

http.createServer((req, res) => {
  const chunks = []
  req.on('data', (c) => chunks.push(c))
  req.on('end', () => {
    if (req.method === 'GET' && req.url.startsWith('/v1/models')) {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ object: 'list', data: [{ id: 'fake-model', object: 'model', owned_by: 'test' }] }))
    }
    if (req.method !== 'POST' || !req.url.startsWith('/v1/chat/completions')) { res.writeHead(404); return res.end() }
    const body = JSON.parse(Buffer.concat(chunks).toString() || '{}')
    const messages = body.messages ?? []
    const answer = decide(messages)
    counter += 1
    fs.appendFileSync(logPath, `${JSON.stringify({ n: counter, stream: !!body.stream, messages: messages.length,
      tools: (body.tools ?? []).map((t) => t.function?.name), last: messages.at(-1)?.role, answer })}\n`)
    const base = { id: `chatcmpl-${counter}`, created: Math.floor(Date.now() / 1000), model: body.model ?? 'fake-model' }
    const usage = { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30 }
    const toolCalls = answer.tool ? [{ index: 0, id: `call_${Date.now()}_${counter}`, type: 'function',
      function: { name: answer.tool.name, arguments: JSON.stringify(answer.tool.arguments ?? {}) } }] : null
    const finish = toolCalls ? 'tool_calls' : 'stop'
    if (!body.stream) {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ ...base, object: 'chat.completion', usage,
        choices: [{ index: 0, finish_reason: finish, message: { role: 'assistant', content: answer.content ?? null, ...(toolCalls ? { tool_calls: toolCalls } : {}) } }] }))
    }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
    const send = (delta, finishReason = null) => res.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [{ index: 0, delta, finish_reason: finishReason }] })}\n\n`)
    send({ role: 'assistant' })
    if (toolCalls) send({ tool_calls: toolCalls })
    else send({ content: answer.content })
    send({}, finish)
    res.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [], usage })}\n\n`)
    res.end('data: [DONE]\n\n')
  })
}).listen(Number(port), '127.0.0.1', () => console.log(`fake model on ${port}`))
