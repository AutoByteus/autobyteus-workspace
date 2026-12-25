import { defineStore } from 'pinia'
import { ref } from 'vue'
import apiService from '~/services/api'
import { formatPhoneAccessRequestError } from '~/utils/phoneAccessRemoteNode'

/** A phone of the VPN's server: `onNetwork` once it connected with its latest code; `paired` once it uses this node. */
export interface VpnPhone { device: string; name: string; onNetwork: boolean; paired: boolean }
export interface VpnPhones {
  /** The VPN's server; `null` while this node is not on the VPN. The phones are listed on the server only. */
  server: { name: string; here: boolean; port: number } | null
  phones: VpnPhone[]
}
/** A new code for the WireGuard app. It holds a key of the VPN: shown, never stored or logged. */
export interface VpnPhoneCode { device: string; qrText: string }
export type VpnPhoneRefusal = 'notServer' | 'noAddress'

/** autobyteus-945: the node's owner routes for the phones of a VPN the owner runs (`/private-network/phones`). */
export const useVpnPhonesStore = defineStore('vpnPhones', () => {
  const list = ref<VpnPhones | null>(null)
  /** The node's words for the last read that failed; `null` once it answers. */
  const failure = ref<string | null>(null)

  /** A failed read keeps the last answer. */
  async function refresh(): Promise<void> {
    try {
      list.value = (await apiService.get<VpnPhones>('/private-network/phones')).data
      failure.value = null
    } catch (error) {
      failure.value = formatPhoneAccessRequestError(error)
      console.warn('Phone Setup: the phones of the VPN could not be read', error instanceof Error ? error.message : String(error))
    }
  }

  /** A code for a new phone, or a new one for `device`. The node's two refusals are answers, not errors. */
  async function add(device: string | null): Promise<VpnPhoneCode | { refused: VpnPhoneRefusal }> {
    try {
      return (await apiService.post<VpnPhoneCode>('/private-network/phones', device ? { device } : {})).data
    } catch (error) {
      const response = (error as { response?: { status?: number; data?: { code?: string } } }).response
      const code = response?.status === 409 ? response.data?.code : undefined
      if (code === 'notServer' || code === 'noAddress') return { refused: code }
      throw error
    }
  }

  return { list, failure, refresh, add }
})
