#!/usr/bin/env node
// autobyteus-801 Phase B driver (delivery engineer). Drives ONE isolated AutoByteus instance over its CDP control port,
// as a user on Settings -> Extensions. Reads the card's visible text only; no value other than visible text is read or kept.
//
//   node ext-driver.mjs <card|install|switch-off|switch-on|remove|eval> --control-port=<n> --out=<folder> [--id=computer-engine]
//        [--label=<name>] [--expr=<js, for eval>]
//
// Each step prints one JSON result, writes <out>/<label or step>.json and a screenshot <out>/<label or step>.png.
import fs from 'node:fs/promises'
import path from 'node:path'

const [step] = process.argv.slice(2)
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback
const port = arg('control-port')
const out = arg('out')
const id = arg('id', 'computer-engine')
const label = arg('label', step)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
const target = targets.find((t) => t.type === 'page' && /renderer\/index\.html/.test(t.url)) ?? targets.find((t) => t.type === 'page')
if (!target) throw new Error(`no page target on port ${port}: ${targets.map((t) => t.type + ':' + t.url.slice(0, 60)).join(', ')}`)
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error('websocket error')) })
let nextId = 0
const pending = new Map()
ws.onmessage = (event) => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) { const { resolve, reject } = pending.get(message.id); pending.delete(message.id); message.error ? reject(new Error(message.error.message)) : resolve(message.result) }
}
const send = (method, params = {}) => new Promise((resolve, reject) => { const messageId = ++nextId; pending.set(messageId, { resolve, reject }); ws.send(JSON.stringify({ id: messageId, method, params })) })
const evaluate = async (expression) => {
  const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (response.exceptionDetails) throw new Error(`page error: ${response.exceptionDetails.exception?.description ?? response.exceptionDetails.text}`)
  return response.result.value
}
const waitFor = async (description, fn, ms = 30000, every = 250) => {
  const deadline = Date.now() + ms
  let last
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value } catch (error) { last = error }
    await sleep(every)
  }
  throw new Error(`Timed out waiting for ${description}${last ? `: ${last.message}` : ''}`)
}

const cardExpr = (cardId) => `(() => {
  const clean = (s) => (s ?? '').replace(/\\s+/g, ' ').trim()
  const one = (suffix) => document.querySelector('[data-testid="extension-' + suffix + '-${cardId}"]')
  const txt = (suffix) => { const e = one(suffix); return e ? clean(e.innerText) : null }
  const card = one('card')
  if (!card) return null
  const sw = one('switch'), install = one('install'), remove = one('remove')
  return {
    text: clean(card.innerText),
    version: txt('version'), state: txt('state'), message: txt('message'), progress: txt('progress'),
    notAvailable: txt('not-available'), updateBadge: txt('update-badge'), needsNewerApp: txt('update-needs-newer-app'),
    installButton: install ? { text: clean(install.innerText), disabled: !!install.disabled } : null,
    removeButton: remove ? { text: clean(remove.innerText), disabled: !!remove.disabled } : null,
    switchChecked: sw ? sw.getAttribute('aria-checked') : null,
    updateButton: !!one('update'), logButton: !!one('log'), pageToggle: !!one('toggle-page'),
  }
})()`
const allCardsExpr = `(() => [...document.querySelectorAll('[data-testid^="extension-card-"]')].map((e) => ({ testid: e.getAttribute('data-testid'), text: e.innerText.replace(/\\s+/g, ' ').trim().slice(0, 700) })))()`
const pageNotesExpr = `(() => { const clean = (s) => (s ?? '').replace(/\\s+/g, ' ').trim(); const o = {}; for (const t of ['extensions-node-line','extensions-catalog-offline','extensions-catalog-unverified','extensions-error','extensions-loading','extensions-owner-note','extensions-browser-note','extensions-voice-note','extensions-network-providers']) { const e = document.querySelector('[data-testid="' + t + '"]'); if (e) o[t] = clean(e.innerText).slice(0, 500) } return o })()`
const card = () => evaluate(cardExpr(id))
const routerPush = (to) => evaluate(`document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(${JSON.stringify(to)}).then(() => true)`)
const click = (suffix) => evaluate(`(() => { const e = document.querySelector('[data-testid="extension-${suffix}-${id}"]'); if (!e) return false; e.click(); return true })()`)
const shot = async () => { const { data } = await send('Page.captureScreenshot', { format: 'png' }); await fs.writeFile(path.join(out, `${label}.png`), Buffer.from(data, 'base64')) }

const result = { step, label, at: new Date().toISOString(), target: target.url.replace(/\?.*$/, '').slice(0, 120) }
try {
  if (step === 'card') {
    result.version = await evaluate('window.electronAPI?.getAppVersion ? window.electronAPI.getAppVersion() : null').catch(() => null)
    await routerPush('/settings?section=extensions')
    const started = Date.now()
    await waitFor('any extension card or a page note', async () => (await evaluate(`document.querySelectorAll('[data-testid^="extension-card-"],[data-testid="extensions-error"],[data-testid="extensions-catalog-offline"]').length`)) > 0, 120000)
    result.firstCardOrNoteMs = Date.now() - started
    await sleep(2500)
    // wait for our card for up to 60 s more, but record absence honestly
    let ours = null
    try { ours = await waitFor(`the ${id} card`, card, 60000) } catch { ours = null }
    result.ourCardFoundAfterMs = ours ? Date.now() - started : null
    result.card = await card()
    result.allCards = await evaluate(allCardsExpr)
    result.pageNotes = await evaluate(pageNotesExpr)
  } else if (step === 'install') {
    result.before = await card()
    const started = Date.now()
    if (!(await click('install'))) throw new Error('no Install button')
    const timeline = []
    let lastKey = ''
    const done = await waitFor('On and ready', async () => {
      const now = await card()
      if (!now) return null
      const key = JSON.stringify([now.progress, now.message, now.state, now.switchChecked, !!now.removeButton, !!now.installButton])
      if (key !== lastKey) { timeline.push({ tMs: Date.now() - started, progress: now.progress, message: now.message, state: now.state, switchChecked: now.switchChecked }); lastKey = key }
      return now.removeButton && !now.progress && now.switchChecked === 'true' && /Stopped|Ready|Running/i.test(`${now.message} ${now.state}`) ? now : null
    }, 1500000, 200)
    result.installMs = Date.now() - started
    result.timeline = timeline
    result.after = done
  } else if (step === 'switch-off' || step === 'switch-on') {
    result.before = await card()
    const started = Date.now()
    if (!(await click('switch'))) throw new Error('no switch')
    const want = step === 'switch-on' ? 'true' : 'false'
    const timeline = []
    let lastKey = ''
    result.after = await waitFor(`switch ${want}`, async () => {
      const now = await card()
      const key = JSON.stringify([now?.progress, now?.message, now?.state, now?.switchChecked])
      if (key !== lastKey) { timeline.push({ tMs: Date.now() - started, progress: now?.progress, message: now?.message, state: now?.state, switchChecked: now?.switchChecked }); lastKey = key }
      return now && now.switchChecked === want && !now.progress ? now : null
    }, 180000, 200)
    result.switchMs = Date.now() - started
    result.timeline = timeline
  } else if (step === 'remove') {
    result.before = await card()
    const started = Date.now()
    if (!(await click('remove'))) throw new Error('no Remove button')
    await waitFor('the confirm button', () => evaluate(`!!document.querySelector('[data-testid="extension-remove-confirm"]')`), 30000)
    result.confirmText = await evaluate(`(() => { const c = document.querySelector('[data-testid="extension-remove-confirm"]'); const box = c.closest('[role="dialog"], .modal, [class*="modal"], [class*="dialog"]') ?? c.parentElement; return (box?.innerText ?? '').replace(/\\s+/g, ' ').trim().slice(0, 600) })()`)
    await evaluate(`document.querySelector('[data-testid="extension-remove-confirm"]').click()`)
    const timeline = []
    let lastKey = ''
    result.after = await waitFor('Install again', async () => {
      const now = await card()
      const key = JSON.stringify([now?.progress, now?.message, now?.state])
      if (key !== lastKey) { timeline.push({ tMs: Date.now() - started, progress: now?.progress, message: now?.message, state: now?.state }); lastKey = key }
      return now && now.installButton ? now : null
    }, 300000, 200)
    result.removeMs = Date.now() - started
    result.timeline = timeline
  } else if (step === 'computers' || step === 'computer-create' || step === 'computer-action') {
    const rowsExpr = `(() => { const clean = (s) => (s ?? '').replace(/\\s+/g, ' ').trim(); return [...document.querySelectorAll('[data-testid^="computer-row-"]')].map((row) => { const cid = row.getAttribute('data-testid').slice('computer-row-'.length); const q = (p) => row.querySelector('[data-testid="' + p + cid + '"]'); return { computerId: cid, text: clean(row.innerText).slice(0, 400), state: q('computer-state-') ? clean(q('computer-state-').innerText) : null, download: row.querySelector('[data-testid="computer-download"]') ? clean(row.querySelector('[data-testid="computer-download"]').innerText) : null, note: q('computer-note-') ? clean(q('computer-note-').innerText) : null, startBtn: !!q('computer-start-'), stopBtn: !!q('computer-stop-'), openBtn: !!q('computer-open-') } }) })()`
    const panelExpr = `(() => { const clean = (s) => (s ?? '').replace(/\\s+/g, ' ').trim(); const o = {}; for (const t of ['computer-engine-panels','computers-empty','computers-error','computers-kept-full','computers-restarting','computer-engine-off','computer-engine-elsewhere','managed-computers']) { const e = document.querySelector('[data-testid="' + t + '"]'); if (e) o[t] = clean(e.innerText).slice(0, 400) } o.newButton = !!document.querySelector('[data-testid="computers-new"]'); return o })()`
    await routerPush('/settings?section=extensions')
    await waitFor('the card', card, 60000)
    await sleep(1500)
    // the panels live in the card's expandable "Show settings" section (ExtensionsManager.vue, slot before-page)
    if (!(await evaluate(`!!document.querySelector('[data-testid="computer-engine-panels"]')`))) {
      result.openedShowSettings = await evaluate(`(() => { const b = document.querySelector('[data-testid="extension-toggle-page-${id}"]'); if (!b) return null; const t = b.innerText.trim(); b.click(); return t })()`)
      await waitFor('the panels', () => evaluate(`!!document.querySelector('[data-testid="computer-engine-panels"]')`), 20000).catch(() => undefined)
      await sleep(1000)
    }
    result.panelBefore = await evaluate(panelExpr)
    result.rowsBefore = await evaluate(rowsExpr)
    if (step === 'computer-create') {
      const name = arg('name', 'cel-one')
      if (!(await evaluate(`(() => { const b = document.querySelector('[data-testid="computers-new"]'); if (!b) return false; b.click(); return true })()`))) throw new Error('no "New computer" button: ' + JSON.stringify(result.panelBefore))
      await waitFor('the form', () => evaluate(`!!document.querySelector('[data-testid="computer-form-name"]')`), 15000)
      await evaluate(`(() => { const el = document.querySelector('[data-testid="computer-form-name"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(name)}); el.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
      const kind = arg('kind', null)
      if (kind) await evaluate(`(() => { const e = document.querySelector('[data-testid="computer-form-kind-${kind}"]'); if (e) { e.click(); const i = e.querySelector('input'); if (i) i.click() } return !!e })()`)
      for (const folder of (arg('folders', '') || '').split(',').filter(Boolean)) {
        await evaluate(`(() => { const e = document.querySelector('[data-testid="computer-form-folder-${folder}"]'); if (!e) return false; const i = e.matches('input') ? e : e.querySelector('input'); (i ?? e).click(); return true })()`)
      }
      await sleep(500)
      result.formText = await evaluate(`(document.querySelector('[data-testid="computer-form"]')?.innerText ?? '').replace(/\\s+/g, ' ').trim().slice(0, 900)`)
      await shot().catch(() => undefined)
      const knownIds = new Set(result.rowsBefore.map((r) => r.computerId))
      const started = Date.now()
      await evaluate(`document.querySelector('[data-testid="computer-form-submit"]').click()`)
      result.submitAt = new Date(started).toISOString()
      if (arg('sample') === 'no') { result.note = 'submit clicked; the app moves to Chat after a create, so readiness is taken from the engine events (docker events, curl probe exit 0)'; throw Object.assign(new Error('__done__'), { done: true }) }
      const timeline = []
      let lastKey = ''
      let newId = null
      const finalRow = await waitFor('the new computer to be ready or fail', async () => {
        const rows = await evaluate(rowsExpr)
        const row = rows.find((r) => !knownIds.has(r.computerId))
        if (row) {
          newId = row.computerId
          const key = JSON.stringify([row.state, row.download, row.note])
          if (key !== lastKey) { timeline.push({ tMs: Date.now() - started, state: row.state, download: row.download, note: row.note }); lastKey = key }
          if (/startFailed|failed/i.test(row.note ?? '') ) return row
          if (/^(Running|Ready)$/i.test(row.state ?? '')) return row
        } else if (Date.now() - started > 20000) {
          const err = await evaluate(`(document.querySelector('[data-testid="computer-form-error"]')?.innerText ?? '')`)
          if (err) return { computerId: null, state: 'form-error', note: err }
        }
        return null
      }, 1500000, 200)
      result.createMs = Date.now() - started
      result.computerId = newId
      result.timeline = timeline
      result.finalRow = finalRow
    } else if (step === 'computer-action') {
      const cid = arg('computer-id')
      const action = arg('action')
      const started = Date.now()
      if (!(await evaluate(`(() => { const b = document.querySelector('[data-testid="computer-${action}-${cid}"]'); if (!b || b.disabled) return false; b.click(); return true })()`))) throw new Error(`no enabled ${action} button for ${cid}`)
      const want = arg('want')
      const timeline = []
      let lastKey = ''
      result.finalRow = await waitFor(`state ${want}`, async () => {
        const row = (await evaluate(rowsExpr)).find((r) => r.computerId === cid)
        if (!row) return null
        const key = JSON.stringify([row.state, row.download, row.note])
        if (key !== lastKey) { timeline.push({ tMs: Date.now() - started, state: row.state, download: row.download, note: row.note }); lastKey = key }
        return new RegExp(`^(${want})$`, 'i').test(row.state ?? '') ? row : null
      }, 600000, 200)
      result.actionMs = Date.now() - started
      result.timeline = timeline
    }
    result.rowsAfter = await evaluate(rowsExpr)
    result.panelAfter = await evaluate(panelExpr)
  } else if (step === 'eval') {
    result.value = await evaluate(arg('expr'))
  } else {
    throw new Error(`unknown step ${step}`)
  }
} catch (error) {
  if (!error.done) result.error = error.message
  result.cardAtError = await card().catch(() => null)
} finally {
  await shot().catch(() => undefined)
}
await fs.writeFile(path.join(out, `${label}.json`), `${JSON.stringify(result, null, 2)}\n`)
console.log(JSON.stringify(result, null, 2))
ws.close()
process.exit(result.error ? 1 : 0)
