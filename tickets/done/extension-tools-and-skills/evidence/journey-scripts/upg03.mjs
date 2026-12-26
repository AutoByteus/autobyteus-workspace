// UPG-03 (first half): update Desktop Control on its card, tick it on the old-package operator in the editor, save, reload, talk to the restored run.
import fs from 'node:fs'; import path from 'node:path'
import { J, OUT, sleep, gql, sessions, promptUp, deskShot, until } from './env.mjs'
import { openApp } from './ui.mjs'
import { tell } from './talk.mjs'
const { definitionId, runId } = JSON.parse(fs.readFileSync(path.join(J, 'operator.json'), 'utf8'))
const report = {}
const def = async () => (await gql('query($id:String!){ agentDefinition(id:$id){ toolNames extensionIds personalSettingsBase } agentExtensionSkills(agentDefinitionId:$id){ name } }', { id: definitionId }))
const short = (d) => ({ desktopTools: d.agentDefinition.toolNames.filter((n) => n.includes('desktop')), extensionIds: d.agentDefinition.extensionIds, base: d.agentDefinition.personalSettingsBase, extensionSkills: d.agentExtensionSkills.map((s) => s.name) })
const app = await openApp({ locale: 'en' })
const { page } = app
const card = page.locator('[data-testid="extension-card-desktop-control"]')
const cardText = () => app.text('[data-testid="extension-card-desktop-control"]')
await app.go('/settings?section=extensions')
await card.waitFor({ state: 'visible', timeout: 240_000 }); await sleep(3_000)
report.cardAfterUpdate = await cardText()
await app.shot('UPG-03-card-updated')
report.afterUpdate = short(await def())
const lines = (n) => fs.readFileSync(path.join(OUT, n), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
report.lookAfterUpdateUnticked = lines('model-results-UPD-1.jsonl')[0]?.result.slice(0, 220)
report.toldAfterUpdateUnticked = lines('model-new-UPD-1.jsonl')[0]?.new.replace('CASE:UPD-1 go', '').slice(0, 600)
await app.go(`/agents?view=edit&id=${definitionId}`)
const box = page.locator('[data-test="agent-extension-check-desktop-control"]')
await box.waitFor({ timeout: 240_000 }); await sleep(2_000)
report.editorBefore = { checked: await box.isChecked(), section: await app.text('[data-test="agent-extensions"]') }
await box.check()
await page.locator('form button[type="submit"]').click()
await until('saved', async () => (await def()).agentDefinition.extensionIds.includes('desktop-control'), 60_000)
report.afterSave = short(await def())
await app.go(`/agents?view=edit&id=${definitionId}`)
await box.waitFor({ timeout: 240_000 }); await sleep(3_000)
report.editorAfterReload = { checked: await box.isChecked(), section: await app.text('[data-test="agent-extensions"]') }
await app.shot('UPG-03-editor-ticked')
await app.go('/settings?section=extensions')
await card.waitFor({ state: 'visible', timeout: 240_000 }); await sleep(3_000)
report.cardAfterTick = await cardText()
report.pageErrors = app.errors
await app.browser.close()
report.sessionsBeforeLook = sessions()
const told = await tell(runId, 'UPD-2', [{ look: true }, { open: true }])
report.lookTicked = told.results[0]?.slice(0, 260)
report.openPicture = told.results[1]?.slice(0, 160)
report.toldTicked = told.received.replace('CASE:UPD-2 go', '').slice(0, 1200)
report.sessionsAfterLook = sessions()
report.promptUp = promptUp()
deskShot('UPG-03-desktop-in-use')
const next = await tell(runId, 'UPD-3', [])
report.toldNext = next.received.replace('CASE:UPD-3 go', '').slice(0, 600)
fs.writeFileSync(path.join(OUT, 'UPG-03-update-tick.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify(report, null, 1))
process.exit(0)
