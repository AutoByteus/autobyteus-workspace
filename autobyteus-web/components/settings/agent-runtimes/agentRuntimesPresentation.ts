import type { AgentRuntime, AgentRuntimeInstallMode, AgentRuntimeOperationKind } from '~/types/agentRuntimes'

/**
 * What this window may do with the bound node's runtimes. `own`: the desktop's own node. `remoteDesktop`: a remote node
 * whose server can open a browser on its own desktop (a Docker node's VNC Chromium). `remoteStatusOnly`: one that cannot.
 */
export type AgentRuntimeNodeAccess = 'own' | 'remoteDesktop' | 'remoteStatusOnly'

/**
 * Update and Use previous version run on the desktop's own node, and from any window of a node that installs its agent
 * runtimes itself (an image node, autobyteus-344); a remote desktop's runtimes are its user's own installs.
 */
export const canUpdateHere = (access: AgentRuntimeNodeAccess, installMode: AgentRuntimeInstallMode | null) =>
  access === 'own' || installMode === 'NODE'

/** Sign in runs where its browser can open: the own node, or a remote node with a desktop browser (DEC-002, DEC-003). */
export const canSignInHere = (access: AgentRuntimeNodeAccess) => access !== 'remoteStatusOnly'

const runs = (runtime: AgentRuntime, kind: AgentRuntimeOperationKind) =>
  runtime.operation?.kind === kind && runtime.operation.state === 'RUNNING'

export const isUpdating = (runtime: AgentRuntime) => runs(runtime, 'UPDATE')
export const isGoingBack = (runtime: AgentRuntime) => runs(runtime, 'USE_PREVIOUS')
export const isInstalling = (runtime: AgentRuntime) => runs(runtime, 'INSTALL')
export const isSigningIn = (runtime: AgentRuntime) => runs(runtime, 'SIGN_IN')

/** An update, an install or a return is changing the installed version. */
export const isChangingVersion = (runtime: AgentRuntime) =>
  isUpdating(runtime) || isGoingBack(runtime) || isInstalling(runtime)

export const updateFailed = (runtime: AgentRuntime) =>
  runtime.operation?.kind === 'UPDATE' && runtime.operation.state === 'FAILED'

/** The newest version is the node's skipped one: it did not start there, or the owner went back from it (C-11). */
export const newestIsSkipped = (runtime: AgentRuntime) =>
  runtime.skippedVersion !== null && runtime.updates.latestVersion === runtime.skippedVersion.version

/** Update is offered when a newer version exists, and as Try again after a failed update; never for a skipped version. */
export const offersUpdate = (runtime: AgentRuntime) =>
  runtime.installed && !isChangingVersion(runtime) && !newestIsSkipped(runtime)
  && (runtime.updates.state === 'UPDATE_AVAILABLE' || updateFailed(runtime))

/** Use previous version is offered when the node keeps a previous copy (node installs). */
export const offersUsePrevious = (runtime: AgentRuntime) =>
  runtime.installed && runtime.previousVersion !== null && !isChangingVersion(runtime)

/** Update and Use previous version stay visible but do nothing while that runtime has running agents (DEC-003). */
export const isBlockedByAgents = (runtime: AgentRuntime) =>
  (offersUpdate(runtime) || offersUsePrevious(runtime)) && runtime.runningAgentCount > 0

/** Sign in is offered for a signed-out runtime whose own login runs in the browser (Codex, Grok). */
export const offersSignIn = (runtime: AgentRuntime) =>
  runtime.installed && runtime.signInRoute === 'BROWSER' && runtime.account.state === 'SIGNED_OUT'
