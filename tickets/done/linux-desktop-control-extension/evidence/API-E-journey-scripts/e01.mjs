import { openApp } from './card.mjs'
import { gql, rest, sh, sessions } from './env.mjs'
console.log('dockerenv:', sh('test -f /.dockerenv && echo present || echo absent').trim())
const app = await openApp()
console.log('CARD:', await app.cardText())
console.log('install buttons:', await app.page.locator('[data-testid="extension-install-desktop-control"]').count())
await app.shot('API-E01-container-card')
const q = await gql('{ __schema { mutationType { fields { name args { name } } } queryType { fields { name } } } }')
console.log('mutations:', q.__schema.mutationType.fields.map((f) => f.name).filter((n) => /xtension/.test(n)).join(' '))
console.log('queries:', q.__schema.queryType.fields.map((f) => f.name).filter((n) => /xtension/.test(n)).join(' '))
console.log('page errors:', app.errors)
await app.browser.close()
