<template>
  <!-- extensions-ui-516 (founder 2026-11-26), autobyteus-661: the private network's parts of Manage Nodes, each in its own section.
       part="thisNode": this node's switch (inside This node), or why the network is not ready;
       part="requests": Asking to pair; part="found": Found on your private network (Control or Pair). -->
  <template v-if="part === 'thisNode'">
    <div v-if="mode !== 'found'" class="pn-split pn-split--center gap-3 border-t border-slate-100 px-5 py-4" :data-testid="`private-network-card-${mode}`">
      <div class="flex min-w-0 items-start gap-3">
        <span class="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg" :class="mode === 'notReady' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-500'"><PrivateNetworkIcon /></span>
        <div class="min-w-0">
          <h4 class="text-sm font-semibold leading-6 text-slate-900">{{ t(k('title')) }}</h4>
          <p v-if="networkName" class="text-sm leading-6 text-slate-700" data-testid="private-network-provider">{{ t(k('setup.provider'), { name: networkName }) }}</p>
          <p class="max-w-3xl text-sm leading-6" :class="mode === 'notReady' ? 'text-amber-900' : mode === 'vpnOffer' ? 'text-slate-700' : 'text-slate-500'" :lang="setupLang" data-testid="private-network-setup-text">{{ setupText }}</p>
          <!-- autobyteus-736 (UI/UX spec own-vpn-736): what using the VPN means, before the owner chooses it -->
          <p v-if="mode === 'vpnOffer'" class="mt-0.5 max-w-2xl text-sm leading-6 text-slate-500">{{ t('nodes.ownVpn.foundHelp') }}</p>
          <!-- Several VPNs connected at once (a company VPN and WireGuard): one line each; only one can be in use -->
          <ul v-if="mode === 'vpnOffer' && vpnOffers.length > 1" class="mt-2 max-w-xl divide-y divide-slate-100 rounded-lg border border-slate-200" data-testid="own-vpn-offers">
            <li v-for="offer in vpnOffers" :key="offer.address" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2" :data-testid="`own-vpn-offer-${offer.address}`">
              <p class="min-w-0 text-sm text-slate-700"><span class="font-mono">{{ offer.address }}</span><span class="text-slate-500"> · {{ offer.range ?? t('nodes.ownVpn.rangeUnknown') }}</span></p>
              <button
                type="button"
                class="inline-flex h-8 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60"
                :disabled="Boolean(vpn.using)"
                :data-testid="`own-vpn-use-${offer.address}`"
                @click="useVpn(offer.address)"
              ><span v-if="vpn.using === offer.address" class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ vpn.using === offer.address ? t('nodes.ownVpn.using') : t('nodes.ownVpn.use') }}</button>
            </li>
          </ul>
          <p v-if="mode === 'vpnOffer' && vpn.error" class="mt-1 text-sm text-red-600" role="alert">{{ vpn.error }}</p>
        </div>
      </div>
      <button
        v-if="mode === 'vpnOffer' && vpnOffers.length === 1"
        type="button"
        class="pn-setup-action inline-flex h-9 flex-shrink-0 items-center justify-center gap-2 rounded-md bg-blue-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-60"
        :disabled="Boolean(vpn.using)"
        data-testid="own-vpn-use"
        @click="useVpn(vpnOffers[0]!.address)"
      ><span v-if="vpn.using" class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" aria-hidden="true" />{{ vpn.using ? t('nodes.ownVpn.using') : t('nodes.ownVpn.use') }}</button>
      <NuxtLink
        v-else-if="!vpnText && mode !== 'vpnOffer'"
        :to="setupLink"
        class="pn-setup-action inline-flex min-h-9 max-w-full flex-shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-center text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        :class="{ 'pn-setup-action--wide': ownerRun }"
        data-testid="private-network-setup-link"
      >{{ setupAction }}</NuxtLink>
    </div>
    <div v-else class="border-t border-slate-100" data-testid="private-network-card">
      <div class="px-5 pb-1 pt-4">
        <h4 class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t(k('title')) }}</h4>
        <div class="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p class="text-sm text-slate-500" data-testid="private-network-line">{{ t('nodes.sections.networkLine', { network: networkLabel }) }}</p>
          <!-- autobyteus-736 (UI/UX spec own-vpn-736): another installed provider: switching is a choice with consequences (the dialog says them) -->
          <button
            v-if="otherProvider"
            type="button"
            class="rounded text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            data-testid="private-network-switch-provider"
            @click="vpn.switchFor = otherProvider.id"
          >{{ t('nodes.providerSwitch.link', { name: otherProviderName }) }}</button>
        </div>
      </div>
      <!-- Label and switch share a line; the explanation runs the card's width below (narrow windows too). -->
      <div class="px-5 pb-4 pt-3" data-testid="private-network-findable">
        <div class="flex items-center justify-between gap-4">
          <p id="pn-findable-label" class="min-w-0 text-sm font-medium text-slate-900">{{ isVpn || ownerRun ? t('nodes.ownVpn.findable.label') : t(k('findable.label')) }}</p>
          <SwitchControl :on="network.visibility.privateNetwork" labelled-by="pn-findable-label" test-id="private-network-findable-switch" @toggle="toggleVisible" />
        </div>
        <p class="mt-0.5 max-w-2xl text-sm leading-6 text-slate-500">{{ ownerRun ? t('nodes.abVpn.findableHelp') : isVpn ? t('nodes.ownVpn.findable.help') : t(k('findable.help')) }}</p>
      </div>
    </div>
  </template>

  <!-- Asking to pair: only while someone asks -->
  <section v-else-if="part === 'requests' && shownRequests.length" class="pn-section overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm" data-testid="private-network-requests">
    <div class="px-5 pb-3 pt-5">
      <h3 class="text-base font-semibold text-slate-900">{{ t(k('requests.title')) }}</h3>
      <p class="mt-1 max-w-3xl text-sm text-slate-500">{{ t('nodes.sections.requestsLead') }}</p>
    </div>
    <ul class="divide-y divide-slate-100 border-t border-slate-100">
      <li v-for="request in shownRequests" :key="request.id" class="bg-blue-50/40 px-5 py-3.5" :data-testid="`private-network-request-${request.name}`">
        <div class="pn-split gap-3">
          <div class="min-w-0">
            <!-- private-network-661 (D-5, REQ-008): without a known account (asked by plain address, or a VPN that has no
              accounts, autobyteus-945) the request names the node's address -->
            <p v-if="!request.machine || !request.account" class="text-sm font-semibold text-slate-900">{{ t(k('requests.wantsAddress'), { name: request.name, address: plainAddress(request.address) }) }}</p>
            <template v-else>
              <p class="text-sm font-semibold text-slate-900">{{ t(k('requests.wants'), { name: request.name, account: who(request.account) }) }}</p>
              <p class="mt-0.5 text-xs text-slate-500"><span class="font-mono">{{ network.machineOf(request.machine)?.ip ?? plainAddress(request.address) }}</span></p>
            </template>
            <p class="mt-1.5 max-w-2xl text-sm leading-5 text-slate-600">{{ request.machine && network.othersAccount(request.account) ? t(k('requests.teammate'), { account: network.othersAccount(request.account)! }) : t(k('requests.teammateAddress')) }}</p>
            <p v-if="requestError[request.id]" class="mt-1.5 text-sm text-red-600" role="alert">{{ requestError[request.id] }}</p>
          </div>
          <div class="flex flex-shrink-0 items-center gap-2">
            <span v-if="accepting === request.id" class="inline-flex items-center gap-2 text-sm text-slate-600" role="status"><span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ t(k('found.pairing')) }}</span>
            <template v-else>
              <button type="button" class="h-8 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :data-testid="`private-network-reject-${request.name}`" @click="reject(request.id)">{{ t(k('requests.reject')) }}</button>
              <button type="button" class="h-8 rounded-md bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1" :data-testid="`private-network-accept-${request.name}`" @click="accept(request.id)">{{ t(k('requests.accept')) }}</button>
            </template>
          </div>
        </div>
      </li>
    </ul>
  </section>

  <!-- Found on your VPN: for Your VPN (autobyteus-736) and for a VPN the owner runs (autobyteus-945) -->
  <VpnFoundCard v-else-if="part === 'found' && mode === 'found' && (isVpn || ownerRun)" />
  <!-- Found on your private network: nodes in neither "Controlled nodes" nor "Paired nodes" -->
  <section v-else-if="part === 'found' && mode === 'found'" class="pn-section overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" data-testid="private-network-found-card">
    <div class="flex items-start justify-between gap-4 px-5 pb-4 pt-5">
      <div class="min-w-0">
        <h3 class="text-base font-semibold text-slate-900">{{ t(k('found.title')) }}</h3>
        <p class="mt-1 max-w-3xl text-sm text-slate-500">{{ t('nodes.sections.foundLead', { network: networkLabel }) }}</p>
      </div>
      <button
        type="button"
        class="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        :title="t(k('found.checkAgain'))"
        :aria-label="t(k('found.checkAgain'))"
        data-testid="private-network-check-again"
        @click="checkAgain"
      >
        <svg class="h-[18px] w-[18px]" :class="checking ? 'animate-spin motion-reduce:animate-none' : ''" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M16 10a6 6 0 1 1-1.76-4.24M16 4v3.5h-3.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </div>
    <ul v-if="shown.length" class="divide-y divide-slate-100 border-t border-slate-100" data-testid="private-network-found">
      <li v-for="node in shown" :key="node.nodeId" class="px-5 py-3.5" :data-testid="`private-network-found-${node.name}`">
        <div class="pn-split gap-3">
          <div class="flex min-w-0 items-start gap-3">
            <span class="mt-[7px] inline-block h-2.5 w-2.5 flex-shrink-0 rounded-full" :class="online(node) ? 'bg-emerald-500' : 'bg-slate-300'" role="img" :aria-label="online(node) ? t(k('found.online')) : t(k('found.offline'))" />
            <div class="min-w-0">
              <p class="text-sm font-semibold leading-6 text-slate-900">{{ node.name }}</p>
              <p class="text-xs leading-4 text-slate-500"><span class="font-mono">{{ machine(node)?.ip ?? plainAddress(node.address) }}</span> · {{ addedBy(node) }}</p>
              <p class="mt-1 text-xs font-medium" :class="KIND_CLASS[kindOf(node)]">{{ kindLine(node) }}</p>
            </div>
          </div>
          <div class="pn-actions flex flex-shrink-0 items-center gap-2">
            <template v-if="phaseOf(node) === 'declined'">
              <span class="text-sm text-slate-600" role="status" :data-testid="`private-network-declined-${node.name}`">{{ owner(node) ? t(k('found.declined'), { account: owner(node) }) : t(k('found.declinedUnknown')) }}</span>
              <button type="button" class="h-8 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60" :disabled="askingOnLocal(node)" :data-testid="`private-network-pair-again-${node.name}`" @click="pair(node)">{{ t(k('found.pairAgain')) }}</button>
            </template>
            <template v-else-if="phaseOf(node) === 'waiting'">
              <span class="text-sm text-slate-600" role="status">{{ owner(node) ? t(k('found.waiting'), { account: owner(node) }) : t(k('found.waitingUnknown')) }}</span>
              <button type="button" class="rounded px-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :data-testid="`private-network-cancel-${node.name}`" @click="network.cancel(keyOf(node))">{{ t(k('found.cancel')) }}</button>
            </template>
            <span v-else-if="phaseOf(node) === 'reaching'" class="inline-flex items-center gap-2 text-sm text-slate-600" role="status"><span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ t(k('found.pairing')) }}</span>
            <!-- someone else's node: Pair sends a request; its owner accepts -->
            <button
              v-else-if="kindOf(node) === 'teammate'"
              type="button"
              class="h-8 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60"
              :disabled="!online(node) || askingOnLocal(node)"
              :data-testid="`private-network-pair-${node.name}`"
              @click="pair(node)"
            >{{ t(k('found.pair')) }}</button>
            <!-- a machine your account added: Control with its access code; it pairs from "Controlled nodes" afterwards -->
            <button
              v-else-if="controlOpen !== node.nodeId"
              type="button"
              class="h-8 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60"
              :disabled="!online(node)"
              :data-testid="`private-network-control-${node.name}`"
              @click="openControl(node)"
            >{{ t('nodes.sections.control') }}</button>
          </div>
        </div>
        <p v-if="pairError[node.nodeId]" class="ml-5 mt-2 text-sm text-red-600" role="alert" :data-testid="`private-network-pair-error-${node.name}`">{{ pairError[node.nodeId] }}</p>
        <p v-if="kindOf(node) === 'unknown'" class="ml-5 mt-2 flex max-w-3xl items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-900" :data-testid="`private-network-unknown-${node.name}`">
          <NodeNoticeIcon class="mt-0.5" tone="warn" />{{ t('nodes.sections.unknownWarning') }}
        </p>
        <!-- Control: the node's access code, inline -->
        <form v-if="controlOpen === node.nodeId" class="ml-5 mt-2 max-w-3xl" :data-testid="`private-network-control-form-${node.name}`" @submit.prevent="control(node)">
          <div class="flex flex-wrap items-center gap-2">
            <input
              v-model="controlCode"
              type="text"
              spellcheck="false"
              autocomplete="off"
              class="h-9 min-w-0 flex-1 basis-64 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 shadow-sm placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              :class="controlError ? 'border-red-300' : ''"
              :placeholder="t('nodes.nodeCode.fieldPlaceholder')"
              :aria-label="t('nodes.nodeCode.codeLabel', { name: node.name })"
              :disabled="controlBusy"
              :data-testid="`private-network-control-code-${node.name}`"
            >
            <button type="submit" class="h-9 rounded-md bg-blue-600 px-3.5 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-50" :disabled="controlBusy || !controlCode.trim() || controlNeedsJoin" :data-testid="`private-network-control-add-${node.name}`">{{ t('nodes.sections.controlAdd') }}</button>
            <button type="button" class="rounded px-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :disabled="controlBusy" @click="closeControl">{{ t(k('found.cancel')) }}</button>
          </div>
          <NodeJoinFirstNotice v-if="controlNeedsJoin && !controlError && controlRead" inline class="mt-1.5" :address="controlRead.address" />
          <p v-if="controlError" class="mt-1.5 text-sm text-red-600" role="alert" :data-testid="`private-network-control-error-${node.name}`">{{ controlError }}</p>
          <p v-else-if="controlStep" class="mt-1.5 flex items-center gap-2 text-sm text-slate-600" role="status"><span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ controlStep }}</p>
          <p v-else-if="!controlNeedsJoin" class="mt-1.5 text-xs leading-5 text-slate-500">{{ t('nodes.sections.controlHint', { name: node.name }) }}</p>
        </form>
      </li>
    </ul>
    <p v-else class="border-t border-slate-100 px-5 py-6 text-center text-sm text-slate-500" data-testid="private-network-found-empty">{{ t(k('found.empty')) }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, reactive, ref, watch } from 'vue'
import NodeJoinFirstNotice from '~/components/settings/nodes/NodeJoinFirstNotice.vue'
import NodeNoticeIcon from '~/components/settings/nodes/NodeNoticeIcon.vue'
import VpnFoundCard from '~/components/settings/nodes/VpnFoundCard.vue'
import { useOwnVpnStore } from '~/stores/ownVpnStore'
import { useThisNodeAccessStore } from '~/stores/thisNodeAccessStore'
import { useAddWithAccessCode } from '~/composables/useAddWithAccessCode'
import { useLocalization } from '~/composables/useLocalization'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeStore } from '~/stores/nodeStore'
import { foundPairKey, usePrivateNetworkNodesStore, type FoundOnPrivateNetwork, type PairPhase } from '~/stores/privateNetworkNodesStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { extensionMessageTextOf, extensionTextOf } from '~/types/extensions'
import { EMBEDDED_ENTRY_ID } from '~/types/node'
import { readAccessCode } from '~/utils/accessCode'
import { NodeSettingsError } from '~/utils/nodeSettingsError'

/**
 * extensions-ui-516 Part B with autobyteus-661: Manage Nodes → the private network (pairing-contract §1–§7). Finding
 * grants nothing: someone else's node pairs with Pair and its owner's Accept; a machine your account added that this
 * AutoByteus does not control is flagged, and comes under control only with its access code.
 */
const props = defineProps<{ part: 'thisNode' | 'requests' | 'found' }>()
const { t, resolvedLocale } = useLocalization()
const k = (key: string) => `nodes.privateNetwork.${key}`
const network = usePrivateNetworkNodesStore()
const extensions = useExtensionsStore()
const nodeStore = useNodeStore()
const list = useNodeListStore()
const windowNode = useWindowNodeContextStore()
const checking = ref(false)

/**
 * The node's network provider, an installed extension found by its role (autobyteus-737 REQ-014); its own name labels
 * the network. The card never offers one that is not installed: installing happens on the Extensions page.
 */
const item = computed(() => extensions.networkExtension)
const networkName = computed(() => (item.value ? extensionTextOf(item.value, String(resolvedLocale.value ?? 'en')).name : null))
/** "Tailscale · alex@…": the network extension's name and this machine's account; the slot's title without an extension. */
const networkLabel = computed(() => {
  const name = networkName.value ?? t(k('title'))
  // autobyteus-736 (UI/UX spec own-vpn-736): "Your VPN · 10.77.0.2": the VPN knows no accounts; this computer's VPN address instead.
  if (isVpn.value && vpn.status?.vpn) return `${name} · ${vpn.status.vpn.address}`
  if (ownerRun.value && network.thisMachine) return `${name} · ${network.thisMachine.ip}`
  return network.ownerAccount ? `${name} · ${network.ownerAccount}` : name
})
/** autobyteus-736 (UI/UX spec own-vpn-736): the Your VPN provider (autobyteus-736 mode 1) and its own status (the VPN this computer is on). */
const vpn = useOwnVpnStore()
const isVpn = computed(() => item.value?.networkKind === 'routed')
/** autobyteus-945: a VPN the owner runs himself (AutoByteus VPN): it knows no accounts, and is set up in its settings. */
const ownerRun = computed(() => item.value?.ownerRun === true)
const needsSetup = computed(() => ownerRun.value && item.value?.state === 'installed' && item.value.enabled === true && item.value.needsSetup)
/** The extension's own status line, in the app's language. */
const itemMessage = computed(() => (item.value ? extensionMessageTextOf(item.value, String(resolvedLocale.value ?? 'en')) : null))
const setupLink = computed(() => (ownerRun.value ? `/settings?section=extensions&extension=${item.value!.id}` : '/settings?section=extensions#network-providers'))
/** Another installed network provider that could take over (the switch link; one provider is on per node). */
const otherProvider = computed(() => extensions.networkProviders.find((other) => other.id !== item.value?.id && other.state === 'installed') ?? null)
const otherProviderName = computed(() => (otherProvider.value ? extensionTextOf(otherProvider.value, String(resolvedLocale.value ?? 'en')).name : ''))
/** Your VPN's texts where AutoByteus says them itself: no VPN on this computer, the VPN app off, a VPN found. */
const vpnText = computed(() => {
  if (!isVpn.value || item.value?.starting || item.value?.state !== 'installed' || item.value?.enabled !== true) return ''
  const s = vpn.status
  if (s?.state === 'noVpn') return t('nodes.ownVpn.noVpn')
  if (s?.state === 'vpnOff') return t('nodes.ownVpn.vpnOff')
  const offer = s?.offers[0]
  if (s?.state === 'changed' && offer) return t('nodes.ownVpn.changed', { previous: s.previous ?? '', address: offer.address, range: offer.range ?? t('nodes.ownVpn.rangeUnknown') })
  if (s?.state === 'found' && s.offers.length > 1) return t('nodes.ownVpn.foundSeveral', { count: s.offers.length })
  if (s?.state === 'found' && offer) return offer.range ? t('nodes.ownVpn.found', { address: offer.address, range: offer.range }) : t('nodes.ownVpn.foundNoRange', { address: offer.address })
  return ''
})
/** The connected VPNs the owner can choose (one, several, or a different one than before). */
const vpnOffers = computed(() => vpn.status?.offers ?? [])
async function useVpn(address: string): Promise<void> {
  // The node now has an address other computers reach (its VPN address): Create access code appears, and its code carries it.
  if (await vpn.useNetwork(address)) await Promise.all([load(), useThisNodeAccessStore().refreshCodeAddress()])
}
/**
 * What this node's private network allows: `found` while joined; `notReady` while the network program
 * holds it (approval, sign-in expired, signed out, unreachable, not joined); `setup` when no provider is installed or
 * it is turned off. Without the extension list (a window that cannot read it), the node's own overview decides.
 */
const mode = computed<'setup' | 'notReady' | 'found' | 'vpnOffer'>(() => {
  // Starting right after Install or On: not "turned off"; the extension's own message ("Starting the network program…").
  if (item.value?.starting) return 'notReady'
  if (item.value && (item.value.state !== 'installed' || item.value.enabled === false)) return 'setup'
  if (needsSetup.value) return 'setup'
  // autobyteus-736 (UI/UX spec own-vpn-736): Your VPN: a VPN found and not used yet offers "Use this network"; none found is a quiet setup line;
  // the VPN app off is a condition (amber) that ends by itself when the app connects again.
  if (isVpn.value) {
    const state = vpn.status?.state
    if (state === 'found' || state === 'changed') return 'vpnOffer'
    if (state === 'noVpn') return 'setup'
    if (state === 'vpnOff') return 'notReady'
  }
  if (network.ready) return 'found'
  return network.state === 'notSetUp' ? 'setup' : 'notReady'
})
/** Requests over the private network need it ready; a request by plain address (D-5) arrives without it. */
const shownRequests = computed(() => network.pending.filter((request) => !request.machine || mode.value === 'found'))
const setupText = computed(() => {
  if (vpnText.value) return vpnText.value
  if (needsSetup.value) return t('nodes.abVpn.notSetUp')
  if (mode.value === 'notReady' && ownerRun.value && itemMessage.value?.text) return itemMessage.value.text
  if (mode.value === 'notReady') return (item.value?.starting ? item.value.message : null) ?? network.overview?.message ?? ''
  const name = networkName.value
  if (!name) return t(k('setup.none'))
  // A provider being installed, updated or failed says so on its own card in Extensions.
  return item.value?.state === 'installed' ? t(k('setup.off'), { name }) : (item.value?.failureMessage ?? item.value?.progress?.message ?? item.value?.message ?? '')
})
/** A line a provider wrote is in its own language; the app's texts are in the app's. */
const setupLang = computed(() => {
  if (mode.value !== 'notReady' || vpnText.value) return undefined
  return ownerRun.value && itemMessage.value?.text ? itemMessage.value.lang : 'en'
})
/** "Open Tailscale" with a provider installed; "Install one in Extensions" without one. */
const setupAction = computed(() => (networkName.value ? t(k('setup.open'), { name: networkName.value }) : t(k('setup.install'))))
const plainAddress = (address: string): string => address.replace(/^https?:\/\//i, '').replace(/\/+$/, '')
const machine = (node: FoundOnPrivateNetwork) => network.machineOf(node.machine.id)
const online = (node: FoundOnPrivateNetwork): boolean => machine(node)?.online === true
const who = (account: string | null): string => (network.accountLabel(account) === 'you' ? t(k('found.you')) : network.accountLabel(account))
/** "added by …"; a machine shared from another tailnet: "shared by …", or "shared with you" when Tailscale does not say by whom (REQ-016). */
const addedBy = (node: FoundOnPrivateNetwork): string => {
  const sharedBy = node.machine.sharedBy ?? machine(node)?.sharedBy ?? null
  if (sharedBy !== null) return sharedBy ? t(k('found.sharedBy'), { account: sharedBy }) : t(k('found.sharedUnknown'))
  return node.mine ? t(k('found.addedByYou')) : t(k('found.addedBy'), { account: who(node.machine.account) })
}
/** Whose node it is, as far as the network says. */
const owner = (node: FoundOnPrivateNetwork): string => who(node.machine.sharedBy || node.machine.account)
const KIND_CLASS: Record<'teammate' | 'unknown', string> = { teammate: 'text-slate-600', unknown: 'text-amber-700' }
const kindOf = (node: FoundOnPrivateNetwork): 'teammate' | 'unknown' => (node.mine ? 'unknown' : 'teammate')
const kindLine = (node: FoundOnPrivateNetwork): string => {
  if (kindOf(node) !== 'teammate') return t(k('found.kindUnknown'))
  // "{{account}}'s node" names someone else's account only, never the owner's ("you's"; CR-T6-006).
  const account = network.othersAccount(node.machine.sharedBy || node.machine.account)
  return account ? t(k('found.kindTeammate'), { account }) : t(k('found.kindTeammateUnknown'))
}
/** Found lists nodes in neither "Controlled nodes" (a desktop entry) nor "Paired nodes" (a peer of this node). */
const shown = computed(() => network.foundOnPrivate.filter((node) => !nodeStore.nodes.some((entry) => entry.nodeId === node.nodeId)
  && !list.rows.some((row) => row.nodeId === node.nodeId)))

const load = (): Promise<void> => network.load({
  isEmbeddedWindow: windowNode.isEmbeddedWindow,
  embeddedBaseUrl: nodeStore.nodes.find((entry) => entry.id === EMBEDDED_ENTRY_ID)?.baseUrl ?? null,
})
async function checkAgain(): Promise<void> {
  checking.value = true
  try { await network.loadFound() } finally { checking.value = false }
}
async function toggleVisible(): Promise<void> {
  await network.setVisibility({ privateNetwork: !network.visibility.privateNetwork }).catch(() => undefined)
}

// ---- Asking to pair
const accepting = ref<string | null>(null)
const requestError = reactive<Record<string, string>>({})
const failureText = (error: unknown): string => (error instanceof NodeSettingsError ? error.failure.message : error instanceof Error ? error.message : String(error))
async function accept(id: string): Promise<void> {
  accepting.value = id
  delete requestError[id]
  try {
    await network.accept(id)
    list.askAll()
  } catch (error) {
    requestError[id] = failureText(error)
  } finally {
    accepting.value = null
  }
}
async function reject(id: string): Promise<void> {
  delete requestError[id]
  await network.reject(id).catch((error: unknown) => { requestError[id] = failureText(error) })
}

// ---- Pair with someone else's node (a request its owner accepts)
const keyOf = (node: FoundOnPrivateNetwork): string => foundPairKey('private', node.nodeId)
const phaseOf = (node: FoundOnPrivateNetwork): PairPhase | undefined => network.phases[keyOf(node)]
/** The node's row under Found on your local network is asking right now: one request per node at a time (autobyteus-944). */
const askingOnLocal = (node: FoundOnPrivateNetwork): boolean => network.phases[foundPairKey('local', node.nodeId)] === 'reaching'
const pairError = reactive<Record<string, string>>({})
async function pair(node: FoundOnPrivateNetwork): Promise<void> {
  delete pairError[node.nodeId]
  try {
    await network.requestPair({ key: keyOf(node), address: node.address, nodeId: node.nodeId, machine: node.machine.id, name: node.name }, () => list.askAll())
  } catch (error) {
    pairError[node.nodeId] = failureText(error)
  }
}

// ---- Control: a machine your own account added, made a node this AutoByteus controls with its access code (pairing-contract §6)
const controlOpen = ref<string | null>(null)
const controlCode = ref('')
const controlError = ref('')
const controlStep = ref('')
const controlBusy = ref(false)
const adder = useAddWithAccessCode()
const controlRead = computed(() => {
  const reading = controlCode.value.trim() ? readAccessCode(controlCode.value) : null
  return reading?.ok ? reading.fields : null
})
/** private-network-661 (REQ-010): a found node's code carries its private address; this computer's node must be on the network. */
const controlNeedsJoin = computed(() => network.needsJoinFor(controlRead.value?.address))
const openControl = (node: FoundOnPrivateNetwork): void => { controlOpen.value = node.nodeId; controlCode.value = ''; controlError.value = '' }
const closeControl = (): void => { controlOpen.value = null; controlCode.value = ''; controlError.value = '' }
async function control(node: FoundOnPrivateNetwork): Promise<void> {
  if (controlBusy.value) return
  controlBusy.value = true
  controlError.value = ''
  try {
    const result = await adder.add(controlCode.value, { expectNodeId: node.nodeId, expectName: node.name, onStep: (step) => { controlStep.value = step } })
    if (!result.ok) {
      controlError.value = result.field === 'duplicate' ? t('settings.components.settings.NodesPage.add.duplicate', { name: result.existing }) : result.message
      return
    }
    closeControl()
  } finally {
    controlStep.value = ''
    controlBusy.value = false
  }
}

onMounted(() => {
  if (props.part !== 'thisNode') return
  void extensions.refresh().catch(() => undefined)
  void load()
})
// autobyteus-736 (UI/UX spec own-vpn-736): Your VPN's status follows its card (installed, turned on, switched to); a VPN in use is looked through.
watch(() => (props.part === 'thisNode' && isVpn.value ? `${item.value?.state}:${item.value?.enabled}:${item.value?.starting}` : ''), async (key) => {
  if (!key) return
  await vpn.refresh()
  if (vpn.status?.state === 'using') void vpn.look()
}, { immediate: true })

const PrivateNetworkIcon = defineComponent({
  render: () => h('svg', { class: 'h-5 w-5', viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'aria-hidden': 'true' }, [
    h('circle', { cx: '10', cy: '4.5', r: '2' }), h('circle', { cx: '4.5', cy: '15', r: '2' }), h('circle', { cx: '15.5', cy: '15', r: '2' }),
    h('path', { d: 'M9 6.3 5.5 13.2M11 6.3l3.5 6.9M6.5 15h7', 'stroke-linecap': 'round' }),
  ]),
})
const SwitchControl = defineComponent({
  props: { on: Boolean, labelledBy: { type: String, default: '' }, testId: { type: String, default: '' } },
  emits: ['toggle'],
  setup(switchProps, { emit }) {
    return () => h('div', { class: 'inline-flex flex-shrink-0 items-center gap-3 pt-0.5' }, [
      h('span', { class: ['text-sm font-medium', switchProps.on ? 'text-emerald-700' : 'text-slate-500'], 'aria-hidden': 'true' }, switchProps.on ? t(k('on')) : t(k('off'))),
      h('button', {
        type: 'button', role: 'switch', 'aria-checked': switchProps.on, 'aria-labelledby': switchProps.labelledBy, 'data-testid': switchProps.testId,
        class: ['relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1', switchProps.on ? 'bg-emerald-500' : 'bg-slate-300'],
        onClick: () => emit('toggle'),
      }, [h('span', { 'aria-hidden': 'true', class: ['inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none', switchProps.on ? 'translate-x-5' : 'translate-x-0.5'] })]),
    ])
  },
})
</script>

<style scoped>
/* autobyteus-661 F-PC-01: these parts follow their card's width, not the window's (the card sits beside the sidebar,
   so the window's width says little about it): stacked below 36rem of the card, side by side from there. */
.pn-section { container-type: inline-size; }
.pn-split { display: flex; flex-direction: column; }
.pn-setup-action { align-self: flex-start; }
.pn-setup-action--wide { align-self: stretch; }
.pn-actions { padding-left: 1.25rem; }
@container (min-width: 36rem) {
  .pn-split { flex-direction: row; align-items: flex-start; justify-content: space-between; }
  .pn-split--center { align-items: center; }
  .pn-setup-action { align-self: auto; }
  .pn-actions { padding-left: 0; }
}
</style>
