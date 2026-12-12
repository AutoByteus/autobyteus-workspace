#!/usr/bin/env node
// API/E2E (autobyteus-770 UI-01) temporary probe: drives an isolated packaged AutoByteus over its CDP control port, as
// a user on Settings → Extensions, for the Computer Engine card (adapted from autobyteus-516's packaged-driver.mjs).
//
//   node ui01-driver.mjs <card|install|remove> --control-port=<n> --out=<evidence folder>
//
// card: the card's text before Install. install: presses Install and samples the card until it is On and Ready (each
// distinct progress text kept). remove: presses Remove, confirms, waits for Install to come back. Each step prints one
// JSON result, writes it as UI-01-<step>.json and a screenshot UI-01-<step>.png under --out. No value is read or kept
// beyond the card's visible text.
import fs from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire('/private/tmp/ab770w/autobyteus-web/package.json')
const { chromium } = require('playwright-core')
const [step] = process.argv.slice(2)
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback
const out = arg('out')
const id = 'computer-engine'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const result = { step, at: new Date().toISOString() }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${arg('control-port')}`)
const pages = browser.contexts().flatMap((context) => context.pages())
let page = null
for (const candidate of pages) {
  const context = await candidate.evaluate(() => window.electronAPI?.getWindowContext?.()).catch(() => null)
  if (context?.entryId === 'embedded-local') page = candidate
}
if (!page) throw new Error(`no main window; pages: ${pages.map((p) => p.url().slice(0, 80)).join(', ')}`)
const waitFor = async (description, fn, ms = 30000) => {
  const deadline = Date.now() + ms
  let last
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value } catch (error) { last = error }
    await sleep(250)
  }
  throw new Error(`Timed out waiting for ${description}${last ? `: ${last.message}` : ''}`)
}
const tid = (suffix) => page.locator(`[data-testid="extension-${suffix}-${id}"]`).first()
const textOf = async (suffix) => ((await tid(suffix).count()) ? (await tid(suffix).innerText()).replace(/\s+/g, ' ').trim() : null)
const card = async () => ({
  text: (await page.locator(`[data-testid="extension-card-${id}"]`).first().innerText()).replace(/\s+/g, ' ').trim(),
  state: await textOf('state'), message: await textOf('message'), progress: await textOf('progress'), version: await textOf('version'),
  install: (await tid('install').count()) > 0, remove: (await tid('remove').count()) > 0,
  switchOn: (await tid('switch').count()) ? await tid('switch').getAttribute('aria-checked') : null,
})
const routerPush = (target) => page.evaluate((to) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(to), target)
await routerPush('/settings?section=extensions')
await waitFor('the Computer Engine card', async () => (await page.locator(`[data-testid="extension-card-${id}"]`).count()) > 0, 60000)
await sleep(800)
try {
  if (step === 'card') {
    result.card = await card()
  } else if (step === 'install') {
    result.before = await card()
    const started = Date.now()
    await tid('install').click()
    const seen = []
    const done = await waitFor('On and Ready', async () => {
      const now = await card()
      for (const value of [now.progress, now.message, now.state]) if (value && !seen.includes(value)) seen.push(value)
      return now.remove && !now.progress && now.switchOn === 'true' && /Stopped|Ready|Running/i.test(`${now.message} ${now.state}`) ? now : null
    }, 600000)
    result.installMs = Date.now() - started
    result.seen = seen
    result.after = done
  } else if (step === 'remove') {
    result.before = await card()
    await tid('remove').click()
    await page.locator('[data-testid="extension-remove-confirm"]').click({ timeout: 30000 })
    const started = Date.now()
    result.after = await waitFor('Install again', async () => { const now = await card(); return now.install ? now : null }, 300000)
    result.removeMs = Date.now() - started
  } else {
    throw new Error(`unknown step ${step}`)
  }
} finally {
  await page.screenshot({ path: path.join(out, `UI-01-${step}.png`) }).catch(() => undefined)
}
await fs.writeFile(path.join(out, `UI-01-${step}.json`), `${JSON.stringify(result, null, 2)}\n`)
console.log(JSON.stringify(result))
process.exit(0)
