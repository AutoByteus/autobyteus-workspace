// UPG-03 (second half): the new operator package replaces the old one over a node restart; then the person unticks, saves, reloads and resets.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'
import { J, OUT, sleep, gql, stopNode, startNode, sessions, until, testWindow } from './env.mjs'
import { openApp } from './ui.mjs'
import { tell } from './talk.mjs'
const { definitionId, runId } = JSON.parse(fs.readFileSync(path.join(J, 'operator.json'), 'utf8'))
const report = {}
const def = async () => {
  const d = await gql('query($id:String!){ agentDefinition(id:$id){ toolNames extensionIds } agentExtensionSkills(agentDefinitionId:$id){ name } }', { id: definitionId })
  return { desktopTools: d.agentDefinition.toolNames.filter((n) => n.includes('desktop')), extensionIds: d.agentDefinition.extensionIds, extensionSkills: d.agentExtensionSkills.map((s) => s.name) }
}
const say = async (id, steps = [{ look: true }]) => {
  const r = await tell(runId, id, steps)
  report[id] = { result: r.results[0]?.slice(0, 200) ?? null, told: r.received.replace(`CASE:${id} go`, '').replace(/\{"content".*$/gm, '').trim().slice(0, 500), sessions: sessions() }
  console.log(id, JSON.stringify(report[id]))
}
report.beforeSwap = await def()
await stopNode()
const live = path.join(J, 'agents-live')
if (!live.startsWith('/home/ryan-ai/hdd_drive/autobyteus_org/scratch-ets-api-e2e-4027fd4a92/journey/')) throw new Error('guard')
for (const name of fs.readdirSync(live)) fs.rmSync(path.join(live, name), { recursive: true, force: true })
execFileSync('cp', ['-a', `${path.join(J, 'agents-new')}/.`, `${live}/`])
await startNode('new'); await sleep(6_000)
report.afterSwap = await def()
await testWindow()
await say('PKG-A')
const app = await openApp({ locale: 'en' })
const { page } = app
const box = page.locator('[data-test="agent-extension-check-desktop-control"]')
const section = () => app.text('[data-test="agent-extensions"]')
const editor = async () => { await app.go(`/agents?view=edit&id=${definitionId}`); await box.waitFor({ timeout: 240_000 }); await sleep(3_000) }
await editor()
report.editorAfterSwap = { checked: await box.isChecked(), section: await section() }
await box.uncheck()
await page.locator('form button[type="submit"]').click()
await until('unticked saved', async () => !(await def()).extensionIds.includes('desktop-control'), 60_000)
report.afterUntickSave = await def()
await editor()
report.editorAfterUntickReload = { checked: await box.isChecked(), section: await section() }
await say('PKG-B'); await say('PKG-B2', [])
await editor()
await page.locator('[data-test="agent-extensions"] [data-testid="personal-setting-reset"]').click()
await until('reset to package', async () => (await def()).extensionIds.includes('desktop-control'), 60_000)
await sleep(2_000)
report.afterReset = await def()
report.editorAfterReset = { checked: await box.isChecked(), section: await section() }
await app.shot('UPG-03-editor-after-reset')
await say('PKG-C'); await say('PKG-C2', [])
await app.go('/skills'); await sleep(8_000)
const skillsText = await app.text('main')
report.skillsPage = { listsDesktopControl: /(^|\s)desktop-control(\s|$)/.test(skillsText), listsComputerUse: skillsText.includes('computer-use-operation'), length: skillsText.length }
await app.shot('UPG-03-skills-page')
await app.go('/agents'); await page.getByText('Computer Use Operator').first().waitFor({ timeout: 240_000 }); await sleep(4_000)
report.listCardText = (await app.text('main')).match(/Computer Use Operator.{0,400}/)?.[0]
await app.shot('UPG-03-agent-list')
report.pageErrors = app.errors
await app.browser.close()
fs.writeFileSync(path.join(OUT, 'UPG-03-package-reset.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify(report, null, 1))
process.exit(0)
