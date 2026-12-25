import { gql, sh } from './env.mjs'
import { openApp } from './card.mjs'
const m = await gql('{ providerModelCatalogSnapshots(runtimeKind: "codex_app_server") { ownerProvider { id } llmModels { modelIdentifier configSchema } } }')
for (const p of m.providerModelCatalogSnapshots) for (const x of p.llmModels) console.log(p.ownerProvider.id, x.modelIdentifier, /terra/.test(x.modelIdentifier) ? JSON.stringify(x.configSchema).slice(0, 600) : '')
const app = await openApp(); await app.openCardPage()
console.log('CARD:', (await app.cardText()).replace(/^.*download\. /, ''), '| PAGE:', (await app.pageText()).slice(0, 50))
await app.browser.close()
console.log(sh('tail -2 /home/tester/node-data/extensions/desktop-control/extension.log'))
