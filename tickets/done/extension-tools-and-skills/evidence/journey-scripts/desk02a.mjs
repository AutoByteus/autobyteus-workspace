// DESK-02 (a): a new node in a new test desktop; Desktop Control is installed and allowed from its card.
import { startContainer, startNode, sh, sleep, until, promptUp, deskShot, testWindow } from './env.mjs'
import { openApp } from './ui.mjs'
const release = `${process.env.HOME}/.codex/packages/standalone/releases/0.180.0-x86_64-unknown-linux-musl`
await startContainer([`${release}:/opt/codex:ro`, `${process.env.HOME}/.codex/auth.json:/codex-auth/auth.json:ro`])
sh('mkdir -p /home/tester/codex-home && ln -sfn /codex-auth/auth.json /home/tester/codex-home/auth.json && printf "[features]\\napps = false\\nplugins = false\\nimage_generation = false\\n" > /home/tester/codex-home/config.toml && /opt/codex/bin/codex --version')
console.log('codex in container:', sh('/opt/codex/bin/codex --version').trim())
await startNode('new', { CODEX_HOME: '/home/tester/codex-home', CODEX_APP_SERVER_COMMAND: '/opt/codex/bin/codex' })
await testWindow()
const app = await openApp({ locale: 'en' })
const { page } = app
const card = page.locator('[data-testid="extension-card-desktop-control"]')
await app.go('/settings?section=extensions')
await card.waitFor({ state: 'visible', timeout: 240_000 }); await sleep(2_000)
console.log('before install:', await app.text('[data-testid="extension-card-desktop-control"]'))
await card.getByRole('button', { name: 'Install' }).click()
await sleep(1_500)
const dialog = page.getByRole('dialog')
if (await dialog.count()) { console.log('dialog:', (await dialog.innerText()).replace(/\s+/g, ' ').slice(0, 200)); await dialog.getByRole('button', { name: /Install/ }).click() }
await until('installed', async () => (await app.text('[data-testid="extension-card-desktop-control"]')).includes('Gives agents'), 180_000)
await sleep(2_000)
console.log('after install:', await app.text('[data-testid="extension-card-desktop-control"]'))
const frame = page.frameLocator('[data-testid="extension-page-desktop-control"] iframe')
if (!(await page.locator('[data-testid="extension-page-desktop-control"] iframe').count())) await page.locator('[data-testid="extension-toggle-page-desktop-control"]').click()
await frame.getByRole('button', { name: 'Allow control' }).click({ timeout: 60_000 })
await until('the permission prompt', promptUp, 60_000)
await sleep(2_500)
console.log(deskShot('DESK-02-prompt'))
await app.browser.close()
process.exit(0)
