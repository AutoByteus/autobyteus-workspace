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
    <template v-else-if="mode === 'button'">
      {{ $t(`${KEY}.fixSignInBefore`, { runtime: runtimeName }) }}
      <button
        type="button"
        data-testid="application-sign-in-button"
        class="ml-1 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
        @click="startSignIn"
      >{{ $t(`${KEY}.signInButton`, { runtime: runtimeName }) }}</button>{{ $t(`${KEY}.fixSignInAfter`) }}
    </template>
    <template v-else-if="command">
      {{ $t(mode === 'nodeCommand' ? `${KEY}.fixCommandNodeBefore` : `${KEY}.fixCommandBefore`, { runtime: runtimeName }) }}
      <code data-testid="application-sign-in-command" class="mx-1 rounded bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900">{{ command }}</code>
      <button
        type="button"
        data-testid="application-sign-in-copy"
        class="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
        @click="copyCommand"
      >
        {{ copied ? $t(`${KEY}.copied`) : $t(`${KEY}.copy`) }}
      </button>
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
 * when the runtime is signed in it emits `signed-in` and the notice asks the page to check again.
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

const runtime = computed(() => runtimes.value?.find((row) => row.runtimeKind === props.runtimeKind) ?? null)
const mode = computed<'waiting' | 'button' | 'command' | 'nodeCommand' | 'none'>(() => {
  const row = runtime.value
  if (row?.operation?.kind === 'SIGN_IN' && row.operation.state === 'RUNNING') return 'waiting'
  if (row?.signInRoute === 'BROWSER') return signInBrowserAvailable.value ? 'button' : 'nodeCommand'
  return props.command ? 'command' : 'none'
})

const startSignIn = async (): Promise<void> => {
  if (!runtimes.value) await refresh()
  await signIn(props.runtimeKind)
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

watch(announcements, (done) => {
  if (done.some((entry) => entry.kind === 'signedIn' && entry.runtimeKind === props.runtimeKind)) emit('signed-in')
})
onMounted(() => { void refresh() })
</script>
