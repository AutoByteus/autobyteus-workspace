// Stand-in OpenAI-compatible model, no key. A user line "CALL <tool> <json>" becomes that tool call; the turn after a tool
// result repeats the result. Logs the method and the tool, never a body.
const http = require('http'), fs = require('fs')
const textOf = (c) => typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => p.text || '').join('\n') : ''
const log = (line) => fs.appendFileSync('/tmp/e2e1050-stand-in.log', new Date().toISOString() + ' ' + line + '\n')
http.createServer((req, res) => {
  let body = ''
  req.on('data', (d) => { body += d })
  req.on('end', () => {
    const json = { 'content-type': 'application/json' }
    if (req.url.endsWith('/models')) { res.writeHead(200, json); return res.end(JSON.stringify({ object: 'list', data: [{ id: 'stand-in-1050', object: 'model', owned_by: 'test' }] })) }
    if (!req.url.endsWith('/chat/completions')) { res.writeHead(404, json); return res.end('{}') }
    const asked = JSON.parse(body || '{}'), last = (asked.messages || []).at(-1) || {}
    const tools = (asked.tools || []).map((t) => t.function && t.function.name)
    const order = last.role === 'user' && textOf(last.content).match(/^CALL ([A-Za-z0-9_]+) (\{.*\})\s*$/m)
    let message = { role: 'assistant', content: 'Stand-in answer 1050' }
    if (order && !tools.includes(order[1]) && tools.includes('call_tool')) { order[2] = JSON.stringify({ name: order[1], arguments: JSON.parse(order[2]) }); order[1] = 'call_tool' }
    if (order && tools.includes(order[1])) message = { role: 'assistant', content: null, tool_calls: [{ index: 0, id: 'call_' + Date.now() + Math.random().toString(16).slice(2), type: 'function', function: { name: order[1], arguments: order[2] } }] }
    else if (order) message = { role: 'assistant', content: 'NO SUCH TOOL ' + order[1] + '; offered: ' + tools.join(', ') }
    else if (last.role === 'tool') message = { role: 'assistant', content: 'TOOL RESULT:\n' + textOf(last.content) }
    log('chat last=' + last.role + (order ? ' call=' + order[1] : ''))
    const id = 'chatcmpl-1050', created = Math.floor(Date.now() / 1000), model = 'stand-in-1050'
    const usage = { prompt_tokens: 10, completion_tokens: 12, total_tokens: 22 }
    const finish = message.tool_calls ? 'tool_calls' : 'stop'
    if (!asked.stream) { res.writeHead(200, json); return res.end(JSON.stringify({ id, object: 'chat.completion', created, model, usage, choices: [{ index: 0, finish_reason: finish, message }] })) }
    res.writeHead(200, { 'content-type': 'text/event-stream' })
    const send = (extra) => res.write('data: ' + JSON.stringify({ id, object: 'chat.completion.chunk', created, model, ...extra }) + '\n\n')
    send({ choices: [{ index: 0, delta: message, finish_reason: null }] })
    send({ choices: [{ index: 0, delta: {}, finish_reason: finish }] })
    if (asked.stream_options && asked.stream_options.include_usage) send({ choices: [], usage })
    res.end('data: [DONE]\n\n')
  })
}).listen(18150, '127.0.0.1')
