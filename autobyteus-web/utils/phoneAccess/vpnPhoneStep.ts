import type { VpnPhone, VpnPhones } from '~/types/vpnPhones'

/**
 * What Phone Setup's VPN tab says now (autobyteus-951, UIS-003): the first of these that is true for any phone.
 * - `outdated`: the VPN's extension on this computer must be updated before phones are added.
 * - `elsewhere`: this computer only joined the VPN; its phones are added where the VPN runs.
 * - `app`: a phone is on the VPN and AutoByteus on it is not connected.
 * - `code`: a phone needs a new WireGuard code; one phone is named at a time.
 * - `off`: a phone's switch is off.
 * - `connected`: every phone is on the VPN and connected.
 * - `none`: no phone is on the VPN yet.
 */
export type VpnPhoneStep = Readonly<{
  kind: 'outdated' | 'elsewhere' | 'app' | 'code' | 'off' | 'connected' | 'none'
  /** The phones the sentence is about. */
  phones: readonly VpnPhone[]
}>

export function vpnPhoneStep(answer: VpnPhones): VpnPhoneStep {
  if (answer.outdated) return { kind: 'outdated', phones: [] }
  if (answer.server && !answer.server.here) return { kind: 'elsewhere', phones: [] }
  const waiting = answer.phones.filter((phone) => phone.state === 'connected' && !phone.paired)
  if (waiting.length) return { kind: 'app', phones: waiting }
  const old = answer.phones.find((phone) => phone.state === 'old')
  if (old) return { kind: 'code', phones: [old] }
  const away = answer.phones.filter((phone) => phone.state === 'away')
  if (away.length) return { kind: 'off', phones: away }
  return { kind: answer.phones.length ? 'connected' : 'none', phones: answer.phones }
}
