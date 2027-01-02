<template>
  <li class="py-3" :data-testid="`runtime-${id}`" :data-state="rowState">
    <div class="agent-runtime-grid">
      <h4 class="agent-runtime-line text-base font-semibold text-gray-900" :data-testid="`runtime-${id}-name`">{{ name }}</h4>

      <!-- installed -->
      <p class="agent-runtime-cell text-sm" :data-testid="`runtime-${id}-installed`">
        <span class="agent-runtime-label text-xs text-gray-400">{{ t('settings.agentRuntimes.columns.installed') }}</span>
        <span v-if="runtime.installed" class="agent-runtime-line text-gray-900"><span class="sr-only">{{ `${t('settings.agentRuntimes.version')} ` }}</span>{{ runtime.installedVersion }}</span>
        <span v-else class="agent-runtime-line text-gray-500" :data-testid="`runtime-${id}-not-installed`">{{ t('settings.agentRuntimes.notInstalled') }}</span>
      </p>

      <!-- updates -->
      <div class="agent-runtime-cell text-sm" :data-testid="`runtime-${id}-updates`">
        <span class="agent-runtime-label text-xs text-gray-400">{{ t('settings.agentRuntimes.columns.updates') }}</span>
        <div class="min-w-0">
          <p v-if="!runtime.installed && installMode === 'NODE'" class="agent-runtime-line text-gray-500" :data-testid="`runtime-${id}-install-hint`">
            {{ installing ? t('settings.agentRuntimes.install.installing') : t('settings.agentRuntimes.install.nodeHint') }}
          </p>
          <template v-else-if="!runtime.installed">
            <a
              :href="runtime.installInstructionsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="agent-runtime-line w-fit gap-1 text-blue-700 underline decoration-blue-200 underline-offset-2 hover:decoration-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
              :data-testid="`runtime-${id}-install-link`"
            >{{ t('settings.agentRuntimes.installInstructions') }}<Icon icon="heroicons:arrow-top-right-on-square-20-solid" class="h-4 w-4 flex-shrink-0" aria-hidden="true" /><span class="sr-only">{{ ` ${t('settings.agentRuntimes.opensInBrowser')}` }}</span></a>
            <p class="-mt-1 text-gray-500" :data-testid="`runtime-${id}-restart-hint`">{{ t('settings.agentRuntimes.restartHint') }}</p>
          </template>
          <p v-else-if="runtime.updates.state === 'CHECKING'" class="agent-runtime-line gap-2 text-gray-500" role="status" :data-testid="`runtime-${id}-status`">
            <span class="h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.status.checking') }}
          </p>
          <p v-else-if="runtime.updates.state === 'UP_TO_DATE'" class="agent-runtime-line gap-1.5 text-green-700" :data-testid="`runtime-${id}-status`">
            <span class="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-green-600" aria-hidden="true"></span>
            {{ runtime.updates.channel
              ? t('settings.agentRuntimes.status.upToDateOnChannel', { channel: runtime.updates.channel })
              : t('settings.agentRuntimes.status.upToDate') }}
          </p>
          <p v-else-if="newestIsSkipped(runtime)" class="agent-runtime-line gap-1.5 text-gray-600" :data-testid="`runtime-${id}-status`">
            <span class="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-gray-400" aria-hidden="true"></span>{{ t('settings.agentRuntimes.status.skippedFailedCheck', { version: runtime.skippedVersion?.version ?? '' }) }}
          </p>
          <p v-else-if="runtime.updates.state === 'UPDATE_AVAILABLE'" class="agent-runtime-line gap-1.5 text-amber-700" :data-testid="`runtime-${id}-status`">
            <span class="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" aria-hidden="true"></span>{{ t('settings.agentRuntimes.status.updateAvailable', { version: runtime.updates.latestVersion ?? '' }) }}
          </p>
          <template v-else-if="runtime.updates.state === 'CHECK_FAILED'">
            <p class="agent-runtime-line gap-1.5 text-red-700" :data-testid="`runtime-${id}-status`">
              <span class="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.status.checkFailed') }}
            </p>
            <p class="-mt-1 text-gray-500" :data-testid="`runtime-${id}-check-failed-note`">{{ t('settings.agentRuntimes.status.checkFailedNote', { name }) }}</p>
          </template>
          <div v-if="newerChannel" class="mt-1 space-y-1 break-words text-gray-500" :data-testid="`runtime-${id}-newer-channel`">
            <p>{{ t(updatesHere ? 'settings.agentRuntimes.newerChannel.hint' : 'settings.agentRuntimes.newerChannel.hintOnNode',
              { version: newerChannel.version, channel: newerChannel.channel }) }}</p>
            <code v-if="!updatesHere" class="block select-text whitespace-pre-wrap font-mono text-xs text-gray-700">{{ newerChannel.switchCommand }}</code>
          </div>
          <p v-if="updatesHere && blocked && offersSwitch(runtime)" :id="`runtime-${id}-switch-blocked`" class="mt-1 text-gray-500" :data-testid="`runtime-${id}-switch-blocked`">
            {{ runtime.runningAgentCount === 1
              ? t('settings.agentRuntimes.switch.blocked.one')
              : t('settings.agentRuntimes.switch.blocked.other', { count: runtime.runningAgentCount }) }}
          </p>
          <p v-if="updatesHere && blocked && offersUpdate(runtime)" :id="`runtime-${id}-blocked`" :class="[newerChannel ? 'mt-1' : '-mt-1', 'text-gray-500']" :data-testid="`runtime-${id}-blocked`">
            {{ runtime.runningAgentCount === 1
              ? t('settings.agentRuntimes.update.blocked.one')
              : t('settings.agentRuntimes.update.blocked.other', { count: runtime.runningAgentCount }) }}
          </p>
        </div>
      </div>

      <!-- accounts -->
      <div class="agent-runtime-cell text-sm" :data-testid="`runtime-${id}-account`">
        <span class="agent-runtime-label text-xs text-gray-400" :class="{ 'agent-runtime-label--accounts': accounts && runtime.installed }">{{ t('settings.agentRuntimes.columns.accounts') }}</span>
        <div class="min-w-0 flex-1">
          <span v-if="!runtime.installed || (!keyUse && activeState === 'NOT_APPLICABLE')" class="agent-runtime-line text-gray-400" :data-testid="`runtime-${id}-signin`"><span aria-hidden="true">–</span><span class="sr-only">{{ t('settings.agentRuntimes.signIn.notApplicable') }}</span></span>
          <template v-else>
            <div v-if="keyUse" :data-testid="`runtime-${id}-signin`">
              <template v-if="keyUse.label">
                <p class="agent-runtime-line gap-1.5 text-gray-700"><span class="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-green-600" aria-hidden="true"></span><span class="min-w-0 break-words">{{ t('settings.agentRuntimes.account.keyInUse', { provider: keyUse.provider, label: keyUse.label }) }}</span></p>
              </template>
              <template v-else>
                <p class="flex items-start gap-1.5 account-problem text-amber-700"><span class="mt-[7px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" aria-hidden="true"></span><span class="min-w-0 break-words">{{ keyUse.reason }}</span></p>
                <NuxtLink to="/settings?section=vault&provider=DEEPSEEK" :class="[secondaryButton, 'mt-2']" :data-testid="`runtime-${id}-open-vault`">{{ t('settings.agentRuntimes.account.openVault') }}</NuxtLink>
              </template>
            </div>
            <!-- all the runtime's accounts, one under the other -->
            <AgentRuntimeAccounts v-else-if="accounts" :kind="id" :accounts="accounts" :node-access="nodeAccess" :operation="runtime.operation" :mode="runtime.accountsMode" :actions="accountActions" :checking="checking" @starting="focusLogin = true" :version-running="isChangingVersion(runtime)" @announce="(text) => emit('announce', text)" />
            <!-- A relayed node: its relay signs in -->
            <span v-else-if="activeState === 'CHECKING'" class="agent-runtime-line gap-2 text-gray-500" :data-testid="`runtime-${id}-signin`">
              <span class="h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.checking') }}
            </span>
            <span v-else-if="activeState === 'SIGNED_IN'" class="agent-runtime-line gap-1.5 text-gray-700" :data-testid="`runtime-${id}-signin`"><span class="h-1.5 w-1.5 rounded-full bg-green-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.signIn.signedIn') }}</span>
            <span v-else-if="activeState === 'SIGNED_OUT'" class="agent-runtime-line gap-1.5 text-amber-700" :data-testid="`runtime-${id}-signin`"><span class="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true"></span>{{ t('settings.agentRuntimes.signIn.notSignedIn') }}</span>
            <span v-else class="agent-runtime-line text-gray-500" :data-testid="`runtime-${id}-signin`">{{ t('settings.agentRuntimes.signIn.unknown') }}</span>
          </template>
        </div>
      </div>

      <!-- signing in: the vendor's login command in a terminal, right under the row -->
      <AgentRuntimeSignIn v-if="signIn" class="agent-runtime-sign-in" :kind="id" :name="name" :sign-in="signIn" :autofocus="focusLogin" @end="accountActions.end(id)" :on-node="nodeAccess !== 'own'" />

      <!-- actions: Update and Switch where this window may change versions -->
      <div class="agent-runtime-actions" :data-testid="`runtime-${id}-actions`">
        <template v-if="updatesHere">
          <button
            v-if="updating"
            type="button"
            :class="[primaryButton, 'cursor-wait opacity-70']"
            disabled
            :data-testid="`runtime-${id}-updating`"
          >
            <span class="mr-2 h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true"></span>{{ t('settings.agentRuntimes.update.updating') }}
          </button>
          <button
            v-else-if="offersUpdate(runtime)"
            type="button"
            :disabled="signingIn"
            :class="[primaryButton, blocked ? 'cursor-not-allowed opacity-50 hover:bg-blue-600' : '']"
            :aria-disabled="blocked ? 'true' : undefined"
            :aria-describedby="blocked ? `runtime-${id}-blocked` : undefined"
            :aria-label="`${updateLabel} ${name}`"
            :data-testid="`runtime-${id}-update`"
            @click="onUpdate"
          >{{ updateLabel }}</button>
          <button
            v-if="switching"
            type="button"
            :class="[secondaryButton, 'cursor-wait']"
            disabled
            :data-testid="`runtime-${id}-switching`"
          ><span class="mr-2 h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.switch.running') }}</button>
          <button
            v-else-if="offersSwitch(runtime)"
            type="button"
            :class="[secondaryButton, blocked ? 'cursor-not-allowed opacity-50 hover:bg-white' : '']"
            :disabled="signingIn"
            :aria-disabled="blocked || signingIn ? 'true' : undefined"
            :aria-describedby="blocked ? `runtime-${id}-switch-blocked` : undefined"
            :aria-label="`${switchLabel} ${name}`"
            :data-testid="`runtime-${id}-switch`"
            @click="onSwitch"
          >{{ switchLabel }}</button>
        </template>
      </div>

      <!-- progress and outcome of an update, switch or install -->
      <div v-if="versionOperation" class="agent-runtime-outcome" :data-testid="`runtime-${id}-outcome`">
        <template v-if="versionOperation.state === 'RUNNING'">
          <div class="h-1.5 max-w-md overflow-hidden rounded-full bg-gray-100" role="progressbar" :aria-label="`${name}: ${runningText}`">
            <div class="h-full w-1/3 animate-pulse rounded-full bg-blue-500"></div>
          </div>
          <p class="mt-1.5 break-words text-xs text-gray-500" :data-testid="`runtime-${id}-progress`"><span class="font-mono text-gray-700">{{ versionOperation.command }}</span><template v-if="versionOperation.step"> · {{ versionOperation.step }}</template></p>
        </template>
        <p v-else-if="versionOperation.state === 'SUCCEEDED'" class="text-sm text-green-700" :data-testid="`runtime-${id}-updated`">
          {{ t(OUTCOME_TEXTS[versionOperation.kind].succeeded, { from: versionOperation.fromVersion ?? '', to: versionOperation.toVersion ?? '', version: versionOperation.toVersion ?? '' }) }}
        </p>
        <div v-else-if="versionOperation.state === 'FAILED'" role="alert" :data-testid="`runtime-${id}-update-failed`">
          <p class="text-sm text-red-700">{{ t(OUTCOME_TEXTS[versionOperation.kind].failed, { version: versionOperation.fromVersion ?? '' }) }}</p>
          <p class="mt-1.5 whitespace-pre-wrap break-words rounded-lg bg-gray-50 px-3 py-2 font-mono text-xs text-gray-600" :data-testid="`runtime-${id}-update-error`">{{ versionOperation.error }}</p>
        </div>
      </div>
    </div>
  </li>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import type { AgentRuntime, AgentRuntimeInstallMode, AgentRuntimeOperation } from '~/types/agentRuntimes'
import {
  canUpdateHere, isBlockedByAgents, isChangingVersion, isInstalling, isSigningIn, isSwitching, isUpdating,
  newerChannelOf, newestIsSkipped, offersSwitch, offersUpdate, updateFailed, type AgentRuntimeNodeAccess,
} from './agentRuntimesPresentation'
import { primaryButton, secondaryButton } from '~/components/settings/styles/settingsStyles'
import AgentRuntimeAccounts from './AgentRuntimeAccounts.vue'
import AgentRuntimeSignIn from './AgentRuntimeSignIn.vue'
import type { RuntimeAccountActions } from '~/composables/settings/useAgentRuntimes'

const props = defineProps<{ accountActions: RuntimeAccountActions; checking: boolean; runtime: AgentRuntime; nodeAccess: AgentRuntimeNodeAccess; installMode: AgentRuntimeInstallMode | null }>()
const emit = defineEmits<{
  (event: 'update'): void; (event: 'switch-channel'): void; (event: 'announce', text: string): void
}>()

/** The texts of a finished operation that changed the installed version. */
const OUTCOME_TEXTS = {
  UPDATE: { running: 'settings.agentRuntimes.update.updating', succeeded: 'settings.agentRuntimes.update.succeeded', failed: 'settings.agentRuntimes.update.failed' },
  SWITCH_CHANNEL: { running: 'settings.agentRuntimes.switch.running', succeeded: 'settings.agentRuntimes.switch.succeeded', failed: 'settings.agentRuntimes.switch.failed' },
  INSTALL: { running: 'settings.agentRuntimes.install.installing', succeeded: 'settings.agentRuntimes.install.succeeded', failed: 'settings.agentRuntimes.install.failed' },
} as const
const { t } = useLocalization()

const id = computed(() => props.runtime.runtimeKind)
const name = computed(() => agentRuntimeName(props.runtime.runtimeKind))
const newerChannel = computed(() => newerChannelOf(props.runtime))
const switchLabel = computed(() => t('settings.agentRuntimes.switch.action', { version: newerChannel.value?.version ?? '' }))
const switching = computed(() => isSwitching(props.runtime))
// Only DeepSeek Harness on an unrelayed node uses a key from this node.
const keyUse = computed(() => {
  const { key } = props.runtime
  if (!key) return null
  const provider = t('settings.vault.keyring.DEEPSEEK')
  const { label, problem } = key
  const status = problem?.problem === 'VAULT_NOT_REACHABLE' ? 'UNREACHABLE'
    : problem?.problem === 'ACCESS_KEY_REFUSED' ? 'REFUSED' : problem?.problem === 'SHARING_OFF' ? 'SHARING_OFF' : null
  const reason = status ? t('settings.vault.state.' + status, { node: problem?.vaultName ?? '' })
    : problem?.problem === 'KEY_REMOVED' && problem.label ? t('settings.agentRuntimes.account.keyRemoved', { provider, label: problem.label })
    : t('settings.agentRuntimes.account.noKey', { provider })
  return { provider, reason, label }
})
/** The runtime's accounts; null on a relayed node (its relay signs in) and for DeepSeek Harness (it uses a key). */
const accounts = computed(() => props.runtime.accountsMode === 'STATE_ONLY' ? null : props.runtime.accounts)
const activeState = computed(() => props.runtime.accounts.find(a => a.active)?.state)
const signIn = computed(() => {
  const operation = props.runtime.operation
  return operation?.kind === 'SIGN_IN' && operation.state !== 'FINISHED' ? operation : null
})
const focusLogin = ref(false)
watch(signIn, now => { if (!now) focusLogin.value = false })
const updating = computed(() => isUpdating(props.runtime))
const installing = computed(() => isInstalling(props.runtime))
const updatesHere = computed(() => canUpdateHere(props.nodeAccess, props.installMode))
/** The row's update, switch or install, running or finished; a sign-in has its own block. */
const versionOperation = computed(() => {
  const operation = props.runtime.operation
  return operation && operation.kind !== 'SIGN_IN'
    ? operation as AgentRuntimeOperation & { kind: Exclude<AgentRuntimeOperation['kind'], 'SIGN_IN'> }
    : null
})
const runningText = computed(() => versionOperation.value ? t(OUTCOME_TEXTS[versionOperation.value.kind].running) : '')
/** The node refuses a change of version beside a sign-in, and the other way round. */
const signingIn = computed(() => isSigningIn(props.runtime))
const blocked = computed(() => isBlockedByAgents(props.runtime))
const updateLabel = computed(() =>
  updateFailed(props.runtime) ? t('settings.agentRuntimes.update.retry') : t('settings.agentRuntimes.update.action'))
const rowState = computed(() => {
  if (!props.runtime.installed) return 'not_installed'
  const operation = props.runtime.operation
  if (operation) return `${operation.kind.toLowerCase()}_${operation.state.toLowerCase()}`
  return props.runtime.updates.state.toLowerCase()
})

// A blocked version action stays focusable and announces its reason, but does nothing.
const onUpdate = () => { if (!blocked.value && !signingIn.value) emit('update') }
const onSwitch = () => { if (!blocked.value && !signingIn.value) emit('switch-channel') }
</script>

<style scoped>
/*
 * Stacked rows with visible labels by default; the five-column table once the list (the `agent-runtimes` container in
 * AgentRuntimesManager.vue) is wide enough for it. The list's own width decides, not the viewport, because the
 * Settings menu takes part of the window.
 */
.agent-runtime-grid { display: flex; flex-direction: column; row-gap: 0.5rem; }
.agent-runtime-cell { display: flex; gap: 0.5rem; }
.agent-runtime-label { width: 5rem; flex-shrink: 0; }
.agent-runtime-line { display: flex; align-items: center; }
/* Beside the first account's line. */
.agent-runtime-label--accounts { display: flex; align-items: center; height: 2.75rem; }
.agent-runtime-actions { display: flex; flex-direction: column; gap: 0.5rem; }

@container agent-runtimes (min-width: 58rem) {
  .agent-runtime-grid {
    display: grid;
    grid-template-columns: var(--agent-runtime-columns);
    column-gap: 1.5rem;
    align-items: start;
  }
  .agent-runtime-cell { display: block; }
  /* Each value keeps its label for screen readers; the header row shows it visually. */
  .agent-runtime-label {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0;
  }
  .agent-runtime-line { min-height: 2.25rem; }
  .account-problem { padding-top: 0.5rem; }
  .agent-runtime-actions { grid-column: 5; grid-row: 1; align-items: flex-end; justify-self: end; }
  .agent-runtime-outcome { grid-column: 3 / span 3; }
  .agent-runtime-sign-in { grid-column: 2 / -1; }
}
</style>
