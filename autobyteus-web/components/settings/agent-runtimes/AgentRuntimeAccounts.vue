<template>
  <!-- A runtime's accounts, under its row. Shown once the runtime has a second account, or while
       one is being added; with one account the row stays as it was. Each account: its label (click to rename an added one), its
       sign-in, its usage, and one place that says In use or makes it so (Use, Sign in, Check again). -->
  <section ref="root" class="runtime-accounts" :aria-label="t('settings.agentRuntimes.accounts.listLabel', { name })" :data-testid="`runtime-${kind}-accounts`">
    <ul class="ra-rows">
      <li v-for="account in accounts" :key="account.id" class="ra-row" :data-testid="`runtime-${kind}-account-${labelOf(account)}`" :data-active="account.active ? 'true' : 'false'">
        <!-- Remove asks first -->
        <div v-if="removing === account.id" class="ra-full py-1" data-testid="account-remove-confirm" @keydown.esc.prevent="cancelRemoving(account)">
          <p class="text-sm text-gray-900">{{ t('settings.agentRuntimes.accounts.removeQuestion', { label: labelOf(account) }) }}</p>
          <p class="mt-0.5 text-sm text-gray-600">{{ t('settings.agentRuntimes.accounts.removeNote', { name }) }}</p>
          <p v-if="refusalFor === account.id && refusal" class="mt-1 text-sm text-red-700" role="alert" data-testid="account-refusal">{{ refusal }}</p>
          <div class="mt-2 flex gap-2">
            <button type="button" :class="dangerButton" :disabled="busy" data-testid="account-remove-yes" :data-account="account.id" @click="remove(account)">{{ t('settings.agentRuntimes.accounts.remove') }}</button>
            <button type="button" :class="secondaryButton" :disabled="busy" data-testid="account-remove-cancel" @click="cancelRemoving(account)">{{ t('settings.agentRuntimes.signIn.cancel') }}</button>
          </div>
        </div>

        <template v-else>
          <div class="ra-name min-w-0">
            <VaultName v-if="account.id !== 'default'" :name="labelOf(account)" :problem="(label) => labelProblem(label, account.id)" :rename="(label) => rename(account, label)" />
            <p v-else class="break-words text-sm font-medium leading-6 text-gray-900 max-lg:text-base">{{ labelOf(account) }}</p>
          </div>

          <div class="ra-facts min-w-0 text-sm">
            <p v-if="account.state === 'CHECKING' || checking === account.id" class="flex items-center gap-2 leading-6 text-gray-500"><span class="h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.checking') }}</p>
            <p v-else-if="account.state === 'SIGNED_IN'" class="flex items-center gap-1.5 leading-6 text-gray-700"><span class="h-1.5 w-1.5 rounded-full bg-green-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.signIn.signedIn') }}</p>
            <p v-else-if="account.state === 'SIGNED_OUT'" class="flex items-center gap-1.5 leading-6 text-amber-700"><span class="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true"></span>{{ t('settings.agentRuntimes.signIn.notSignedIn') }}</p>
            <p v-else class="leading-6 text-gray-500">{{ t('settings.agentRuntimes.signIn.unknown') }}</p>
          </div>

          <div class="ra-usage min-w-0 text-sm" :data-testid="`account-usage`">
            <template v-if="account.state === 'SIGNED_IN'">
              <p v-if="account.usage.state === 'unknown'" class="leading-6 text-gray-500">{{ t('settings.agentRuntimes.accounts.usageUnknown') }}</p>
              <p v-for="limit in account.usage.limits" v-else :key="limit.name" class="leading-6">
                <span class="text-gray-900">{{ limit.name }}</span>{{ ' ' }}
                <span :class="remainingClass(limit.remainingPercent)">{{ limit.remainingPercent === null
                  ? t('settings.modelRouting.runtimesNow.limits.remainingNotReported')
                  : t('settings.modelRouting.runtimesNow.limits.remaining', { percent: limit.remainingPercent }) }}</span>
                <span v-if="limit.resetsAt" class="text-gray-500"> · {{ t('settings.modelRouting.runtimesNow.limits.resets', { time: localTime(limit.resetsAt, locale) }) }}</span>
              </p>
            </template>
            <p v-else-if="account.state === 'UNKNOWN'" class="leading-6 text-gray-500">{{ t('settings.agentRuntimes.accounts.usageUnknown') }}</p>
          </div>

          <!-- One place says whether this account is in use, or makes it so -->
          <div class="ra-action">
            <span v-if="account.active" class="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700" data-testid="account-in-use"><span class="h-1.5 w-1.5 rounded-full bg-green-500" aria-hidden="true"></span>{{ t('settings.agentRuntimes.accounts.inUse') }}</span>
            <button v-else-if="account.state === 'SIGNED_IN'" type="button" class="w-full" :class="secondaryButton" :disabled="busy" :aria-label="t('settings.agentRuntimes.accounts.useAria', { label: labelOf(account), name })" data-testid="account-use" @click="use(account)">{{ t('settings.agentRuntimes.accounts.use') }}</button>
          </div>

          <div class="ra-remove">
            <button v-if="account.id !== 'default' && !account.active" type="button" :class="[linkButton, 'text-red-700 hover:text-red-800']" :disabled="busy" :aria-label="`${t('settings.agentRuntimes.accounts.remove')}: ${labelOf(account)}`" data-testid="account-remove" :data-account="account.id" @click="startRemoving(account)">{{ t('settings.agentRuntimes.accounts.remove') }}</button>
          </div>

          <!-- The sign-in step of an account that is not signed in, the same for both ways: one sentence, then what to press.
               Codex, Grok: Sign in opens the vendor's own sign-in in the browser. Claude, Antigravity: the command, Copy, Check again. -->
          <div v-if="(account.state === 'SIGNED_OUT' || checking === account.id) && signInHere" class="ra-step text-sm" data-testid="account-step">
            <template v-if="account.signInCommand">
              <p class="text-gray-600">{{ ownNode ? t('settings.agentRuntimes.accounts.runCommand') : t('settings.agentRuntimes.accounts.runCommandOnNode') }}</p>
              <div class="mt-1.5 flex flex-wrap items-start gap-2">
                <code class="min-w-0 flex-1 basis-64 select-all [overflow-wrap:anywhere] rounded-lg border border-gray-200 bg-white px-3 py-2 font-mono text-xs leading-5 text-gray-800" data-testid="account-command">{{ account.signInCommand }}</code>
                <div class="flex gap-2">
                  <button type="button" :class="secondaryButton" :aria-label="t('settings.agentRuntimes.accounts.copyAria', { label: labelOf(account) })" data-testid="account-copy" @click="copy(account)"><span role="status">{{ copied === account.id ? t('settings.agentRuntimes.accounts.copied') : t('settings.agentRuntimes.accounts.copy') }}</span></button>
                  <button type="button" :class="[secondaryButton, checking === account.id ? 'cursor-wait' : '']" :disabled="checking === account.id" :aria-label="`${t('settings.agentRuntimes.checkAgain')}: ${labelOf(account)}`" data-testid="account-check" @click="check(account)">
                    <span v-if="checking === account.id" class="mr-2 h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-hidden="true"></span>{{ checking === account.id ? t('settings.agentRuntimes.checking') : t('settings.agentRuntimes.checkAgain') }}
                  </button>
                </div>
              </div>
              <p v-if="stillOut === account.id" class="mt-1.5 text-gray-600" role="status" data-testid="account-still-out">{{ t('settings.agentRuntimes.accounts.stillNotSignedIn') }}</p>
            </template>
            <div v-else class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <p v-if="step(account).signingIn" class="text-gray-600" role="status" data-testid="account-waiting">{{ ownNode ? t('settings.agentRuntimes.accounts.waiting', { label: labelOf(account) }) : t('settings.agentRuntimes.accounts.waitingOnNode', { label: labelOf(account) }) }}</p>
              <p v-else-if="step(account).didNotFinish" class="text-red-700" role="alert" data-testid="account-sign-in-failed">{{ t('settings.agentRuntimes.signIn.failed') }}</p>
              <p v-else class="text-gray-600">{{ ownNode ? t('settings.agentRuntimes.accounts.signInBrowser', { label: labelOf(account) }) : t('settings.agentRuntimes.accounts.signInBrowserOnNode', { label: labelOf(account) }) }}</p>
              <button v-if="step(account).signingIn" type="button" class="rounded-md px-2 py-1 font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="account-sign-in-cancel" @click="cancelSignIn(account)">{{ t('settings.agentRuntimes.signIn.cancel') }}</button>
              <button v-else type="button" :disabled="busy" :class="secondaryButton" :aria-label="`${t('settings.agentRuntimes.signIn.action')}: ${labelOf(account)}`" data-testid="account-sign-in" @click="signIn(account)">{{ t('settings.agentRuntimes.signIn.action') }}</button>
            </div>
          </div>

          <p v-if="refusalFor === account.id && refusal" class="ra-step text-sm text-red-700" role="alert" data-testid="account-refusal">{{ refusal }}</p>
        </template>
      </li>

      <!-- A new account: its label, Add -->
      <li v-if="adding" class="ra-row" data-testid="account-new">
        <div class="ra-full">
          <form class="flex flex-wrap items-start gap-2" @submit.prevent="add">
            <div class="w-60 max-sm:min-w-0 max-sm:flex-1"><input
              ref="labelInput" v-model="newLabel" type="text" maxlength="60" :aria-label="t('settings.agentRuntimes.accounts.labelAria', { name })" :aria-invalid="Boolean(addError)"
              :placeholder="t('settings.agentRuntimes.accounts.labelPlaceholder')" :class="field" data-testid="account-label-input"
              @input="addError = ''" @keydown.esc.prevent="closeAdding"
            ></div>
            <button type="submit" :class="secondaryButton" :disabled="busy" data-testid="account-add-confirm">{{ t('settings.agentRuntimes.accounts.add') }}</button>
            <button type="button" :class="[linkButton, 'self-center text-gray-700 hover:text-gray-900']" data-testid="account-add-cancel" @click="closeAdding">{{ t('settings.agentRuntimes.signIn.cancel') }}</button>
          </form>
          <p v-if="addError" class="mt-1 text-sm text-red-600" role="alert" data-testid="account-add-error">{{ addError }}</p>
        </div>
      </li>
    </ul>

    <!-- When the switch takes effect: said once, right after the user's own Use -->
    <p v-if="switchNote" class="mb-1 mt-1 flex items-start gap-1.5 text-sm text-gray-700" role="status" data-testid="account-switch-note">
      <Icon icon="heroicons:information-circle-20-solid" class="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" aria-hidden="true" /><span>{{ switchNote }}</span>
    </p>
    <div class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 pb-1">
      <button v-if="!adding && addHere" :disabled="busy" type="button" :class="addButton" data-testid="account-add" @click="emit('update:adding', true)"><Icon icon="heroicons:plus-20-solid" class="h-4 w-4" aria-hidden="true" />{{ t('settings.agentRuntimes.accounts.addAccount') }}</button>
      <p v-if="kind === 'claude_agent_sdk' && accounts.length > 1" class="text-xs text-gray-500" data-testid="account-mcp-note">{{ t('settings.agentRuntimes.accounts.mcpNote') }}</p>
    </div>

  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import VaultName from '~/components/settings/vault/VaultName.vue'
import { dangerButton, linkButton, secondaryButton } from '~/components/settings/styles/settingsStyles'
import { field } from '~/components/settings/vault/vaultStyles'
import { localTime } from '~/components/settings/model-routing/availableAgentRuntimesPresentation'
import type { AgentRuntimeOperation, RuntimeAccount } from '~/types/agentRuntimes'
import type { RuntimeAccountActions } from '~/composables/settings/useAgentRuntimes'
import type { AgentRuntimeNodeAccess } from './agentRuntimesPresentation'

const props = defineProps<{ kind: string; accounts: RuntimeAccount[]; adding: boolean; nodeAccess: AgentRuntimeNodeAccess; actions: RuntimeAccountActions; operation: AgentRuntimeOperation | null; refreshing: boolean }>()
const emit = defineEmits<{ (event: 'update:adding', value: boolean): void; (event: 'announce', text: string): void }>()
const { t, resolvedLocale } = useLocalization()
const locale = computed(() => String(resolvedLocale.value || 'en'))
const name = computed(() => agentRuntimeName(props.kind))
const ownNode = computed(() => props.nodeAccess === 'own')
/** Sign-in runs where its browser can open, or its command can be run: not from a status-only window (as today). */
const signInHere = computed(() => props.nodeAccess !== 'remoteStatusOnly')
const addHere = signInHere
const addButton = `inline-flex items-center gap-1 rounded-md -ml-1.5 px-1.5 py-1 max-lg:min-h-11 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`

const labelOf = (account: RuntimeAccount) => account.label ?? t('settings.agentRuntimes.accounts.defaultLabel')
const step = (account: RuntimeAccount) => {
  const op = props.operation?.kind === 'SIGN_IN' && props.operation.accountId === account.id ? props.operation : null
  return { signingIn: op?.state === 'RUNNING', didNotFinish: op?.state === 'DID_NOT_FINISH' }
}
const remainingClass = (percent: number | null) =>
  percent === null ? 'text-gray-500' : percent <= 0 ? 'font-medium text-red-700' : percent < 20 ? 'text-amber-700' : 'text-gray-700'

const submitting = ref(false)
const busy = computed(() => submitting.value || props.operation?.state === 'RUNNING')
const removing = ref<string | null>(null)
const refusal = ref('')
const refusalFor = ref<string | null>(null)
const switchNote = ref('')
const checking = ref<string | null>(null)
const stillOut = ref<string | null>(null)
const copied = ref<string | null>(null)
const clear = () => { switchNote.value = ''; refusal.value = ''; refusalFor.value = null; stillOut.value = null }

const labelProblem = (label: string, exceptId?: string) => {
  const clean = label.trim().toLowerCase()
  if (!clean) return t('settings.agentRuntimes.accounts.labelEmpty')
  return clean === 'default' || props.accounts.some(a => a.id !== exceptId && a.label?.toLowerCase() === clean)
    ? t('settings.agentRuntimes.accounts.labelTaken') : ''
}
const problem = (code: string, label: string) => {
  switch (code) {
    case 'ACCOUNT_NOT_SIGNED_IN': return t('settings.agentRuntimes.accounts.signInFirst')
    case 'ACCOUNT_HAS_WORKING_AGENTS': return t('settings.agentRuntimes.accounts.removeWorking', { label })
    case 'ACCOUNT_IS_ACTIVE': return t('settings.agentRuntimes.accounts.removeActive')
    case 'ACCOUNT_IS_DEFAULT': return t('settings.agentRuntimes.accounts.removeDefault')
    case 'ACCOUNT_HISTORY_NOT_SHARED': return t('settings.agentRuntimes.accounts.history', { label })
    case 'ACCOUNT_LABEL_REFUSED': return t('settings.agentRuntimes.accounts.labelTaken')
    default: return t('settings.agentRuntimes.accounts.failed')
  }
}
const perform = async (account: RuntimeAccount, change: () => Promise<string | null>) => {
  clear()
  submitting.value = true
  const code = await change()
  submitting.value = false
  if (code) { refusalFor.value = account.id; refusal.value = problem(code, labelOf(account)) }
  return !code
}
const rename = async (account: RuntimeAccount, label: string) =>
  perform(account, () => props.actions.rename(props.kind, account.id, label))

const use = async (account: RuntimeAccount) => {
  const previous = props.accounts.find(a => a.active)
  const to = labelOf(account)
  if (!await perform(account, async () => {
    const { code, workingOnPreviousAccount } = await props.actions.use(props.kind, account.id)
    if (!code) {
      switchNote.value = t('settings.agentRuntimes.accounts.switched', { label: to })
      if (previous && workingOnPreviousAccount && workingOnPreviousAccount > 0) {
        switchNote.value += (locale.value.startsWith('zh') ? '' : ' ') + t('settings.agentRuntimes.accounts.switchedWorking', { label: labelOf(previous) })
      }
    }
    return code
  })) return
  emit('announce', t('settings.agentRuntimes.accounts.announceUse', { name: name.value, label: to }))
}

const root = ref<HTMLElement | null>(null)
/** Focus moves into the confirmation, and back to the account's Remove when it is cancelled. */
const focusIn = async (selector: string) => { await nextTick(); root.value?.querySelector<HTMLElement>(selector)?.focus() }
const startRemoving = (account: RuntimeAccount) => { clear(); removing.value = account.id; void focusIn(`[data-testid="account-remove-yes"][data-account="${account.id}"]`) }
const cancelRemoving = (account: RuntimeAccount) => { clear(); removing.value = null; void focusIn(`[data-testid="account-remove"][data-account="${account.id}"]`) }
const remove = async (account: RuntimeAccount) => {
  if (!await perform(account, () => props.actions.remove(props.kind, account.id))) return
  removing.value = null
  emit('announce', t('settings.agentRuntimes.accounts.removed', { label: labelOf(account) }))
}

const signIn = (account: RuntimeAccount) => perform(account, () => props.actions.signIn(props.kind, account.id))
const cancelSignIn = (account: RuntimeAccount) => perform(account, () => props.actions.cancel(props.kind, account.id))
const copy = async (account: RuntimeAccount) => {
  const value = account.signInCommand ?? ''
  try { await navigator.clipboard.writeText(value) } catch { const area = Object.assign(document.createElement('textarea'), { value }); document.body.append(area); area.select(); document.execCommand('copy'); area.remove() }
  copied.value = account.id; setTimeout(() => { if (copied.value === account.id) copied.value = null }, 2000)
}
const check = async (account: RuntimeAccount) => {
  clear(); checking.value = account.id
  await props.actions.check()
  await nextTick()
  finishCheck()
}
const finishCheck = () => {
  const account = props.accounts.find(a => a.id === checking.value)
  if (!account || props.refreshing || account.state === 'CHECKING') return
  checking.value = null
  if (account.state === 'SIGNED_IN') emit('announce', t('settings.agentRuntimes.accounts.announceSignedIn', { label: labelOf(account) }))
  else stillOut.value = account.id
}
watch(() => props.accounts, (next, previous) => {
  if (checking.value) finishCheck()
  else for (const account of next) {
    const old = previous.find(a => a.id === account.id)
    if (account.state === 'SIGNED_IN' && old && old.state !== 'SIGNED_IN')
      emit('announce', t('settings.agentRuntimes.accounts.announceSignedIn', { label: labelOf(account) }))
  }
})

// Adding
const newLabel = ref('')
const addError = ref('')
const labelInput = ref<HTMLInputElement | null>(null)
watch(() => props.adding, async (adding) => { if (adding) { clear(); newLabel.value = ''; addError.value = ''; await nextTick(); labelInput.value?.focus() } }, { immediate: true })
const closeAdding = () => emit('update:adding', false)
const add = async () => {
  addError.value = labelProblem(newLabel.value)
  if (addError.value) return
  submitting.value = true
  const code = await props.actions.add(props.kind, newLabel.value.trim())
  submitting.value = false
  if (code) { addError.value = problem(code, newLabel.value.trim()); return }
  emit('update:adding', false)
  emit('announce', t('settings.agentRuntimes.accounts.announceAdded', { label: newLabel.value.trim() }))
}
</script>

<style scoped>
/* The accounts share their columns: label, sign-in, usage, In use / Use / Sign in / Check again, Remove. By the list's own width. */
.runtime-accounts { container: runtime-accounts / inline-size; border-radius: 0.5rem; background: rgb(249 250 251); padding: 0.25rem 0.75rem 0.5rem; }
.ra-rows > .ra-row + .ra-row { border-top: 1px solid rgb(243 244 246); }
.ra-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 0.75rem; row-gap: 0.125rem; padding: 0.5rem 0; align-items: start; }
.ra-name { grid-column: 1; }
.ra-facts { grid-column: 1; }
.ra-usage { grid-column: 1; }
.ra-action { grid-column: 2; grid-row: 1; min-width: 7rem; display: flex; align-items: flex-start; justify-content: center; min-height: 2.25rem; }
.ra-remove { grid-column: 2; grid-row: 2; display: flex; justify-content: center; align-items: center; }
/* Narrow: with nothing in the action slot, Remove takes its place beside the label. */
.ra-action:empty { display: none; }
.ra-action:empty + .ra-remove { grid-row: 1; align-items: flex-start; }
.ra-step, .ra-full { grid-column: 1 / -1; }
.ra-step { margin-top: 0.375rem; }
@media (max-width: 1023.98px) { .ra-action { min-height: 2.75rem; } }

@container runtime-accounts (min-width: 40rem) {
  .ra-row { grid-template-columns: minmax(0, 9rem) 8rem minmax(0, 1fr) 7rem 4.5rem; align-items: start; }
  .ra-name, .ra-facts, .ra-usage { grid-column: auto; grid-row: 1; }
  .ra-name, .ra-facts, .ra-usage { padding-top: 0.375rem; }
  .ra-action { grid-column: 4; grid-row: 1; align-items: center; }
  .ra-remove { grid-column: 5; grid-row: 1; justify-content: flex-end; min-height: 2.25rem; align-items: center; }
  .ra-action:empty + .ra-remove { align-items: center; }
  .ra-step { grid-column: 2 / -1; }
}
</style>
