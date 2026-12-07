<template>
  <div data-testid="node-code-panel">
    <button
      v-if="!made"
      type="button"
      class="inline-flex h-9 items-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60"
      :disabled="busy"
      data-testid="node-code-make"
      @click="make"
    >
      <span v-if="busy" class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" aria-hidden="true" />
      {{ busy ? t(k('making')) : t(k('make')) }}
    </button>
    <p v-if="error" class="mt-2 text-sm text-red-700" role="alert" data-testid="node-code-error">{{ error }}</p>

    <div v-if="made" class="rounded-xl border border-slate-200 bg-slate-50 p-4" :class="expired ? 'opacity-90' : ''" data-testid="node-code">
      <div class="ncp-split gap-4">
        <img :src="made.qr" :alt="t(k('qrAlt'))" class="h-[132px] w-[132px] flex-none rounded-md border border-slate-200 bg-white p-1" :class="expired || used ? 'opacity-30' : ''">
        <div class="min-w-0">
          <h4 class="text-sm font-semibold text-slate-900">{{ t(k('title'), { node: nodeName }) }}</h4>
          <!-- autobyteus-736 (UI/UX spec own-vpn-736): on Your VPN the code carries this node's VPN address (the other computer needs nothing else) -->
          <p v-if="vpnAddress" class="mt-1 text-[0.8125rem] leading-[1.125rem] text-slate-600" data-testid="node-code-vpn-address">{{ t('nodes.ownVpn.codeAddress', { address: vpnAddress }) }}</p>
          <p class="mt-1 text-[0.8125rem] leading-[1.125rem] text-slate-600">{{ t(k('where')) }}</p>
          <p class="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[0.8125rem] leading-[1.125rem] text-amber-900">
            <NodeNoticeIcon class="mt-0.5" tone="warn" />{{ t(k('secret')) }}
          </p>
          <p class="mt-2 text-xs tabular-nums" :class="used ? 'text-emerald-700' : 'text-slate-600'" aria-live="polite" data-testid="node-code-state">
            {{ used ? t(k('used')) : expired ? t(k('expired')) : t(k('expires'), { time: left }) }}
          </p>
        </div>
      </div>
      <textarea
        readonly
        rows="4"
        class="mt-3 w-full resize-none break-all rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-xs leading-[18px] text-slate-700"
        :class="expired || used ? 'opacity-40' : ''"
        :aria-label="t(k('label'))"
        :value="made.text"
        data-testid="node-code-text"
        @focus="($event.target as HTMLTextAreaElement).select()"
      />
      <div class="mt-3 flex flex-wrap gap-2">
        <button v-if="expired || used" type="button" class="h-9 rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2" data-testid="node-code-again" @click="make">{{ t(k('again')) }}</button>
        <button v-else type="button" class="h-9 rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2" data-testid="node-code-copy" @click="copy">{{ copied ? t(k('copied')) : t(k('copy')) }}</button>
        <button type="button" class="h-9 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="node-code-done" @click="close">{{ t(k('done')) }}</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import NodeNoticeIcon from '~/components/settings/nodes/NodeNoticeIcon.vue'
import { useOwnVpnStore } from '~/stores/ownVpnStore'
import { useLocalization } from '~/composables/useLocalization'
import { toQrCodeDataUrl } from '~/services/qr/qrCodeDataUrlService'
import { useThisNodeAccessStore } from '~/stores/thisNodeAccessStore'

/**
 * Create access code (autobyteus-661 REQ-021; extensions-ui-516 TR-021): this node makes the code
 * (`POST /rest/node-access/access-codes`), shown with its QR, Copy, the expiry and the password warning. It is used once
 * another AutoByteus controls this node: a new entry appears in Controlled by, read every few seconds while it shows.
 */
defineProps<{ nodeName: string }>()
const emit = defineEmits<{ used: [] }>()
const { t } = useLocalization()
const k = (key: string) => `nodes.nodeCode.${key}`
const access = useThisNodeAccessStore()
const ownVpn = useOwnVpnStore()
const vpnAddress = computed(() => (ownVpn.status?.state === 'using' ? access.codeAddress : null))

const USED_CHECK_MS = 5_000
const made = ref<{ text: string; qr: string; expiresAt: number } | null>(null)
const busy = ref(false)
const copied = ref(false)
const error = ref('')
const now = ref(Date.now())
const used = ref(false)
let known = new Set<string>()
let ticker: ReturnType<typeof setInterval> | null = null
let checker: ReturnType<typeof setInterval> | null = null

const expired = computed(() => Boolean(made.value) && now.value >= made.value!.expiresAt)
const left = computed(() => {
  const ms = Math.max(0, (made.value?.expiresAt ?? 0) - now.value)
  return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
})

const stop = (): void => {
  if (ticker) clearInterval(ticker)
  if (checker) clearInterval(checker)
  ticker = null
  checker = null
}

const checkUsed = async (): Promise<void> => {
  if (!made.value || used.value || expired.value) return
  await access.refreshControllers()
  if (access.controllers.some((entry) => !known.has(entry.credentialId))) {
    used.value = true
    emit('used')
  }
}

async function make(): Promise<void> {
  busy.value = true
  error.value = ''
  used.value = false
  stop()
  await access.refreshControllers()
  known = new Set(access.controllers.map((entry) => entry.credentialId))
  const result = await access.createAccessCode()
  busy.value = false
  if (!result.ok) {
    made.value = null
    error.value = t(k('errorCreate'), { message: result.message })
    return
  }
  made.value = { text: result.code.accessCode, qr: await toQrCodeDataUrl(result.code.accessCode), expiresAt: Date.parse(result.code.expiresAt) }
  now.value = Date.now()
  ticker = setInterval(() => { now.value = Date.now() }, 1000)
  checker = setInterval(() => { void checkUsed() }, USED_CHECK_MS)
}
async function copy(): Promise<void> {
  try { await navigator.clipboard.writeText(made.value?.text ?? '') } catch { /* select-and-copy stays possible */ }
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}
function close(): void { made.value = null; stop() }
onBeforeUnmount(stop)
</script>

<style scoped>
/* autobyteus-661 F-PC-01: these parts follow their card's width, not the window's (the card sits beside the sidebar,
   so the window's width says little about it): stacked below 36rem of the card, side by side from there. */
.ncp-split { display: flex; flex-direction: column; }
@container (min-width: 36rem) {
  .ncp-split { flex-direction: row; align-items: flex-start; }
}
</style>
