/**
 * The phones of a VPN the owner runs, as the node lists them (`GET /rest/private-network/phones`, autobyteus-945 and
 * autobyteus-951): each phone's state on the VPN, and whether AutoByteus on it is connected to the node.
 */

/** `old`: it has not used its latest code, or carries an old address or port; else whether it is connected now. */
export type VpnPhoneState = 'old' | 'connected' | 'away'
export interface VpnPhone { device: string; name: string; state: VpnPhoneState; paired: boolean }
export interface VpnPhones {
  /** The VPN's server; `null` while the node is not on the VPN. The phones are listed on the server only. */
  server: { name: string; here: boolean; port: number } | null
  /** The node runs the VPN and its extension is too old to say its phones' state: none are listed. */
  outdated: boolean
  phones: VpnPhone[]
}
