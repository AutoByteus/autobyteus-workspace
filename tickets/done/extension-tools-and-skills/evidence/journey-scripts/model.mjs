// Scratch: a scripted LM Studio-compatible model. A message `CASE:<id>` picks /journey/out/script-<id>.json, a list of steps;
// each request answers with the next step's tool call and writes down what the tool before it returned and what was new.
import fs from 'node:fs'; import http from 'node:http'; import { randomUUID } from 'node:crypto'
const MODEL = 'scripted-desktop-model'
const OUT = '/journey/out'
const done = new Map()
const textOf = (c) => typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => typeof p?.text === 'string' ? p.text : '').join('\n') : JSON.stringify(c ?? '')
const events = () => fs.readFileSync('/tmp/window.log', 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
/** A widget of the test window on the screen (maximized below the top bar of an 800 px screen), at fraction fx of its width. */
const widget = (name, fx = 0.5) => {
  const all = events(); const win = all.findLast((e) => e.event === 'window'); const b = all.findLast((e) => e.event === 'bounds' && e.name === name)
  return { x: Math.round(b.x + b.w * fx), y: Math.round(b.y + b.h / 2 + 800 - win.h) }
}
const desktop = (name, args = {}) => ({ name: 'call_tool', args: { name, arguments: args } })
const callFor = (step, results) => {
  if (step.look) return desktop('view_desktop')
  if (step.open) return { name: 'read_file', args: { path: [...results].reverse().map((r) => /"path":\s*\\?"([^"\\]+\.png)/.exec(r)?.[1]).find(Boolean) ?? '/nothing.png' } }
  if (step.click) return desktop('click_on_desktop', widget(step.click))
  if (step.drag) { const from = widget(step.drag, 0.2), to = widget(step.drag, 0.8); return desktop('drag_on_desktop', { x: from.x, y: from.y, toX: to.x, toY: to.y }) }
  if (step.scroll) return desktop('scroll_on_desktop', { ...widget(step.scroll), direction: step.direction, steps: step.steps })
  if (step.type !== undefined) return desktop('type_on_desktop', { text: step.type })
  if (step.keys) return desktop('press_keys_on_desktop', { keys: step.keys })
  return step.call
}
http.createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ models: [{ key: MODEL, max_context_length: 200000, loaded_instances: [{ config: { context_length: 200000 } }] }] })); return
  }
  let raw = ''; for await (const c of req) raw += c
  const body = JSON.parse(raw); const messages = body.messages ?? []
  const hasTools = Array.isArray(body.tools) && body.tools.length > 0
  const id = [...JSON.stringify(messages).matchAll(/CASE:([A-Z0-9-]+)/g)].at(-1)?.[1]
  let call
  if (hasTools && id) {
    const last = messages.map((m) => m.role).lastIndexOf('assistant')
    fs.appendFileSync(`${OUT}/model-new-${id}.jsonl`, JSON.stringify({ t: new Date().toISOString(), new: messages.slice(last + 1).map((m) => textOf(m.content)).join('\n').slice(0, 4000) }) + '\n')
  }
  if (hasTools && id && fs.existsSync(`${OUT}/script-${id}.json`)) {
    const steps = JSON.parse(fs.readFileSync(`${OUT}/script-${id}.json`, 'utf8'))
    const state = done.get(id) ?? { next: 0, results: [] }; done.set(id, state)
    if (state.next > 0 && state.next <= steps.length) {
      const last = messages.map((m) => m.role).lastIndexOf('assistant')
      const result = messages.slice(last + 1).filter((m) => m.role === 'tool').map((m) => textOf(m.content)).at(-1) ?? ''
      state.results.push(result)
      fs.appendFileSync(`${OUT}/model-results-${id}.jsonl`, JSON.stringify({ step: state.next, t: new Date().toISOString(), result: result.slice(0, 1500) }) + '\n')
    }
    for (const part of messages.flatMap((m) => Array.isArray(m.content) ? m.content : []).filter((p) => p?.type === 'image_url').slice(-1)) {
      const data = /^data:image\/png;base64,(.+)$/.exec(part.image_url.url)?.[1]
      if (data) fs.writeFileSync(`${OUT}/model-image-${id}.png`, Buffer.from(data, 'base64'))
    }
    if (state.next < steps.length) call = callFor(steps[state.next], state.results)
    state.next += 1
  }
  const delta = call
    ? { role: 'assistant', tool_calls: [{ index: 0, id: `call-${randomUUID().slice(0, 12)}`, type: 'function', function: { name: call.name, arguments: JSON.stringify(call.args) } }] }
    : { role: 'assistant', content: 'Done.' }
  const chunk = (value, finish) => ({ id: 'scripted', object: 'chat.completion.chunk', created: 1, model: MODEL, choices: [{ index: 0, delta: value, finish_reason: finish }] })
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  res.end(`data: ${JSON.stringify(chunk(delta, null))}\n\ndata: ${JSON.stringify(chunk({}, call ? 'tool_calls' : 'stop'))}\n\ndata: [DONE]\n\n`)
}).listen(8782, '127.0.0.1')
