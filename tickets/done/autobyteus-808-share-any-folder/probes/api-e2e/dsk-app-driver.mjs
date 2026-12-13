#!/usr/bin/env node
// API/E2E (autobyteus-808 DSK-APP) temporary probe: drives an isolated packaged AutoByteus over its CDP control port as a
// user on Settings → Extensions (the Computer Engine card and its Shared folders and Computers panels) and Settings → Nodes
// (adapted from autobyteus-770's ui01-driver.mjs). One step per call; each prints one JSON result and writes
// DSK-APP-<step>[-<label>].json and a screenshot under --out. Only visible text, node names and IDs are kept: no credential,
// access code or setup code is read.
//
//   node dsk-app-driver.mjs install --control-port=<n> --out=<dir>
//   node dsk-app-driver.mjs create --name=<name> --kind=<plain|autobyteus> --control-port=<n> --out=<dir>
//   node dsk-app-driver.mjs nodes --label=<label> --control-port=<n> --out=<dir>
//   node dsk-app-driver.mjs open-autobyteus --name=<name> --control-port=<n> --out=<dir>
// Diagnostic transcript, not a CI test: open-autobyteus also tries the zero-agent UXJ-007 mock. This times out
// *after* Open on a populated node. For the shipped Daily Assistant, inspect that same window next with:
//   node dsk-app-driver.mjs agents --name=<name> --control-port=<n> --out=<dir>
// See DSK-APP-receipts for the cross-step checks. The first install was run before adding showSettings().
//   node dsk-app-driver.mjs delete --name=<name> --control-port=<n> --out=<dir>
//   node dsk-app-driver.mjs remove-engine --control-port=<n> --out=<dir>
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire('/private/tmp/ab808z/autobyteus-web/package.json')
const { chromium } = require('playwright-core')
const [step] = process.argv.slice(2)
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback
const out = arg('out')
const label = arg('label', arg('name', ''))
const id = 'computer-engine'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const result = { step, label, at: new Date().toISOString() }
const receipt = JSON.parse(await fs.readFile('/private/tmp/ab808t/desktop-start.json','utf8'))
assert.equal(receipt.controlPort,Number(arg('control-port')))
assert.equal(receipt.dataRoot,'/private/tmp/ab808i')
assert(receipt.executablePath.startsWith('/private/tmp/ab808z/autobyteus-web/electron-dist/'))
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${arg('control-port')}`)
const pages = () => browser.contexts().flatMap((context) => context.pages())
const contextOf = (candidate) => candidate.evaluate(() => window.electronAPI?.getWindowContext?.()).catch(() => null)
let page = null
for (const candidate of pages()) if ((await contextOf(candidate))?.entryId === 'embedded-local') page = candidate
if (!page) throw new Error(`no main window; pages: ${pages().map((p) => p.url().slice(0, 80)).join(', ')}`)
const waitFor = async (description, fn, ms = 30000) => {
  const deadline = Date.now() + ms
  let last
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value } catch (error) { if (error.terminal) throw error; last = error }
    await sleep(250)
  }
  throw new Error(`Timed out waiting for ${description}${last ? `: ${last.message}` : ''}`)
}
const testid = (value) => page.locator(`[data-testid="${value}"]`).first()
const textOf = async (value) => ((await testid(value).count()) ? (await testid(value).innerText()).replace(/\s+/g, ' ').trim() : null)
const routerPush = (target) => page.evaluate((to) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(to), target)
const card = async () => ({
  state: await textOf(`extension-state-${id}`), message: await textOf(`extension-message-${id}`), progress: await textOf(`extension-progress-${id}`),
  install: (await testid(`extension-install-${id}`).count()) > 0, remove: (await testid(`extension-remove-${id}`).count()) > 0,
  switchOn: (await testid(`extension-switch-${id}`).count()) ? await testid(`extension-switch-${id}`).getAttribute('aria-checked') : null,
})
/** The desktop's node entries (Settings → Nodes' list): name, node ID, address and kind; no credential. */
const nodeEntries = () => page.evaluate(() => {
  const pinia = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia
  return (pinia.state.value.nodeStore?.nodes ?? []).map((entry) => ({ id: entry.id, name: entry.name, nodeId: entry.nodeId ?? null, baseUrl: entry.baseUrl, nodeType: entry.nodeType }))
})
/** The Computers panel's rows: ID, name and state as shown. */
const computerRows = async () => {
  const rows = page.locator('[data-testid^="computer-row-"]')
  const list = []
  for (let i = 0; i < await rows.count(); i += 1) {
    const row = rows.nth(i)
    const computerId = (await row.getAttribute('data-testid')).slice('computer-row-'.length)
    list.push({ computerId, text: (await row.innerText()).replace(/\s+/g, ' ').trim(), state: await textOf(`computer-state-${computerId}`) })
  }
  return list
}
const rowNamed = async (name) => (await computerRows()).find((row) => row.text.startsWith(name) || row.text.includes(` ${name} `) || row.text.includes(name)) ?? null
const showSettings = async () => {
  const toggle = testid(`extension-toggle-page-${id}`)
  await toggle.waitFor({state:'visible'})
  if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click()
  await testid('computers-new').waitFor({state:'visible'})
}
const toExtensions = async () => {
  await routerPush('/settings?section=extensions')
  await waitFor('the Computer Engine card', async () => (await page.locator(`[data-testid="extension-card-${id}"]`).count()) > 0, 60000)
  await sleep(800)
  if (step !== 'install') await showSettings()
}
const save = async (name, value) => {
  await fs.mkdir(out, { recursive: true })
  await fs.writeFile(path.join(out, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`)
}

const fileName = `DSK-APP-${step}${label ? `-${label}` : ''}`
try {
  if (step === 'install') {
    await toExtensions()
    result.before = await card()
    const started = Date.now()
    await testid(`extension-install-${id}`).click()
    const seen = []
    result.after = await waitFor('On and Ready', async () => {
      const now = await card()
      for (const value of [now.progress, now.message, now.state]) if (value && !seen.includes(value)) seen.push(value)
      return now.remove && !now.progress && now.switchOn === 'true' && /Stopped|Running/i.test(`${now.message} ${now.state}`) ? now : null
    }, 900000)
    result.installMs = Date.now() - started
    result.seen = seen
  }
  if (step === 'install' || step === 'panels') {
    await showSettings()
    result.root = await textOf('shared-folder-row-root')
    result.panels = (await testid('computer-engine-panels').count()) > 0
    result.rootOpen = await testid('shared-folder-open-root').isVisible()
    assert(result.panels && result.rootOpen)
  } else if (step === 'create' || step === 'screen') {
    await toExtensions()
    if (step === 'screen') {
      const row = await waitFor('kept row', () => rowNamed(arg('name')))
      await testid(`computer-open-${row.computerId}`).click()
    } else {
      await testid('computers-new').click()
      await testid('computer-form-name').fill(arg('name'))
      await testid(`computer-form-kind-${arg('kind')}`).click()
      result.form = (await testid('computer-form').innerText()).replace(/\s+/g, ' ').trim()
      await testid('computer-form-submit').click()
    }
    const started = Date.now()
    const tile = page.locator('[data-testid="desktop-tile"]').filter({
      has: page.locator('[data-testid="desktop-tile-title"]', {hasText:arg('name')})
    }).first()
    // On create the screen opens as soon as the computer runs, which unmounts Settings.
    const shown = await waitFor(`${arg('name')} screen`, async () => {
      if (await tile.isVisible()) return true
      const found = await rowNamed(arg('name'))
      const problem = await textOf('computer-form-error')
      if (problem || (found && /stopped/i.test(found.state ?? '') && await testid(`computer-note-${found.computerId}`).count()))
        throw Object.assign(new Error(problem || found.text), {terminal:true})
      return null
    }, 1200000)
    assert(shown)
    result.readyMs = Date.now() - started
    const canvas = tile.locator('.vnc-display canvas').first()
    await tile.locator('[data-testid="desktop-tile-mode"]').waitFor({state:'visible', timeout:60000})
    await canvas.waitFor({state:'visible', timeout:60000})
    result.screen = await waitFor('rendered desktop', async () => {
      const dim = await canvas.evaluate(el => ({width: el.width,height:el.height}))
      return dim.width > 100 && dim.height > 100 ? dim : null
    })
    result.title = await tile.locator('[data-testid="desktop-tile-title"]').innerText()
    result.target = await tile.getAttribute('data-desktop-target')
    result.mode = await tile.locator('[data-testid="desktop-tile-mode"]').innerText()
    assert.match(result.target, /^cmp_/)
    await sleep(900)
    await page.screenshot({path:path.join(out,fileName+'-screen.png')})
    await toExtensions()
    result.row = await waitFor('the same running computer in Settings', async () => {
      const row = await rowNamed(arg('name'))
      return row?.computerId === result.target && /running/i.test(row.state) ? row : null
    })
    // DS-012: once it runs, this desktop adds its node (the access code, as Add node by code).
    if (arg('kind') === 'autobyteus') {
      result.entry = await waitFor('its node in the list', async () => (await nodeEntries()).find((entry) => entry.name === arg('name')) ?? null, 180000)
    }
    result.nodes = await nodeEntries()
  } else if (step === 'nodes') {
    result.nodes = await nodeEntries()
    await routerPush('/nodes?nodeTab=manage')
    await testid('node-manager-panel-manage').waitFor({state:'visible'})
    if (arg('absent')) {
      for (const id of ['node-list-empty','paired-list-empty']) {
        await testid(id).waitFor({state:'visible'})
        result[id] = await textOf(id)
      }
    } else await page.locator('[data-testid^="node-row-"]').first().waitFor({state:'visible'})
    if (arg('present')) await page.locator('[data-testid^="node-computer-label-"]').first().waitFor({state:'visible'})
    await sleep(1500)
    const rows = page.locator('[data-testid^="node-row-"]')
    result.rows = []
    for (let i = 0; i < await rows.count(); i += 1) result.rows.push((await rows.nth(i).innerText()).replace(/\s+/g, ' ').trim())
    result.computerLabels = await page.locator('[data-testid^="node-computer-label-"]').allInnerTexts()
    const present = arg('present')
    const absent = arg('absent')
    if (present) {
      assert(result.nodes.some(entry=>entry.name === present))
      assert(result.rows.some(text=>text.includes(present)))
      assert(result.computerLabels.length)
    }
    if (absent) {
      assert(!result.nodes.some(entry=>entry.name===absent))
      assert(!result.rows.some(text=>text.includes(absent)))
    }
  } else if (step === 'stop') {
    await toExtensions()
    const row = await rowNamed(arg('name'))
    assert(row)
    await testid(`computer-stop-${row.computerId}`).click()
    result.stopped = await waitFor('Stopped', async () => {
      const current = await rowNamed(arg('name'))
      return current && /stopped/i.test(current.state) ? current : null
    },120000)
    result.nodes = await nodeEntries()
    assert(result.nodes.some(entry=>entry.name===arg('name')))
  } else if (step === 'agents') {
    const entry = (await nodeEntries()).find(entry => entry.name === arg('name'))
    assert(entry)
    for (const candidate of pages()) {
      if ((await contextOf(candidate))?.entryId !== entry.id) continue
      result.entry = entry
      const route = () => candidate.evaluate(() => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.currentRoute.value.path)
      result.initial = await route()
      if (result.initial !== '/agents') await candidate.getByText('Agents',{exact:true}).first().click()
      await waitFor('Agents page', async () => (await route()) === '/agents')
      await sleep(2500)
      result.agents = (await candidate.locator('body').innerText()).replace(/\s+/g,' ').slice(0,600)
      result.builtin = await candidate.getByText('Daily Assistant',{exact:true}).first().isVisible()
      result.empty = await candidate.getByTestId('computer-agents-empty').isVisible()
      await candidate.screenshot({path:path.join(out,fileName+'-agents.png')})
      assert(result.builtin && !result.empty)
      break
    }
    assert(result.entry)
  } else if (step === 'open-autobyteus') {
    await toExtensions()
    const row = await rowNamed(arg('name'))
    if (!row) throw new Error(`no row named ${arg('name')}`)
    const before = pages().length
    await testid(`computer-${row.computerId}-more`).click()
    await testid(`computer-${row.computerId}-open-autobyteus`).click()
    const opened = await waitFor('its own window', async () => {
      for (const candidate of pages()) {
        const context = await contextOf(candidate)
        if (context && context.entryId !== 'embedded-local') return { candidate, context }
      }
      return null
    }, 120000)
    result.windowsBefore = before
    result.windowContext = { entryId: opened.context.entryId, nodeType: opened.context.nodeType ?? null }
    result.entry = (await nodeEntries()).find((entry) => entry.id === opened.context.entryId) ?? null
    await opened.candidate.waitForLoadState('load').catch(() => undefined)
    await sleep(4000)
    assert.equal(result.entry?.name,arg('name'))
    result.windowTitle = await opened.candidate.title().catch(() => null)
    result.windowText = (await opened.candidate.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').trim().slice(0, 300)
    await opened.candidate.screenshot({ path: path.join(out, `${fileName}-window.png`) }).catch(() => undefined)
    const empty = opened.candidate.getByTestId('computer-agents-empty')
    await empty.waitFor({state:'visible', timeout:45000})
    result.empty = (await empty.innerText()).replace(/\s+/g,' ').trim()
    assert(result.empty.includes(arg('name')+' has no agents yet'))
    assert.equal(await empty.getByTestId('computer-agents-new').innerText(),'New agent')
  } else if (step === 'delete') {
    await toExtensions()
    const row = await rowNamed(arg('name'))
    if (!row) throw new Error(`no row named ${arg('name')}`)
    result.row = row
    result.entryBefore = (await nodeEntries()).find((entry) => entry.name === arg('name')) ?? null
    await testid(`computer-${row.computerId}-more`).click()
    await testid(`computer-${row.computerId}-delete`).click()
    result.dialog = (await testid('computer-delete-dialog').innerText()).replace(/\s+/g, ' ').trim()
    const started = Date.now()
    await testid('computer-delete-confirm').click()
    await waitFor('the row gone', async () => !(await rowNamed(arg('name'))), 120000)
    result.entryAfter = await waitFor('its node entry gone', async () => ((await nodeEntries()).some((entry) => entry.name === arg('name')) ? null : 'gone'), 60000)
    result.deleteMs = Date.now() - started
    result.nodes = await nodeEntries()
  } else if (step === 'remove-engine') {
    await toExtensions()
    result.rows = await computerRows()
    result.nodesBefore = await nodeEntries()
    await testid(`extension-remove-${id}`).click()
    result.question = (await page.locator('#extension-remove-text').innerText()).replace(/\s+/g, ' ').trim()
    result.keptNamed = (await testid('engine-remove-kept').count()) ? await testid('engine-remove-kept').locator('li').allInnerTexts() : []
    await page.screenshot({ path: path.join(out, `${fileName}-question.png`) }).catch(() => undefined)
    const started = Date.now()
    await testid('extension-remove-confirm').click()
    result.after = await waitFor('Install again', async () => { const now = await card(); return now.install ? now : null }, 300000)
    result.removeMs = Date.now() - started
    await sleep(3000)
    result.nodesAfter = await nodeEntries()
    const wanted = arg('present')
    if (wanted) {
      assert(result.nodesBefore.some(entry=>entry.name===wanted))
      assert(result.keptNamed.some(name=>name.includes(wanted)))
      assert(!result.nodesAfter.some(entry=>entry.name===wanted))
    }
  } else {
    throw new Error(`unknown step ${step}`)
  }
  result.ok = true
} catch (error) {
  result.ok = false
  result.error = String(error?.message ?? error).slice(0, 600)
} finally {
  await page.screenshot({ path: path.join(out, `${fileName}.png`) }).catch(() => undefined)
  await save(fileName, result).catch(() => undefined)
  console.log(JSON.stringify(result))
  // No browser.close(): the app is the instance's own; the process exit drops this CDP connection only.
  process.exit(result.ok ? 0 : 1)
}
