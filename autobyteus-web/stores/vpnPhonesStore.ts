import { defineStore } from 'pinia'
import { ref } from 'vue'
import apiService from '~/services/api'
import type { VpnPhones } from '~/types/vpnPhones'
import { formatPhoneAccessRequestError } from '~/utils/phoneAccessRemoteNode'

/** autobyteus-945: the node's owner route for the phones of a VPN the owner runs (`/private-network/phones`). */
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

  return { list, failure, refresh }
})
