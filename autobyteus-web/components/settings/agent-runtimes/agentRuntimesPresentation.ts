import type { AgentRuntime, AgentRuntimeInstallMode, AgentRuntimeOperationKind, RuntimeAccount } from '~/types/agentRuntimes'

/**
 * What this window may do with the bound node's runtimes. `own`: the desktop's own node. `remoteDesktop`: a remote node
 * whose server can open a browser on its own desktop (a Docker node's VNC Chromium). `remoteStatusOnly`: one that cannot.
 */
export type AgentRuntimeNodeAccess = 'own' | 'remoteDesktop' | 'remoteStatusOnly'

/**
 * Update and Switch run on the desktop's own node, and from any window of a node that installs its agent
 * runtimes itself (an image node, autobyteus-344); a remote desktop's runtimes are its user's own installs.
 */
export const canUpdateHere = (access: AgentRuntimeNodeAccess, installMode: AgentRuntimeInstallMode | null) =>
  access === 'own' || installMode === 'NODE'

/** Sign in runs where its browser can open: the own node, or a remote node with a desktop browser (DEC-002, DEC-003). */
export const canSignInHere = (access: AgentRuntimeNodeAccess) => access !== 'remoteStatusOnly'

const runs = (runtime: AgentRuntime, kind: AgentRuntimeOperationKind) =>
  runtime.operation?.kind === kind && runtime.operation.state === 'RUNNING'

export const isUpdating = (runtime: AgentRuntime) => runs(runtime, 'UPDATE')
export const isSwitching = (runtime: AgentRuntime) => runs(runtime, 'SWITCH_CHANNEL')
export const isInstalling = (runtime: AgentRuntime) => runs(runtime, 'INSTALL')
export const isSigningIn = (runtime: AgentRuntime) => runs(runtime, 'SIGN_IN')

/** An update, switch or install is changing the installed version. */
export const isChangingVersion = (runtime: AgentRuntime) =>
  isUpdating(runtime) || isSwitching(runtime) || isInstalling(runtime)

export const updateFailed = (runtime: AgentRuntime) =>
  runtime.operation?.kind === 'UPDATE' && runtime.operation.state === 'FAILED'

/** The newest version is the node's skipped one: it did not start there (C-11). */
export const newestIsSkipped = (runtime: AgentRuntime) =>
  runtime.skippedVersion !== null && runtime.updates.latestVersion === runtime.skippedVersion.version

/** Update is offered when a newer version exists, and as Try again after a failed update; never for a skipped version. */
export const offersUpdate = (runtime: AgentRuntime) =>
  runtime.installed && !isChangingVersion(runtime) && !newestIsSkipped(runtime)
  && (runtime.updates.state === 'UPDATE_AVAILABLE' || updateFailed(runtime))

/** While checking, the server may still have the previous channel reading. */
export const newerChannelOf = (runtime: AgentRuntime) =>
  runtime.installed && (runtime.updates.state === 'UP_TO_DATE' || runtime.updates.state === 'UPDATE_AVAILABLE')
    ? runtime.updates.newerChannel : null

export const offersSwitch = (runtime: AgentRuntime) =>
  !!newerChannelOf(runtime) && !isChangingVersion(runtime)

/** Version actions stay visible but do nothing while that runtime has running agents (DEC-003). */
export const isBlockedByAgents = (runtime: AgentRuntime) =>
  runtime.runningAgentCount > 0 && (offersUpdate(runtime) || offersSwitch(runtime))

/**
 * What an account's line means, on the desktop page and on the phone. `used`: in use. `ended`: in use, but signed out.
 * `unread`: in use, but it couldn't be checked. `other`: every other one. Each surface chooses its own colours.
 */
export type RuntimeAccountLook = 'used' | 'ended' | 'unread' | 'other'
export const accountLook = (account: Pick<RuntimeAccount, 'active' | 'state' | 'email'>): RuntimeAccountLook =>
  !account.active || (account.state === 'UNKNOWN' && !account.email) ? 'other'
    : account.state === 'SIGNED_IN' ? 'used' : account.state === 'SIGNED_OUT' ? 'ended' : 'unread'

type AccountIdentity = Pick<RuntimeAccount, 'email' | 'organization'>

/** Two accounts with the same email are told apart by their organization; where the program reports none, the email stands alone. */
export const sharedEmailOrganization = (accounts: readonly AccountIdentity[], who: AccountIdentity): string | null =>
  who.email !== null && accounts.filter((one) => one.email?.toLowerCase() === who.email?.toLowerCase()).length > 1 ? who.organization : null

/** An account in a sentence: its email, with its organization where two share the email; `unknown` where it has none. */
export const accountName = (accounts: readonly AccountIdentity[], who: AccountIdentity, unknown: string): string => {
  if (who.email === null) return unknown
  const organization = sharedEmailOrganization(accounts, who)
  return organization ? `${who.email} (${organization})` : who.email
}
