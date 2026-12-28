import { connect, nodeClient } from './page.mjs'
const [cdp, server, query] = process.argv.slice(2)
const page = await connect(Number(cdp)); const node = nodeClient(page, `http://127.0.0.1:${server}`)
try { console.log(JSON.stringify(await node.gql(query)).slice(0, 2500)) } catch (e) { console.log(e.message.slice(0, 1200)) }
page.close()
