/** Settings → Agent Runtimes: the coding-agent runtimes installed on the node this window is bound to. */

export type AgentRuntimeUpdateState = 'CHECKING' | 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'CHECK_FAILED' | 'NOT_CHECKED'
/** `NOT_APPLICABLE`: not installed, or a Codex provider that needs no OpenAI sign-in. */
export type AgentRuntimeAccountState = 'CHECKING' | 'SIGNED_IN' | 'SIGNED_OUT' | 'UNKNOWN' | 'NOT_APPLICABLE'
/**
 * BROWSER: the page starts the runtime's own login; COMMAND_LINE: the user signs in from its command line;
 * API_KEY_SETTING: the runtime uses a provider key from the AutoByteus vault, saved in Settings → Key Vault.
 */
export type AgentRuntimeSignInRoute = 'BROWSER' | 'COMMAND_LINE' | 'API_KEY_SETTING'
export type AgentRuntimeOperationKind = 'UPDATE' | 'SWITCH_CHANNEL' | 'INSTALL' | 'SIGN_IN'
export type AgentRuntimeOperationState = 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'DID_NOT_FINISH' | 'FINISHED'

/** USER: the user installs this node's agent runtimes (a desktop); NODE: the node installs and updates them (an image node). */
export type AgentRuntimeInstallMode = 'USER' | 'NODE'

/** A version skipped by Update after a failed start. The user can retry it with Switch. */
export interface AgentRuntimeSkippedVersion {
  version: string
}

/** A running or finished update, switch, install or sign-in. `step`: the installer's latest line; `error`: its failure text. */
export interface AgentRuntimeOperation {
  outcome?: 'added' | 'signedIn' | 'signedInAsOther' | 'listedTwice' | 'alreadyListed' | 'alreadyListedSignedOut' | 'notConfirmed' | null
  outcomeAccountId?: string | null
  accountId: string | null
  kind: AgentRuntimeOperationKind
  state: AgentRuntimeOperationState
  command: string | null
  step: string | null
  fromVersion: string | null
  toVersion: string | null
  error: string | null
}

/** The target of an explicit Switch, never of Update. */
export interface AgentRuntimeNewerChannel {
  channel: string
  version: string
  switchCommand: string | null
}

export interface RuntimeAccount {
  id: string
  own: boolean
  active: boolean
  state: AgentRuntimeAccountState
  email: string | null
  organization: string | null
}

export interface AgentRuntime {
  /** `codex_app_server`, `claude_agent_sdk`, `antigravity_cli`, `grok_build` or `deepseek_harness`. */
  runtimeKind: string
  installed: boolean
  installedVersion: string | null
  updates: {
    state: AgentRuntimeUpdateState
    latestVersion: string | null
    channel: string | null
    newerChannel: AgentRuntimeNewerChannel | null
  }
  /** Node installs: the version skipped by Update; null on user installs. */
  skippedVersion: AgentRuntimeSkippedVersion | null
  accounts: RuntimeAccount[]
  accountsMode: 'SEVERAL' | 'OWN_ONLY' | 'STATE_ONLY' | 'UNREADABLE'
  key?: import('~/generated/graphql').AgentRuntimeKey | null
  signInRoute: AgentRuntimeSignInRoute
  installInstructionsUrl: string
  runningAgentCount: number
  operation: AgentRuntimeOperation | null
  /** Account CHECKING means no reading yet, not necessarily a running check. */
  checkInProgress: boolean
  /** ISO time this runtime's last check finished; null before the first one. */
  checkedAt: string | null
}

/** What the phone reads of a runtime for its Accounts screen (autobyteus-902, query `AgentRuntimeAccounts`). */
export type RuntimeAccountsStatus = Pick<AgentRuntime, 'runtimeKind' | 'installed' | 'accountsMode' | 'runningAgentCount' | 'checkInProgress' | 'checkedAt'> & {
  accounts: Array<Pick<RuntimeAccount, 'id' | 'active' | 'state' | 'email' | 'organization'>>
  operation: Pick<AgentRuntimeOperation, 'kind' | 'state' | 'accountId'> | null
  /** A Switch or Remove of one of its accounts runs on the node. */
  accountChangeInProgress: boolean
}
