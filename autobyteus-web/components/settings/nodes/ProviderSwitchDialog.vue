<template>
  <!-- autobyteus-736 (UIS-005, C-6; DEC-737-11): switching this node's network provider. One provider is on per node; the
       switch happens on the node in one step (the new provider on and its network in use before the old one stops), so a node
       far away keeps a way in. Before that, the owner sees what changes: which paired nodes wait for the old network, and whether
       this window or this computer loses a node it reaches over the old network. Same dialog style as Remove on Extensions. -->
  <Teleport to="body">
    <div v-if="vpn.switchFor" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" data-testid="provider-switch-overlay" @click.self="close" @keydown.esc="close">
      <div class="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl" role="alertdialog" aria-modal="true" aria-labelledby="provider-switch-title" aria-describedby="provider-switch-lead" data-testid="provider-switch-dialog">
        <h3 id="provider-switch-title" class="text-lg font-semibold text-gray-900">{{ t('nodes.providerSwitch.title', { to: toName }) }}</h3>
        <p v-if="!preview" class="mt-3 flex items-center gap-2 text-sm text-gray-600" role="status"><span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ t('extensions.page.loading') }}</p>
        <template v-else>
          <p v-if="blocked" id="provider-switch-lead" class="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-900" data-testid="provider-switch-no-vpn">
            <NodeNoticeIcon class="mt-0.5" tone="warn" />{{ farAway ? t('nodes.providerSwitch.farAway', { node: nodeName, from: fromName, to: toName }) : t('nodes.providerSwitch.noVpn', { node: nodeName }) }}
          </p>
          <template v-else>
            <p id="provider-switch-lead" class="mt-2 text-sm leading-6 text-gray-600">{{ lead }}</p>
            <!-- Solution Designer C9 (DEC-737-11): several VPNs connected: the switch uses the one chosen here, never none -->
            <fieldset v-if="vpnChoices.length > 1" class="mt-3" data-testid="provider-switch-vpn-choice">
              <legend class="sr-only">{{ t('nodes.providerSwitch.chooseVpn') }}</legend>
              <div class="divide-y divide-gray-100 rounded-lg border border-gray-200">
                <label v-for="choice in vpnChoices" :key="choice.address" class="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50" :data-testid="`provider-switch-vpn-${choice.address}`">
                  <input v-model="chosenVpn" type="radio" name="provider-switch-vpn" :value="choice.address" class="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500" :disabled="switching">
                  <span class="text-gray-900"><span class="font-mono">{{ choice.address }}</span><span class="text-gray-500"> · {{ choice.range ?? t('nodes.ownVpn.rangeUnknown') }}</span></span>
                </label>
              </div>
            </fieldset>
            <ul class="mt-3 space-y-2" data-testid="provider-switch-changes">
              <li v-for="line in changes" :key="line.key" class="flex items-start gap-2.5 text-sm leading-6" :class="line.warn ? 'text-amber-900' : 'text-gray-600'" :data-testid="`provider-switch-${line.key}`">
                <span class="mt-[9px] inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full" :class="line.warn ? 'bg-amber-500' : 'bg-gray-400'" aria-hidden="true" />
                <span>{{ line.text }}</span>
              </li>
            </ul>
          </template>
          <p v-if="error" class="mt-3 text-sm text-red-600" role="alert" data-testid="provider-switch-error">{{ error }}</p>
        </template>
        <div class="mt-6 flex justify-end gap-2">
          <button ref="cancelButton" type="button" class="flex-shrink-0 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :disabled="switching" @click="close">{{ t('extensions.dialog.cancel') }}</button>
          <!-- autobyteus-945: nothing to confirm when the switch has to happen on that computer itself. -->
          <button
            v-if="!farAway"
            type="button"
            class="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50"
            :disabled="!preview || blocked || switching || (vpnChoices.length > 1 && !chosenVpn)"
            data-testid="provider-switch-confirm"
            @click="confirm"
          >
            <span v-if="switching" class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" aria-hidden="true" />
            {{ switching ? t('nodes.providerSwitch.switching') : t('nodes.providerSwitch.confirm', { to: toName }) }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import NodeNoticeIcon from '~/components/settings/nodes/NodeNoticeIcon.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useOwnVpnStore, type SwitchCause, type SwitchPreview } from '~/stores/ownVpnStore'
import { isPrivateNetworkAddress, usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useThisNodeAccessStore } from '~/stores/thisNodeAccessStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { extensionTextOf } from '~/types/extensions'
import { EMBEDDED_ENTRY_ID } from '~/types/node'
import { isInIpv4Range } from '~/utils/privateNetwork/ipv4Range'

const { t, resolvedLocale } = useLocalization()
const vpn = useOwnVpnStore()
const extensions = useExtensionsStore()
const network = usePrivateNetworkNodesStore()
const nodeStore = useNodeStore()
const list = useNodeListStore()
const windowNode = useWindowNodeContextStore()
const preview = ref<SwitchPreview | null>(null)
const switching = ref(false)
const error = ref('')
const cancelButton = ref<HTMLButtonElement | null>(null)
const route = useRoute()
const router = useRouter()

const nameOf = (id: string | null | undefined): string => {
  const item = id ? extensions.itemOf(id) : null
  return item ? extensionTextOf(item, String(resolvedLocale.value ?? 'en')).name : String(id ?? '')
}
const toName = computed(() => nameOf(vpn.switchFor))
const fromName = computed(() => nameOf(preview.value?.from))
const nodeName = computed(() => nodeStore.nodes.find((entry) => entry.id === windowNode.entryId)?.name ?? t('extensions.page.thisNode'))
/** The connected VPNs to choose from in the dialog (only when several are connected and none is chosen yet). */
const vpnChoices = computed(() => (preview.value?.toRouted ? preview.value.vpn?.offers ?? [] : []))
const chosenVpn = ref<string | null>(null)
/**
 * autobyteus-945: a network still to set up is started or joined after the switch, so a window that reaches its node over
 * the network switched off could no longer do it: the switch happens on that computer itself.
 */
const farAway = computed(() => preview.value?.needsSetup === true && windowOnOldNetwork.value)
/** To a routed provider (Your VPN) needs a connected VPN on the node: otherwise the node would be left with no private network. */
const blocked = computed(() => farAway.value || (preview.value?.toRouted === true && !preview.value.vpn?.connected))
/** The provider switched off uses the computer's own VPN (back from Your VPN). */
const fromRouted = computed(() => (preview.value?.from ? extensions.itemOf(preview.value.from)?.networkKind === 'routed' : false))
const lead = computed(() => {
  const v = preview.value?.vpn
  if (preview.value?.needsSetup) return t('nodes.providerSwitch.leadSetup', { node: nodeName.value, from: fromName.value, to: toName.value })
  if (!preview.value?.toRouted) return t('nodes.providerSwitch.leadBack', { node: nodeName.value, from: fromName.value, to: toName.value })
  // Several VPNs connected and none chosen yet: the switch turns Your VPN on; the card then offers each (C7).
  if (v && v.several > 1) return t('nodes.providerSwitch.leadSeveral', { node: nodeName.value, from: fromName.value, count: v.several })
  return t('nodes.providerSwitch.leadVpn', { node: nodeName.value, from: fromName.value, address: v?.address ?? '', range: v?.range ?? t('nodes.ownVpn.rangeUnknown') })
})
const hostOf = (url: string): string => String(url).replace(/^https?:\/\//i, '').split(/[:/]/)[0] ?? ''
/** An address on the network that is switched off: in its range (the node's answer names it), else Tailscale's. */
const onOldNetwork = (url: string): boolean => isPrivateNetworkAddress(url, network.overview?.range)
/**
 * Controlled nodes this computer reaches at an address of the old network (through its own node, which is on it):
 * unreachable from here after the switch. Not for Your VPN: the VPN app keeps this computer on the VPN either way.
 */
const reachedOverOld = computed(() => (windowNode.isEmbeddedWindow && preview.value?.from && !fromRouted.value
  ? nodeStore.nodes.filter((entry) => entry.id !== EMBEDDED_ENTRY_ID && onOldNetwork(entry.baseUrl)).map((entry) => entry.name)
  : []))
/** This window reaches its node at an address on the network that is switched off. */
const windowOnOldNetwork = computed(() => {
  if (windowNode.isEmbeddedWindow || !preview.value) return false
  const url = nodeStore.nodes.find((entry) => entry.id === windowNode.entryId)?.baseUrl ?? windowNode.nodeBaseUrl
  if (!fromRouted.value) return onOldNetwork(url)
  // Over Your VPN: an address in its range, or its own VPN address when the range is not known.
  const host = hostOf(url)
  return isInIpv4Range(host, preview.value.vpn?.range) || host === preview.value.vpn?.address
})
const changes = computed(() => {
  const p = preview.value
  if (!p) return []
  const from = fromName.value
  const lines: { key: string; text: string; warn: boolean }[] = []
  // autobyteus-945: this computer is the present network's server: it ends for every device.
  if (p.endsFor.length) lines.push({ key: 'ends', text: t('nodes.providerSwitch.ends', { names: p.endsFor.join(', ') }), warn: true })
  if (windowOnOldNetwork.value) lines.push({ key: 'remote', text: t('nodes.providerSwitch.remote', { node: nodeName.value, from }), warn: true })
  if (p.pairedOver.length) lines.push({ key: 'paired', text: t('nodes.providerSwitch.paired', { from, names: p.pairedOver.map((peer) => peer.name).join(', ') }), warn: false })
  if (reachedOverOld.value.length) lines.push({ key: 'controlled', text: t('nodes.providerSwitch.controlled', { from, names: reachedOverOld.value.join(', ') }), warn: false })
  lines.push({ key: 'keep', text: t('nodes.providerSwitch.keep', { from }), warn: false })
  return lines
})

watch(() => vpn.switchFor, async (value) => {
  preview.value = null
  chosenVpn.value = null
  error.value = ''
  if (!value) return
  await nextTick()
  cancelButton.value?.focus()
  // The overview names the present network's range.
  const [next] = await Promise.all([vpn.switchPreview(value), network.loadOverview()])
  preview.value = next
})
const close = (): void => { if (!switching.value) vpn.switchFor = null }
/** autobyteus-945: why the network did not come up, in the window's words (the node's `reason` when it names no cause). */
const causeText = (cause: SwitchCause): string => t(`nodes.providerSwitch.cause.${cause.code}`, {
  node: nodeName.value, from: fromName.value, to: toName.value, server: cause.server ?? '', port: String(cause.port ?? ''),
})
/** autobyteus-945: the settings of a network still to set up open after the switch, where it is started or joined. */
async function openSettings(id: string): Promise<void> {
  extensions.openPages[id] = true
  if (route.query.section !== 'extensions') await router.push({ path: '/settings', query: { section: 'extensions', extension: id } })
}
async function confirm(): Promise<void> {
  const to = vpn.switchFor
  if (!to) return
  const needsSetup = preview.value?.needsSetup === true
  switching.value = true
  error.value = ''
  const result = await vpn.switchTo(to, chosenVpn.value)
  switching.value = false
  if (!result.ok) { error.value = result.cause ? causeText(result.cause) : result.message; return }
  vpn.switchFor = null
  await Promise.all([extensions.refresh().catch(() => undefined), vpn.refresh()])
  void network.load({ isEmbeddedWindow: windowNode.isEmbeddedWindow, embeddedBaseUrl: nodeStore.nodes.find((entry) => entry.id === EMBEDDED_ENTRY_ID)?.baseUrl ?? null })
  void vpn.look()
  void useThisNodeAccessStore().refreshCodeAddress()
  list.askAll()
  if (needsSetup) await openSettings(to)
}
</script>
