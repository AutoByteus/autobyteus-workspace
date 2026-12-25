import { startContainer, startNode, sh, gql, run } from './env.mjs'
import { openApp } from './card.mjs'
import { until, deskShot } from './env.mjs'
import { answer } from './prompt.mjs'
const HOME = process.env.HOME
await startContainer([`${HOME}/.codex/packages/standalone/releases/0.180.0-x86_64-unknown-linux-musl:/opt/codex:ro`, `${HOME}/.codex/auth.json:/codex-auth/auth.json:ro`])
sh('rm -f /dev/null.none; mkdir -p /home/tester/codex-home /home/tester/ws && ln -sf /codex-auth/auth.json /home/tester/codex-home/auth.json && printf \'model_reasoning_effort = "medium"\\n\' > /home/tester/codex-home/config.toml')
const { docker, NAME } = await import('./env.mjs')
docker(['exec', '-u', '0', NAME, 'rm', '-f', '/.dockerenv'])
await startNode({ CODEX_HOME: '/home/tester/codex-home', CODEX_APP_SERVER_COMMAND: '/opt/codex/bin/codex', PATH: '/opt/node/bin:/opt/codex/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' })
console.log('codex in container:', run('/opt/codex/bin/codex', '--version').trim(), '| login:', sh('CODEX_HOME=/home/tester/codex-home /opt/codex/bin/codex login status 2>&1 | head -1').trim())
const app = await openApp()
await app.page.locator('[data-testid="extension-install-desktop-control"]').click()
await until('installed', async () => !/Not installed|Installing/.test(await app.cardText()), 120_000)
await app.openCardPage()
await app.frame.getByRole('button', { name: 'Allow control', exact: true }).click()
await answer(null, 'interaction', 'share')
await until('allowed', async () => (await app.pageText()).startsWith('Allowed'), 30_000)
console.log('CARD:', (await app.cardText()).replace(/^.*download\. /, ''))
await app.browser.close()
const m = await gql('{ availableLlmProvidersWithModels(runtimeKind: "codex_app_server") { models { modelIdentifier configSchema } } }')
for (const p of m.availableLlmProvidersWithModels) for (const x of p.models) if (/terra/.test(x.modelIdentifier)) console.log('model', x.modelIdentifier, JSON.stringify(x.configSchema).slice(0, 300))
