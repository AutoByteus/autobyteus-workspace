import { forgetNodeRuntimeReading } from '~/services/runContinuation/nodeRuntimeReading'
import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { DocumentNode } from 'graphql'
import { getApolloClient } from '~/utils/apolloClient'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { AgentRuntimes } from '~/graphql/queries/agentRuntimesQueries'
import {
  CancelAgentRuntimeSignIn, CheckAgentRuntimes, StartAgentRuntimeSignIn, SwitchAgentRuntimeChannel, UpdateAgentRuntime, UseAgentRuntimePreviousVersion,
  AddAgentRuntimeAccount, UseAgentRuntimeAccount, RenameAgentRuntimeAccount, RemoveAgentRuntimeAccount,
} from '~/graphql/mutations/agentRuntimesMutations'
import type { AgentRuntime, AgentRuntimeInstallMode } from '~/types/agentRuntimes'

/** While a check, an update, an install, a return or a sign-in runs, the rows are read this often. */
export const BUSY_POLL_MS = 2000
/** Otherwise this often, which also refreshes running-agent counts so a blocked Update enables itself. */
export const IDLE_POLL_MS = 10000

/** What the polite live region says after a reading (the view words it). */
export type AgentRuntimeAnnouncement =
  | { kind: 'checked' }
  | { kind: 'updated'; runtimeKind: string; version: string }
  | { kind: 'updateFailed'; runtimeKind: string }
  | { kind: 'switched'; runtimeKind: string; version: string }
  | { kind: 'switchFailed'; runtimeKind: string }
  | { kind: 'installed'; runtimeKind: string; version: string }
  | { kind: 'installFailed'; runtimeKind: string }
  | { kind: 'wentBack'; runtimeKind: string; version: string }
  | { kind: 'goBackFailed'; runtimeKind: string }
  | { kind: 'signedIn'; runtimeKind: string }

type GraphqlErrorLike = { message?: string }

export const isRowChecking = (runtime: AgentRuntime) =>
  runtime.updates.state === 'CHECKING' || runtime.accounts.some(a => a.state === 'CHECKING')

const isBusy = (runtimes: AgentRuntime[]) =>
  runtimes.some((runtime) => isRowChecking(runtime) || runtime.operation?.state === 'RUNNING')

/** Finished checks, version changes and sign-ins between two readings. */
const announcementsBetween = (before: AgentRuntime[], after: AgentRuntime[]): AgentRuntimeAnnouncement[] => {
  const previous = new Map(before.map((runtime) => [runtime.runtimeKind, runtime]))
  const done: AgentRuntimeAnnouncement[] = []
  for (const runtime of after) {
    const was = previous.get(runtime.runtimeKind)
    const operation = runtime.operation
    // A vendor can refuse before the first poll, so a switch need not have been seen running.
    if (operation?.kind === 'SWITCH_CHANNEL') {
      if (was?.operation?.kind === operation.kind && was.operation.state === operation.state) continue
      if (operation.state === 'SUCCEEDED') {
        done.push({ kind: 'switched', runtimeKind: runtime.runtimeKind, version: operation.toVersion ?? '' })
      } else if (operation.state === 'FAILED') {
        done.push({ kind: 'switchFailed', runtimeKind: runtime.runtimeKind })
      }
      continue
    }
    if (was?.operation?.state !== 'RUNNING') continue
    if (operation && operation.kind !== 'SIGN_IN' && was.operation.kind === operation.kind) {
      const version = operation.toVersion ?? ''
      if (operation.state === 'SUCCEEDED') {
        done.push(operation.kind === 'INSTALL' ? { kind: 'installed', runtimeKind: runtime.runtimeKind, version }
          : operation.kind === 'USE_PREVIOUS' ? { kind: 'wentBack', runtimeKind: runtime.runtimeKind, version }
            : { kind: 'updated', runtimeKind: runtime.runtimeKind, version })
      } else if (operation.state === 'FAILED') {
        const kind = operation.kind === 'INSTALL' ? 'installFailed' : operation.kind === 'USE_PREVIOUS' ? 'goBackFailed' : 'updateFailed'
        done.push({ kind, runtimeKind: runtime.runtimeKind })
      }
    }
    if (was.operation.kind === 'SIGN_IN' && !runtime.operation && runtime.accounts.some(a => a.id === was.operation?.accountId && a.state === 'SIGNED_IN')) {
      done.push({ kind: 'signedIn', runtimeKind: runtime.runtimeKind })
    }
  }
  if (before.some(isRowChecking) && !after.some(isRowChecking)) done.push({ kind: 'checked' })
  return done
}

export type UseAgentRuntimesOptions = {
  /**
   * Whether binding another node starts a check (the page). `false`: only reads, never starts a check (the Notification
   * Center, which must not start the runtimes' version and sign-in reads).
   */
  checkOnRebind?: boolean
}

/**
 * The Agent Runtimes section's data: `check()` asks the node to check its runtimes (`refresh()` only reads), then one
 * read-only request is polled every 2 s while anything runs and every 10 s otherwise, until the caller's scope ends; the
 * latest request wins. A running update or sign-in keeps running on the node while the page is closed.
 */
export const useAgentRuntimes = (options: UseAgentRuntimesOptions = {}) => {
  const node = useWindowNodeContextStore()
  const runtimes = shallowRef<AgentRuntime[] | null>(null)
  const loadStatus = ref<'loading' | 'error' | 'ready'>('loading')
  /** The node's own answer: its runtimes' logins can open a browser on its desktop (false until read). */
  const signInBrowserAvailable = ref(false)
  /** Who installs the node's agent runtimes: the user, or the node itself (null until read). */
  const installMode = ref<AgentRuntimeInstallMode | null>(null)
  /** True while the page's own check request is in flight (the rows then report their own checks). */
  const requestingCheck = ref(false)
  const announcements = shallowRef<AgentRuntimeAnnouncement[]>([])
  let latest = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  let disposed = false

  const clearTimer = () => { if (timer) clearTimeout(timer); timer = null }
  const schedule = (delay: number) => {
    clearTimer()
    if (!disposed) timer = setTimeout(() => { timer = null; void refresh() }, delay)
  }

  const refresh = async (): Promise<void> => {
    clearTimer()
    const seq = ++latest
    const revision = node.bindingRevision
    const current = () => !disposed && seq === latest && node.bindingRevision === revision
    try {
      if (!await node.waitForBoundBackendReady()) throw new Error(node.lastReadyError || 'Bound backend is not ready')
      const { data, errors } = await getApolloClient().query({
        query: AgentRuntimes, fetchPolicy: 'network-only', context: { queryDeduplication: false },
      })
      if (errors?.length) throw new Error(errors.map((entry: GraphqlErrorLike) => entry.message).join(', '))
      if (!current()) return
      const next = data.agentRuntimes as AgentRuntime[]
      const done = runtimes.value ? announcementsBetween(runtimes.value, next) : []
      if (done.length) announcements.value = done
      runtimes.value = next
      signInBrowserAvailable.value = data.agentRuntimeSignInBrowserAvailable as boolean
      installMode.value = (data.agentRuntimeInstallMode as AgentRuntimeInstallMode | undefined) ?? null
      loadStatus.value = 'ready'
    } catch {
      if (!current()) return
      // The first reading failed: the page offers Retry. A later failed poll keeps the rows and tries again.
      if (!runtimes.value) {
        loadStatus.value = 'error'
        return
      }
    }
    schedule(runtimes.value && isBusy(runtimes.value) ? BUSY_POLL_MS : IDLE_POLL_MS)
  }

  /**
   * One action. A refused or failed request shows no message of its own: the rows read right after show the node's
   * state (e.g. Update blocked by agents, an operation already running).
   */
  const mutate = async (mutation: DocumentNode, variables?: Record<string, unknown>): Promise<boolean> => {
    try {
      const { errors } = await getApolloClient().mutate({ mutation, variables })
      return !errors?.length
    } catch {
      return false
    }
  }

  /** A user-started check (page open, Check again, Retry): the node checks, then the rows are read. */
  const check = async (): Promise<void> => {
    const revision = node.bindingRevision
    if (!runtimes.value) loadStatus.value = 'loading'
    requestingCheck.value = true
    try {
      const ready = await node.waitForBoundBackendReady()
      if (ready) await mutate(CheckAgentRuntimes)
    } finally {
      if (node.bindingRevision === revision) requestingCheck.value = false
    }
    if (!disposed && node.bindingRevision === revision) await refresh()
  }

  const act = async (mutation: DocumentNode, runtimeKind: string): Promise<boolean> => {
    const ok = await mutate(mutation, { runtimeKind })
    void refresh()
    return ok
  }

  const accountResult = async (mutation: DocumentNode, variables: Record<string, string>) => {
    const revision = node.bindingRevision
    try {
      const { data, errors } = await getApolloClient().mutate({ mutation, variables })
      const result = Object.values(data ?? {})[0] as { code: string | null; workingOnPreviousAccount?: number | null } | undefined
      if (errors?.length || !result || revision !== node.bindingRevision) return { code: 'ACCOUNT_ACTION_FAILED', workingOnPreviousAccount: null }
      if (!result.code && mutation === UseAgentRuntimeAccount) forgetNodeRuntimeReading()
      await refresh()
      return result
    } catch { return { code: 'ACCOUNT_ACTION_FAILED', workingOnPreviousAccount: null } }
  }
  const accountAction = async (mutation: DocumentNode, variables: Record<string, string>) =>
    (await accountResult(mutation, variables)).code
  const accountActions = {
    add: (runtimeKind: string, label: string) => accountAction(AddAgentRuntimeAccount, { runtimeKind, label }),
    rename: (runtimeKind: string, accountId: string, label: string) => accountAction(RenameAgentRuntimeAccount, { runtimeKind, accountId, label }),
    use: (runtimeKind: string, accountId: string) => accountResult(UseAgentRuntimeAccount, { runtimeKind, accountId }),
    remove: (runtimeKind: string, accountId: string) => accountAction(RemoveAgentRuntimeAccount, { runtimeKind, accountId }),
    signIn: (runtimeKind: string, accountId: string) => accountAction(StartAgentRuntimeSignIn, { runtimeKind, accountId }),
    cancel: (runtimeKind: string, accountId: string) => accountAction(CancelAgentRuntimeSignIn, { runtimeKind, accountId }),
    check,
  }

  // Another node bound to this window: start over with its runtimes.
  watch(() => node.bindingRevision, () => {
    runtimes.value = null
    signInBrowserAvailable.value = false
    installMode.value = null
    announcements.value = []
    void (options.checkOnRebind === false ? refresh() : check())
  })
  onScopeDispose(() => { disposed = true; latest++; clearTimer() })

  return {
    runtimes,
    signInBrowserAvailable,
    installMode,
    loadStatus,
    requestingCheck,
    /** What the latest reading finished (for the polite live region). */
    announcements,
    check,
    /** Reads the rows (and keeps polling) without starting a check. */
    refresh,
    update: (runtimeKind: string) => act(UpdateAgentRuntime, runtimeKind),
    switchChannel: (runtimeKind: string) => act(SwitchAgentRuntimeChannel, runtimeKind),
    usePrevious: (runtimeKind: string) => act(UseAgentRuntimePreviousVersion, runtimeKind),
    accountActions,
    signIn: async (runtimeKind: string) => (await accountActions.signIn(runtimeKind, 'default')) === null,
    cancelSignIn: async (runtimeKind: string) => (await accountActions.cancel(runtimeKind, 'default')) === null,
  }
}

export type RuntimeAccountActions = ReturnType<typeof useAgentRuntimes>['accountActions']
