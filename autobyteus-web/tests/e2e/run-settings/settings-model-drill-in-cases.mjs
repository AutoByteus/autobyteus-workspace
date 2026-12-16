// autobyteus-863 AC-002–004, QR-001. Reuse the members probe's stopped Team, real workspace and owned stack.
// Requires Chrome and pnpm -C autobyteus-server-ts build. No live gate: scripted Codex discovery only.
// pnpm -C autobyteus-web test:e2e:settings-model-drill-in [--output-dir <fresh dir>]
// test-catalog-run: --cases MENU-863
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'

const models = ['gpt-5.6-luna', 'gpt-5.6-mini', 'gpt-5.6-instant', 'gpt-5.5', 'gpt-5.4',
  'gpt-5.4-mini', 'gpt-5.3-codex', 'gpt-5.2-codex', 'gpt-5.1-codex', 'gpt-5.1-mini',
  'gpt-5', 'gpt-5-mini', 'gpt-4.1', 'gpt-4.1-mini']

export async function settingsMenuEnvironment(root, serverDir) {
  const codex = path.join(root, 'codex')
  await fs.symlink(path.join(serverDir, 'tests/fixtures/agent-runtimes-fake-cli.mjs'), codex)
  await fs.writeFile(path.join(root, 'codex-account'), 'signedIn')
  await fs.writeFile(path.join(root, 'codex-models'), models.join(','))
  return { CODEX_APP_SERVER_COMMAND: codex, FAKE_RUNTIME_STATE_DIR: root }
}

const sel = id => `[data-test="${id}"]`
const box = async locator => {
  await locator.waitFor()
  return locator.evaluate(el => {
    const { left, top, right, bottom } = el.getBoundingClientRect()
    return [left, top, right, bottom]
  })
}
function inside([x, y, r, b], [left, top, right, bottom], what) {
  assert(x >= left && y >= top && r <= right && b <= bottom && r > x && b > y,
    `${what} [${x},${y},${r},${b}] outside [${left},${top},${right},${bottom}]`)
}

async function checkList(list, menuBox) {
  const viewport = list.locator('..')
  const bounds = await box(viewport)
  inside(bounds, menuBox, 'scroll viewport')
  const rows = list.getByRole('menuitemradio')
  assert.equal(await rows.count(), models.length)
  const names = []
  for (const row of await rows.all()) {
    await row.scrollIntoViewIfNeeded()
    const label = row.locator(sel('chat-model-option-label'))
    const id = (await row.getAttribute('data-test')).slice('chat-model-option-'.length)
    const name = id.toUpperCase() // scripted Codex displayName
    const text = await label.innerText()
    assert(text.startsWith(name))
    assert((await row.getAttribute('title')).includes(text))
    // The node appends default reasoning metadata, which may ellipsize. Measure the actual
    // display name, not the width of the containing span or the optional metadata.
    const { rect, visible } = await label.evaluate((el, length) => {
      const range = document.createRange()
      range.setStart(el.firstChild, 0)
      range.setEnd(el.firstChild, length)
      const r = range.getBoundingClientRect()
      const reserve = el.scrollWidth > el.clientWidth ? parseFloat(getComputedStyle(el).fontSize) : 0
      const hit = x => el.contains(document.elementFromPoint(x, r.y + r.height / 2))
      return { rect: [r.left, r.top, r.right, r.bottom],
        visible: r.right + reserve <= el.getBoundingClientRect().right + 0.5 && hit(r.left + 1) && hit(r.right - 1) }
    }, name.length)
    inside(await box(row), bounds, name)
    inside(rect, bounds, name)
    assert(visible, `${name} clipped or obscured`)
    names.push({ name, text, rect })
  }
  assert.deepEqual(names.map(item => item.name.toLowerCase()).sort(), [...models].sort())
  const scrollTop = await viewport.evaluate(el => el.scrollTop)
  assert(scrollTop > 0, 'last model must require scrolling')
  return { bounds, names, scrollTop }
}

async function checkWidth(page, member, shot, kinds, width, height) {
  await page.setViewportSize({ width, height })
  const item = id => page.locator(sel(id))
  const right = item('workspace-right-panel')
  await right.locator('[data-tab-name="progress"]').click()
  await right.locator(sel('background-tasks-header')).waitFor()
  const center = await box(item('workspace-center-pane'))
  const runs = await box(item('app-left-panel-run-history'))
  const activity = await box(right)
  assert(runs[2] <= center[0] && center[2] <= activity[0], 'both docks flank the center')
  for (const panel of [runs, center, activity]) inside(panel, [0, 0, width, height], 'panel')
  assert.equal(await member.getAttribute('aria-selected'), 'true')
  await item('workspace-center-pane').getByRole('heading', { name: /^(Team|Agent) Configuration$/ }).waitFor()
  assert.equal(await item('run-subject-name').innerText(), 'worker')
  assert.equal(await item('run-subject-status').getAttribute('data-status'), 'stopped')
  assert.equal(await item('run-settings-switch-agent').getAttribute('aria-pressed'), 'true')
  const trigger = item('existing-run-subject-card').locator(sel('chat-model-trigger'))
  const menu = item('chat-model-menu')
  const runtime = item('chat-runtime-codex_app_server')
  const back = menu.locator(sel('chat-model-drill-back'))
  const list = menu.locator(sel('chat-model-list-codex_app_server'))
  const save = item('save-existing-model-config')
  const capture = state => shot(page, `MENU-863-${width}-${state}`)
  assert.equal(await save.count(), 0)
  const before = await trigger.getAttribute('title')
  await trigger.click()
  // Runtime checks finish independently. Measure once every row the node offers is present.
  for (const kind of kinds) await menu.locator(sel(`chat-runtime-${kind}`)).waitFor()
  await runtime.hover()
  assert.equal(await item('chat-model-submenu').count(), 0)
  const runtimes = await box(menu)
  inside(runtimes, center, 'runtime menu')
  for (const row of await menu.getByRole('menuitem').all()) inside(await box(row), runtimes, 'runtime')
  await capture('runtimes')
  await runtime.click()
  await list.waitFor()
  assert.equal(await back.innerText(), 'Codex App Server')
  assert.equal(await runtime.count(), 0)
  assert.equal(await item('chat-model-submenu').count(), 0)
  const drilled = await box(menu)
  inside(drilled, center, 'model menu')
  inside(await box(back), drilled, 'back')
  await capture('models')
  const options = await checkList(list, drilled)
  await capture('last')
  await list.getByRole('menuitemradio').last().click()
  await menu.waitFor({ state: 'detached' })
  await save.waitFor()
  assert(await save.isEnabled())
  const title = await trigger.getAttribute('title')
  assert.notEqual(title, before)
  assert.equal(title, options.names.at(-1).text + ' · Codex App Server')
  const chip = (await trigger.innerText()).replace(/\s+/g, ' ')
  assert(chip.includes(options.names.at(-1).text) && chip.includes('Codex App Server'))
  await capture('choice')

  const unchanged = async () => {
    await menu.waitFor({ state: 'detached' })
    assert.equal(await trigger.getAttribute('title'), title)
    assert(await save.isEnabled())
  }
  await trigger.click()
  await runtime.click()
  await back.click()
  await runtime.waitFor()
  await page.keyboard.press('Escape')
  await unchanged()
  await trigger.click()
  await runtime.click()
  await back.waitFor()
  await item('run-subject-name').click()
  await unchanged()

  await trigger.click()
  await runtime.press('ArrowRight')
  await list.waitFor()
  assert(await back.evaluate(el => el === document.activeElement))
  await page.keyboard.press('ArrowDown')
  assert(await list.evaluate(el => el.contains(document.activeElement)))
  await page.keyboard.press('ArrowLeft')
  assert(await runtime.evaluate(el => el === document.activeElement))
  await page.keyboard.press('Escape')
  await unchanged()
  assert(await trigger.evaluate(el => el === document.activeElement))
  return { width, height, runs, center, activity, runtimes, drilled, options, before, title, chip,
    saveEnabled: true, draftPreserved: ['Back/Escape', 'outside', 'Right/Down/Left/Escape'] }
}

export async function checkSettingsMenu(page, teamRunId, shot, gql) {
  const { runtimeAvailabilityKinds: kinds } = await gql('query { runtimeAvailabilityKinds }')
  const team = page.locator(sel(`workspace-team-row-${teamRunId}`))
  if (await team.getAttribute('aria-expanded') === 'false') {
    await team.locator('..').locator(sel('workspace-team-run-disclosure')).click()
  }
  const member = page.locator(sel(`workspace-team-member-${teamRunId}-/worker`))
  await member.click()
  await page.locator(sel('workspace-header-edit-config')).click()
  await page.locator(sel('existing-run-subject-card')).waitFor()
  const wide = await checkWidth(page, member, shot, kinds, 1440, 900)
  await page.locator(sel('existing-run-cancel')).click()
  await page.locator(sel('existing-run-save-bar')).waitFor({ state: 'detached' })
  // Drag the divider as a user would: automatic sizing can yield the right dock at 1024.
  const [x, y] = await box(page.locator(sel('workspace-right-resize-handle')))
  await page.mouse.move(x + 2, y + 100)
  await page.mouse.down()
  await page.mouse.move(x + 82, y + 100, { steps: 8 })
  await page.mouse.up()
  const compact = await checkWidth(page, member, shot, kinds, 1024, 768)
  return { teamRunId, kinds, member: '/worker', status: 'stopped', wide, compact }
}
