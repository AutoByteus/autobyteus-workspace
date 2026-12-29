import { useLocalization } from '~/composables/useLocalization'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeStore } from '~/stores/nodeStore'
import { accessCodeAddressFor, accessCodeAddresses, checkAccessCode } from '~/utils/accessCode'
import { probeNodeIdentity } from '~/utils/nodeIdentityProbe'
import { connectRefusalText } from '~/utils/nodeConnectionErrorText'

export type AddWithCodeResult =
  /** `cameFromPaired`: the node had a row in Paired nodes before, which has now moved to Controlled nodes. */
  | { ok: true; nodeId: string; name: string; cameFromPaired: boolean }
  | { ok: false; field: 'code' | 'address'; message: string }
  | { ok: false; field: 'duplicate'; existing: string }

const hostOf = (address: string): string => address.replace(/^\[/, '').replace(/\]?:\d+$/, '')

/**
 * Adding a node with its access code (autobyteus-661 REQ-021, pairing-contract §6; extensions-ui-516 TR-012, TR-016),
 * shared by Add node and by Control on a found node:
 * 1. the code is read and checked here (not a code, expired, another node, already listed, an address it does not name);
 * 2. the node at the address asked for (`address`: typed, or a found row's), else at the code's default one, must answer
 *    as the code's node ("Reaching the node at …"). The setup code goes to no address the code does not name
 *    (autobyteus-944): a found row's address is announced by anyone on the network;
 * 3. the node is listed, and the setup code inside is exchanged for this AutoByteus's owner credential
 *    ("Connecting to … as its owner…"); a refused exchange (used) removes the entry again. Until the node accepted the
 *    code, the list leaves the entry out (autobyteus-950 DS-004), so a paired node stays in Paired nodes.
 * The name is the one typed, else the found node's, else the host of that address (renamed later at will).
 * Whether the user is told that a paired row moved is the calling form's to say: the app also adds computers by itself.
 */
export function useAddWithAccessCode() {
  const { t } = useLocalization()
  const nodeStore = useNodeStore()
  const access = useNodeAccessStore()
  const list = useNodeListStore()

  async function add(text: string, options: {
    name?: string
    expectNodeId?: string
    expectName?: string
    address?: string
    onStep: (step: string) => void
  }): Promise<AddWithCodeResult> {
    const listedNodeIds = nodeStore.nodes.map((entry) => entry.nodeId).filter((id): id is string => Boolean(id))
    const reading = checkAccessCode(text, { forNodeId: options.expectNodeId ?? null })
    if (!reading.ok) {
      const message = reading.reason === 'expired' ? t('nodes.nodeCode.errorExpired')
        : reading.reason === 'anotherNode' ? t('nodes.nodeCode.errorOtherNode', { name: options.expectName ?? '' })
          : t('nodes.nodeCode.errorNotCode')
      return { ok: false, field: 'code', message }
    }
    const code = reading.fields
    const address = accessCodeAddressFor(code, options.address)
    if (!address) {
      return { ok: false, field: 'address', message: t('nodes.nodeCode.errorAddress', { addresses: accessCodeAddresses(code).join(', ') }) }
    }
    if (listedNodeIds.includes(code.nodeId)) {
      const existing = nodeStore.nodes.find((entry) => entry.nodeId === code.nodeId)!
      return { ok: false, field: 'duplicate', existing: existing.name }
    }
    const name = options.name?.trim() || options.expectName || hostOf(address)
    const baseUrl = `http://${address}`

    options.onStep(t('nodes.nodeCode.stepReach', { address: hostOf(address) }))
    const probe = await probeNodeIdentity(baseUrl)
    if (probe.ok && probe.nodeId !== code.nodeId) {
      return { ok: false, field: 'code', message: t('nodes.nodeCode.errorOtherNode', { name }) }
    }

    options.onStep(t('nodes.nodeCode.stepOwner', { name }))
    const cameFromPaired = list.rows.some((row) => row.nodeId === code.nodeId && !row.entryIds.length)
    list.hold(code.nodeId)
    try {
      const entry = await nodeStore.addRemoteNode({ name, baseUrl, nodeId: code.nodeId })
      const connected = await access.connect(entry.id, code.setupCode)
      if (!connected.ok) {
        await nodeStore.removeRemoteNode(entry.id).catch(() => undefined)
        return { ok: false, field: 'code', message: connected.code === 'NODE_SETUP_CODE_INVALID' ? t('nodes.nodeCode.errorUsed')
          : connectRefusalText(t, connected, baseUrl) }
      }
    } finally {
      list.release(code.nodeId)
    }
    list.askAgain(code.nodeId)
    list.flash(code.nodeId)
    return { ok: true, nodeId: code.nodeId, name, cameFromPaired }
  }

  return { add }
}
