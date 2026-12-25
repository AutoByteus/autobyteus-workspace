import { attach, delay } from './desk.mjs'
import { gql, must, say } from './vm.mjs'
const d = await attach()
await d.page.getByText('Settings', { exact: true }).click(); await delay(800)
await d.page.getByText('Extensions', { exact: true }).first().click(); await delay(1500)
const macId = JSON.parse(must('mac', 'curl -sf http://127.0.0.1:29695/rest/remote-access/status')).nodeId
const officeId = JSON.parse(must('office', 'curl -sf http://127.0.0.1:8000/rest/remote-access/status')).nodeId
const address = 'http://192.168.64.1:18803'
const granted = (await d.gql('mutation($forNodeId: String!) { createPairingGrant(relation: "own", forNodeId: $forNodeId, nameForAsker: "office") { grant addresses } }', { forNodeId: officeId })).createPairingGrant
const paired = gql('office', 'mutation($address: String!, $addresses: [String!], $grant: String, $nodeId: String, $name: String) { pairWithNode(address: $address, addresses: $addresses, grant: $grant, nodeId: $nodeId, name: $name) { state peer { name paired relation } } }',
  { address, addresses: [address], grant: granted.grant, nodeId: macId, name: 'mac' }).pairWithNode
say(paired)
await d.browser.close()
