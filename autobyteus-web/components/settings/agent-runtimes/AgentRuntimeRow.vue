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
            <span class="h-1.5 w-1.5 rounded-full bg-gray-400" aria-hidden="true"></span>{{ t(runtime.skippedVersion?.reason === 'WENT_BACK' ? 'settings.agentRuntimes.status.skippedWentBack' : 'settings.agentRuntimes.status.skippedFailedCheck', { version: runtime.skippedVersion?.version ?? '' }) }}
          </p>
          <p v-else-if="runtime.updates.state === 'UPDATE_AVAILABLE'" class="agent-runtime-line gap-1.5 text-amber-700" :data-testid="`runtime-${id}-status`">
            <span class="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true"></span>{{ t('settings.agentRuntimes.status.updateAvailable', { version: runtime.updates.latestVersion ?? '' }) }}
          </p>
          <template v-else-if="runtime.updates.state === 'CHECK_FAILED'">
            <p class="agent-runtime-line gap-1.5 text-red-700" :data-testid="`runtime-${id}-status`">
              <span class="h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.status.checkFailed') }}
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
          <p v-if="updatesHere && blocked && (offersUpdate(runtime) || offersUsePrevious(runtime))" :id="`runtime-${id}-blocked`" :class="[newerChannel ? 'mt-1' : '-mt-1', 'text-gray-500']" :data-testid="`runtime-${id}-blocked`">
            {{ runtime.runningAgentCount === 1
              ? t(offersUpdate(runtime) ? 'settings.agentRuntimes.update.blocked.one' : 'settings.agentRuntimes.usePrevious.blocked.one')
              : t(offersUpdate(runtime) ? 'settings.agentRuntimes.update.blocked.other' : 'settings.agentRuntimes.usePrevious.blocked.other', { count: runtime.runningAgentCount }) }}
          </p>
        </div>
      </div>

      <!-- account -->
      <div class="agent-runtime-cell text-sm" :data-testid="`runtime-${id}-account`">
        <span class="agent-runtime-label text-xs text-gray-400">{{ t('settings.agentRuntimes.columns.account') }}</span>
        <div class="min-w-0" :class="keyUse?.choice && runtime.installed ? 'account-choice' : ''">
          <span v-if="!runtime.installed || (!keyUse && activeAccount?.state === 'NOT_APPLICABLE')" class="agent-runtime-line text-gray-400" :data-testid="`runtime-${id}-signin`"><span aria-hidden="true">–</span><span class="sr-only">{{ t('settings.agentRuntimes.signIn.notApplicable') }}</span></span>
          <template v-else>
            <div v-if="keyUse?.choice" class="mb-1 inline-flex gap-0.5 rounded-lg border border-gray-200 bg-gray-100 p-0.5" role="group" :aria-label="t('settings.agentRuntimes.account.choice', { name })">
              <button
                v-for="option in (['sign-in', 'api-key'] as const)" :key="option" type="button" :aria-pressed="keyUse.auth === option" :disabled="signingIn || savingAuth"
                class="min-h-7 whitespace-nowrap rounded-md px-2.5 py-0.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed"
                :class="keyUse.auth === option ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'" :data-testid="`runtime-${id}-auth-${option}`" @click="chooseAuth(option)"
              >{{ t(`settings.agentRuntimes.account.${option}`) }}</button>
            </div>
            <p v-if="authFailed" role="alert" class="text-red-700">{{ t('settings.vault.saveFailed') }}</p>
            <div v-if="keyUse?.auth === 'api-key'" :data-testid="`runtime-${id}-signin`">
              <template v-if="keyUse.label">
                <p class="agent-runtime-line gap-1.5 text-gray-700"><span class="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-green-600" aria-hidden="true"></span><span class="min-w-0 break-words">{{ t('settings.agentRuntimes.account.keyInUse', { provider: keyUse.provider, label: keyUse.label }) }}</span></p>
                <p v-if="keyUse.choice" class="text-gray-500" :data-testid="`runtime-${id}-billed`">{{ t('settings.agentRuntimes.account.billed') }}</p>
              </template>
              <template v-else>
                <p class="flex items-start gap-1.5 account-problem text-amber-700"><span class="mt-[7px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" aria-hidden="true"></span><span class="min-w-0 break-words">{{ keyUse.reason }}</span></p>
                <NuxtLink :to="`/settings?section=vault&provider=${keyUse.keyring}`" :class="[secondaryButton, 'mt-2']" :data-testid="`runtime-${id}-open-vault`">{{ t('settings.agentRuntimes.account.openVault') }}</NuxtLink>
              </template>
              <!-- runtime-accounts-498: added accounts wait while the API key is chosen (UC-010) -->
              <p v-if="several" class="mt-0.5 text-gray-500" :data-testid="`runtime-${id}-accounts-unused`">{{ t('settings.agentRuntimes.accounts.notUsedWithKey') }}</p>
            </div>
            <!-- runtime-accounts-498: with several accounts the cell names the one in use; the list under the row has the rest -->
            <p v-else-if="listShown && activeAccount" class="agent-runtime-line gap-1.5" :class="activeAccount.state === 'SIGNED_IN' ? 'text-gray-900' : activeAccount.state === 'SIGNED_OUT' ? 'text-amber-700' : 'text-gray-600'" :data-testid="`runtime-${id}-signin`">
              <span class="h-1.5 w-1.5 flex-shrink-0 rounded-full" :class="activeAccount.state === 'SIGNED_IN' ? 'bg-green-600' : activeAccount.state === 'SIGNED_OUT' ? 'bg-amber-500' : 'bg-gray-400'" aria-hidden="true"></span>
              <span class="sr-only">{{ t('settings.agentRuntimes.accounts.inUse') }}: </span><span class="min-w-0 truncate font-medium">{{ activeAccount.label ?? t('settings.agentRuntimes.accounts.defaultLabel') }}</span>
              <span v-if="activeAccount.state === 'SIGNED_OUT'" class="whitespace-nowrap">· {{ t('settings.agentRuntimes.signIn.notSignedIn') }}</span>
            </p>
            <span v-else-if="activeAccount?.state === 'CHECKING'" class="agent-runtime-line gap-2 text-gray-500" :data-testid="`runtime-${id}-signin`">
              <span class="h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.checking') }}
            </span>
            <span v-else-if="activeAccount?.state === 'SIGNED_IN'" class="agent-runtime-line gap-1.5 text-gray-700" :data-testid="`runtime-${id}-signin`"><span class="h-1.5 w-1.5 rounded-full bg-green-600" aria-hidden="true"></span>{{ t('settings.agentRuntimes.signIn.signedIn') }}<button v-if="offersAdd && !listShown" type="button" :class="addButton" :data-testid="`runtime-${id}-add-account`" @click="adding = true"><Icon icon="heroicons:plus-20-solid" class="h-4 w-4" aria-hidden="true" />{{ t('settings.agentRuntimes.accounts.addAccount') }}</button></span>
            <template v-else-if="activeAccount?.state === 'SIGNED_OUT'">
              <span class="agent-runtime-line gap-1.5 text-amber-700" :data-testid="`runtime-${id}-signin`"><span class="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true"></span>{{ t('settings.agentRuntimes.signIn.notSignedIn') }}<button v-if="offersAdd && !listShown" type="button" :class="addButton" :data-testid="`runtime-${id}-add-account`" @click="adding = true"><Icon icon="heroicons:plus-20-solid" class="h-4 w-4" aria-hidden="true" />{{ t('settings.agentRuntimes.accounts.addAccount') }}</button></span>
              <p v-if="canSignInHere(nodeAccess) && runtime.signInRoute === 'COMMAND_LINE'" class="text-gray-500" :data-testid="`runtime-${id}-signin-hint`">{{ ownNode ? t('settings.agentRuntimes.signIn.hint') : t('settings.agentRuntimes.signIn.hintOnNode') }}</p>
            </template>
            <span v-else class="agent-runtime-line text-gray-500" :data-testid="`runtime-${id}-signin`">{{ t('settings.agentRuntimes.signIn.unknown') }}<button v-if="offersAdd && !listShown" type="button" :class="addButton" :data-testid="`runtime-${id}-add-account`" @click="adding = true"><Icon icon="heroicons:plus-20-solid" class="h-4 w-4" aria-hidden="true" />{{ t('settings.agentRuntimes.accounts.addAccount') }}</button></span>
          </template>
        </div>
      </div>

      <!-- actions: Sign in where its browser can open; Update and Use previous version where this window may change versions -->
      <div class="agent-runtime-actions" :data-testid="`runtime-${id}-actions`">
        <button
          v-if="!listShown && keyUse?.auth !== 'api-key' && canSignInHere(nodeAccess) && (signingIn || offersSignIn(runtime))"
          type="button"
          :class="[secondaryButton, signingIn ? 'cursor-wait' : '']"
          :disabled="signingIn || changing"
          :aria-label="`${signInLabel} ${name}`"
          :data-testid="`runtime-${id}-signin-button`"
          @click="emit('sign-in')"
        >
          <span v-if="signingIn" class="mr-2 h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-hidden="true"></span>{{ signInLabel }}
        </button>
        <template v-if="updatesHere">
          <button
            v-if="updating || goingBack"
            type="button"
            :class="[primaryButton, 'cursor-wait opacity-70']"
            disabled
            :data-testid="`runtime-${id}-updating`"
          >
            <span class="mr-2 h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true"></span>{{ goingBack ? t('settings.agentRuntimes.usePrevious.going') : t('settings.agentRuntimes.update.updating') }}
          </button>
          <button
            v-else-if="offersUpdate(runtime)"
            type="button"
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
            :disabled="signingIn || savingAuth"
            :aria-disabled="blocked || signingIn ? 'true' : undefined"
            :aria-describedby="blocked ? `runtime-${id}-switch-blocked` : undefined"
            :aria-label="`${switchLabel} ${name}`"
            :data-testid="`runtime-${id}-switch`"
            @click="onSwitch"
          >{{ switchLabel }}</button>
          <button
            v-if="offersUsePrevious(runtime)"
            type="button"
            :class="[secondaryButton, blocked ? 'cursor-not-allowed opacity-50 hover:bg-white' : '']"
            :aria-disabled="blocked ? 'true' : undefined"
            :aria-describedby="blocked ? `runtime-${id}-blocked` : undefined"
            :aria-label="`${t('settings.agentRuntimes.usePrevious.action', { version: runtime.previousVersion ?? '' })} ${name}`"
            :data-testid="`runtime-${id}-use-previous`"
            @click="onUsePrevious"
          >{{ t('settings.agentRuntimes.usePrevious.action', { version: runtime.previousVersion ?? '' }) }}</button>
        </template>
      </div>

      <!-- the runtime's own sign-in, finished in the browser -->
      <div v-if="!listShown && keyUse?.auth !== 'api-key' && canSignInHere(nodeAccess) && (signingIn || signInDidNotFinish)" class="agent-runtime-outcome" :data-testid="`runtime-${id}-signin-outcome`">
        <div v-if="signingIn" class="flex flex-wrap items-center gap-x-3 text-sm text-gray-600" role="status">
          <span :data-testid="`runtime-${id}-signin-waiting`">{{ openScreen ? t('settings.agentRuntimes.signIn.waitingYourAutoByteus', { name }) : ownNode ? t('settings.agentRuntimes.signIn.waiting', { name }) : t('settings.agentRuntimes.signIn.waitingOnNode', { name }) }}</span>
          <button v-if="openScreen" type="button" class="rounded-md px-2 py-1 font-medium text-blue-700 hover:bg-blue-50" @click="openScreen">{{ t('settings.agentRuntimes.signIn.openScreen') }}</button>
          <button type="button" class="rounded-md px-2 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :data-testid="`runtime-${id}-signin-cancel`" @click="emit('cancel-sign-in')">{{ t('settings.agentRuntimes.signIn.cancel') }}</button>
        </div>
        <p v-else class="text-sm text-red-700" role="alert" :data-testid="`runtime-${id}-signin-failed`">{{ t('settings.agentRuntimes.signIn.failed') }}</p>
      </div>

      <!-- runtime-accounts-498: the runtime's accounts, once it has a second one or one is being added -->
      <div v-if="listShown" class="agent-runtime-accounts">
        <AgentRuntimeAccounts v-model:adding="adding" :kind="id" :accounts="accounts" :node-access="nodeAccess" :actions="accountActions" :operation="runtime.operation" :refreshing="runtime.updates.state === 'CHECKING'" @announce="(text) => emit('announce', text)" />
      </div>

      <!-- progress and outcome of an update, switch, install or return to the previous version -->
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
import { computed, ref } from 'vue'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useOpenNodeDesktop } from '~/composables/useOpenNodeDesktop'
import { useServerSettingsStore } from '~/stores/serverSettings'
import { Icon } from '@iconify/vue'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import type { AgentRuntime, AgentRuntimeInstallMode, AgentRuntimeOperation } from '~/types/agentRuntimes'
import {
  canSignInHere, canUpdateHere, isBlockedByAgents, isChangingVersion, isGoingBack, isInstalling, isSigningIn, isSwitching, isUpdating,
  newerChannelOf, newestIsSkipped, offersSignIn, offersSwitch, offersUpdate, offersUsePrevious, updateFailed, type AgentRuntimeNodeAccess,
} from './agentRuntimesPresentation'
import { primaryButton, secondaryButton } from '~/components/settings/styles/settingsStyles'
import AgentRuntimeAccounts from './AgentRuntimeAccounts.vue'
import type { RuntimeAccountActions } from '~/composables/settings/useAgentRuntimes'

const props = defineProps<{ accountActions: RuntimeAccountActions; runtime: AgentRuntime; deepSeekKey?: string | null; nodeAccess: AgentRuntimeNodeAccess; installMode: AgentRuntimeInstallMode | null }>()
const emit = defineEmits<{
  (event: 'auth-changed'): void
  (event: 'announce', text: string): void
  (event: 'update'): void; (event: 'switch-channel'): void; (event: 'use-previous'): void; (event: 'sign-in'): void; (event: 'cancel-sign-in'): void
}>()

/** The texts of a finished operation that changed the installed version. */
const OUTCOME_TEXTS = {
  UPDATE: { running: 'settings.agentRuntimes.update.updating', succeeded: 'settings.agentRuntimes.update.succeeded', failed: 'settings.agentRuntimes.update.failed' },
  SWITCH_CHANNEL: { running: 'settings.agentRuntimes.switch.running', succeeded: 'settings.agentRuntimes.switch.succeeded', failed: 'settings.agentRuntimes.switch.failed' },
  USE_PREVIOUS: { running: 'settings.agentRuntimes.usePrevious.going', succeeded: 'settings.agentRuntimes.usePrevious.succeeded', failed: 'settings.agentRuntimes.usePrevious.failed' },
  INSTALL: { running: 'settings.agentRuntimes.install.installing', succeeded: 'settings.agentRuntimes.install.succeeded', failed: 'settings.agentRuntimes.install.failed' },
} as const
const { t } = useLocalization()


const id = computed(() => props.runtime.runtimeKind)
const name = computed(() => agentRuntimeName(props.runtime.runtimeKind))
const newerChannel = computed(() => newerChannelOf(props.runtime))
const switchLabel = computed(() => t('settings.agentRuntimes.switch.action', { version: newerChannel.value?.version ?? '' }))
const switching = computed(() => isSwitching(props.runtime))
/** On a remote node the copy says where sign-in happens: on that node. */
const openScreen = useWindowNodeContextStore().isWindowsOwnWindow ? useOpenNodeDesktop() : null
const ownNode = computed(() => props.nodeAccess === 'own')
/**
 * Claude, Codex, Grok and Antigravity use their own sign-in or the key in use of their provider;
 * DeepSeek Harness always uses a key. With a key, the row says which one, or why there is none.
 */
const KEYRING: Record<string, string> = { claude_agent_sdk: 'ANTHROPIC', codex_app_server: 'OPENAI', grok_build: 'GROK', antigravity_cli: 'GEMINI_AI_STUDIO', deepseek_harness: 'DEEPSEEK' }
const keyUse = computed(() => {
  const keyring = KEYRING[id.value]
  const { auth } = props.runtime
  // The node returns no auth on a relay. DeepSeek uses a key but has no choice of sign-in.
  if (!keyring || (!auth && (keyring !== 'DEEPSEEK' || props.deepSeekKey === undefined))) return null
  const provider = auth?.providerName ?? t('settings.vault.keyring.DEEPSEEK')
  const problem = auth?.keyProblem
  const status = problem?.problem === 'VAULT_NOT_REACHABLE' ? 'UNREACHABLE'
    : problem?.problem === 'ACCESS_KEY_REFUSED' ? 'REFUSED' : problem?.problem === 'SHARING_OFF' ? 'SHARING_OFF' : null
  const reason = status ? t('settings.vault.state.' + status, { node: problem?.vaultName ?? '' })
    : t('settings.agentRuntimes.account.noKey', { provider })
  return { choice: Boolean(auth), keyring, provider, reason, auth: auth?.choice ?? 'api-key', label: auth ? auth.keyLabel : props.deepSeekKey }
})
/**
 * The runtime's accounts (Claude, Codex, Grok, Antigravity with Sign-in). With one, the row is as
 * before plus "Add account"; with several, the cell names the one in use and the list under the row has them all. Not on a
 * relayed node (the relay decides) and not while the API key is chosen.
 */
const accounts = computed(() => props.runtime.accounts)
const several = computed(() => accounts.value.length > 1)
const adding = ref(false)
const usesSignIn = computed(() => props.runtime.installed && props.runtime.supportsAccounts && keyUse.value?.choice && keyUse.value.auth === 'sign-in')
const listShown = computed(() => Boolean(usesSignIn.value) && (several.value || adding.value))
const activeAccount = computed(() => accounts.value.find((account) => account.active) ?? null)
/** Add account where this window can sign the new account in (not a status-only remote window). */
const offersAdd = computed(() => Boolean(usesSignIn.value) && canSignInHere(props.nodeAccess) && accounts.value.length > 0)
const addButton = 'ml-auto inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 max-lg:min-h-11 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
const savingAuth = ref(false)
const authFailed = ref(false)
const chooseAuth = async (choice: 'sign-in' | 'api-key') => {
  const { auth } = props.runtime
  if (!auth || savingAuth.value || auth.choice === choice) return
  savingAuth.value = true
  authFailed.value = false
  try {
    await useServerSettingsStore().updateServerSetting(auth.setting, choice)
    emit('auth-changed')
  } catch {
    authFailed.value = true
  } finally { savingAuth.value = false }
}
const updating = computed(() => isUpdating(props.runtime))
const goingBack = computed(() => isGoingBack(props.runtime))
const installing = computed(() => isInstalling(props.runtime))
const changing = computed(() => isChangingVersion(props.runtime))
const updatesHere = computed(() => canUpdateHere(props.nodeAccess, props.installMode))
/** The row's update, switch, install or return, running or finished; a sign-in has its own block. */
const versionOperation = computed(() => {
  const operation = props.runtime.operation
  return operation && operation.kind !== 'SIGN_IN'
    ? operation as AgentRuntimeOperation & { kind: Exclude<AgentRuntimeOperation['kind'], 'SIGN_IN'> }
    : null
})
const runningText = computed(() => versionOperation.value ? t(OUTCOME_TEXTS[versionOperation.value.kind].running) : '')
const signingIn = computed(() => isSigningIn(props.runtime))
const blocked = computed(() => isBlockedByAgents(props.runtime))
const signInDidNotFinish = computed(() =>
  props.runtime.operation?.kind === 'SIGN_IN' && props.runtime.operation.state === 'DID_NOT_FINISH')
const updateLabel = computed(() =>
  updateFailed(props.runtime) ? t('settings.agentRuntimes.update.retry') : t('settings.agentRuntimes.update.action'))
const signInLabel = computed(() => {
  if (signingIn.value) return t('settings.agentRuntimes.signIn.signingIn')
  return signInDidNotFinish.value ? t('settings.agentRuntimes.update.retry') : t('settings.agentRuntimes.signIn.action')
})
const rowState = computed(() => {
  if (!props.runtime.installed) return 'not_installed'
  const operation = props.runtime.operation
  if (operation) return `${operation.kind.toLowerCase()}_${operation.state.toLowerCase()}`
  return props.runtime.updates.state.toLowerCase()
})

// A blocked version action stays focusable and announces its reason, but does nothing.
const onUpdate = () => { if (!blocked.value) emit('update') }
const onSwitch = () => { if (!blocked.value && !signingIn.value) emit('switch-channel') }
const onUsePrevious = () => { if (!blocked.value) emit('use-previous') }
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
.agent-runtime-actions { display: flex; flex-direction: column; gap: 0.5rem; }

@container agent-runtimes (min-width: 58rem) {
  .agent-runtime-grid {
    display: grid;
    grid-template-columns: 8rem 9rem minmax(0, 1fr) 15rem 8rem;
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
  .account-choice .agent-runtime-line { min-height: 1.75rem; }
  .account-problem { padding-top: 0.5rem; }
  .account-choice .account-problem { padding-top: 0.25rem; }
  .agent-runtime-actions { align-items: flex-end; justify-self: end; }
  .agent-runtime-outcome { grid-column: 3 / span 3; }
  .agent-runtime-accounts { grid-column: 2 / -1; }
}
</style>
