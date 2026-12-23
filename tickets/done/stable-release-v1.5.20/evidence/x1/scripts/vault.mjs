import fs from 'node:fs'
import { connect, nodeClient } from './page.mjs'
const [cdp, server, label] = process.argv.slice(2)
const page = await connect(Number(cdp)); const node = nodeClient(page, `http://127.0.0.1:${server}`)
const r = await node.rest('GET', '/rest/vault')
const active = await node.gql('{ activeSearchProvider }').catch((e) => ({ error: e.message.slice(0, 200) }))
fs.writeFileSync(`/private/tmp/dlv928/logs/vault-${label}.json`, JSON.stringify({ status: r.status, body: r.json ?? r.text, active }, null, 1), { mode: 0o600 })
console.log(r.status, JSON.stringify(active), JSON.stringify(r.json ?? r.text).slice(0, 3000))
page.close()
