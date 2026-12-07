<template>
  <span data-testid="application-runtime-sign-in-fix" :data-runtime-kind="runtimeKind">
    <template v-if="mode === 'waiting'">
      <span data-testid="application-sign-in-waiting" role="status">{{ $t(`${KEY}.signInWaiting`, { runtime: runtimeName }) }}</span>
      <button
        type="button"
        data-testid="application-sign-in-cancel"
        class="ml-2 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
        @click="cancelSignIn(runtimeKind)"
      >
        {{ $t(`${KEY}.signInCancel`) }}
      </button>
    </template>
    <template v-else>
      <template v-if="mode === 'button'">
        {{ $t(`${KEY}.fixSignInBefore`, { runtime: runtimeName }) }}
        <button
          type="button"
          data-testid="application-sign-in-button"
          class="ml-1 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
          :disabled="starting"
          @click="startSignIn"
        >{{ $t(`${KEY}.signInButton`, { runtime: runtimeName }) }}</button>{{ $t(`${KEY}.fixSignInAfter`) }}
        <span v-if="problem" data-testid="application-sign-in-problem" role="alert" class="mt-1 block font-medium text-red-700">{{ problem }}</span>
      </template>
      <span v-if="commandLead" :class="{ 'mt-1 block': mode === 'button' }">
        {{ commandLead }}
        <code data-testid="application-sign-in-command" class="mx-1 whitespace-nowrap rounded bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900">{{ command }}</code>
        <button
          type="button"
          data-testid="application-sign-in-copy"
          class="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
          @click="copyCommand"
        >
          {{ copied ? $t(`${KEY}.copied`) : $t(`${KEY}.copy`) }}
        </button>
      </span>
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useAgentRuntimes } from '~/composables/settings/useAgentRuntimes'
import { useLocalization } from '~/composables/useLocalization'

const KEY = 'applications.components.applications.ApplicationSetup'

/**
 * The notice's sign-in fix for one runtime, reusing Studio's own sign-in (`useAgentRuntimes`, autobyteus-55 DS-005): a
 * button when this window can sign the runtime in (the node's browser route), else the exact command with Copy. It takes a
 * first reading before offering the button, because `signedIn` is announced only between a running and a finished reading;
 * when the runtime is signed in it emits `signed-in` and the notice asks the page to check again. It only reads the
 * runtimes, never starts a check. A sign-in that was refused (then also the command) or did not finish is said under the
 * button, which stays for another try.
 */
const props = defineProps<{
  runtimeKind: string
  runtimeName: string
  /** The command that signs this runtime in from a terminal; `null` when there is none. */
  command: string | null
}>()
const emit = defineEmits<{ (e: 'signed-in'): void }>()

const { t: $t } = useLocalization()
const { runtimes, signInBrowserAvailable, announcements, refresh, signIn, cancelSignIn } = useAgentRuntimes({ checkOnRebind: false })
const copied = ref(false)
/** The button's request is under way (the node may first read the runtime), so a second press waits. */
const starting = ref(false)
/** The node refused or never got the last press of the button. */
const notStarted = ref(false)

const runtime = computed(() => runtimes.value?.find((row) => row.runtimeKind === props.runtimeKind) ?? null)
const mode = computed<'waiting' | 'button' | 'command' | 'nodeCommand' | 'none'>(() => {
  const row = runtime.value
  if (row?.operation?.kind === 'SIGN_IN' && row.operation.state === 'RUNNING') return 'waiting'
  if (row?.signInRoute === 'BROWSER') return signInBrowserAvailable.value ? 'button' : 'nodeCommand'
  return props.command ? 'command' : 'none'
})

/** What went wrong with the last sign-in, said under the button. */
const problem = computed(() => {
  if (notStarted.value) return $t(`${KEY}.signInNotStarted`, { runtime: props.runtimeName })
  const operation = runtime.value?.operation
  return operation?.kind === 'SIGN_IN' && operation.state === 'DID_NOT_FINISH' ? $t('settings.agentRuntimes.signIn.failed') : null
})

/** The words before the terminal command; `null` where the command is not offered. */
const commandLead = computed(() => {
  if (!props.command || (mode.value === 'button' && !notStarted.value)) return null
  return $t(mode.value === 'nodeCommand' ? `${KEY}.fixCommandNodeBefore` : `${KEY}.fixCommandBefore`, { runtime: props.runtimeName })
})

const startSignIn = async (): Promise<void> => {
  starting.value = true
  notStarted.value = false
  notStarted.value = !await signIn(props.runtimeKind)
  starting.value = false
}

const copyCommand = async (): Promise<void> => {
  if (!props.command) return
  try {
    await navigator.clipboard.writeText(props.command)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    copied.value = false
  }
}

// A sign-in that runs after all (one was already under way) replaces the refusal.
watch(mode, (current) => { if (current === 'waiting') notStarted.value = false })
watch(announcements, (done) => {
  if (done.some((entry) => entry.kind === 'signedIn' && entry.runtimeKind === props.runtimeKind)) emit('signed-in')
})
onMounted(() => { void refresh() })
</script>
