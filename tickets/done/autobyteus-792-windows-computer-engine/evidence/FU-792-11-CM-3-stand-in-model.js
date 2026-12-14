// Stand-in OpenAI-compatible model: fixed reply, no key. Runs inside the AutoByteus distro, fed on stdin.
const http = require('http')
const reply = 'Hello from the stand-in model. Your AutoByteus on Windows is answering.'
http.createServer((req, res) => {
  let body = ''
  req.on('data', d => { body += d })
  req.on('end', () => {
    console.log(new Date().toISOString(), req.method, req.url, body.length)
    const json = { 'content-type': 'application/json' }
    if (req.url.endsWith('/models')) { res.writeHead(200, json); return res.end(JSON.stringify({ object: 'list', data: [{ id: 'stand-in-model', object: 'model', owned_by: 'test' }] })) }
    if (!req.url.endsWith('/chat/completions')) { res.writeHead(404, json); return res.end('{}') }
    const asked = JSON.parse(body || '{}'), id = 'chatcmpl-standin', created = Math.floor(Date.now() / 1000), model = 'stand-in-model'
    const usage = { prompt_tokens: 10, completion_tokens: 12, total_tokens: 22 }
    if (!asked.stream) { res.writeHead(200, json); return res.end(JSON.stringify({ id, object: 'chat.completion', created, model, usage, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: reply } }] })) }
    res.writeHead(200, { 'content-type': 'text/event-stream' })
    const send = extra => res.write('data: ' + JSON.stringify({ id, object: 'chat.completion.chunk', created, model, ...extra }) + '\n\n')
    const chunk = (delta, finish_reason = null) => send({ choices: [{ index: 0, delta, finish_reason }] })
    chunk({ role: 'assistant', content: '' })
    for (const word of reply.split(/(?<= )/)) chunk({ content: word })
    chunk({}, 'stop')
    if (asked.stream_options?.include_usage) send({ choices: [], usage })
    res.end('data: [DONE]\n\n')
  })
}).listen(18089, '127.0.0.1', () => console.log('stand-in model on 127.0.0.1:18089 inside the distro'))
