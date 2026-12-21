/** Settings → Agent Runtimes: the coding-agent runtimes installed on the node this window is bound to. */

export type AgentRuntimeUpdateState = 'CHECKING' | 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'CHECK_FAILED' | 'NOT_CHECKED'
/** `NOT_APPLICABLE`: not installed, or a Codex provider that needs no OpenAI sign-in. */
export type AgentRuntimeAccountState = 'CHECKING' | 'SIGNED_IN' | 'SIGNED_OUT' | 'UNKNOWN' | 'NOT_APPLICABLE'
/**
 * BROWSER: the page starts the runtime's own login; COMMAND_LINE: the user signs in from its command line;
 * API_KEY_SETTING: the runtime uses a provider key from the AutoByteus vault, saved in Settings → Key Vault.
 */
export type AgentRuntimeSignInRoute = 'BROWSER' | 'COMMAND_LINE' | 'API_KEY_SETTING'
/** `INSTALL`: the node installs a missing runtime; `USE_PREVIOUS`: it returns to the kept previous version. */
export type AgentRuntimeOperationKind = 'UPDATE' | 'SWITCH_CHANNEL' | 'INSTALL' | 'USE_PREVIOUS' | 'SIGN_IN'
export type AgentRuntimeOperationState = 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'DID_NOT_FINISH'

/** USER: the user installs this node's agent runtimes (a desktop); NODE: the node installs and updates them (an image node). */
export type AgentRuntimeInstallMode = 'USER' | 'NODE'

/** A version the node will not install until a newer one appears: it did not start, or the owner went back from it. */
export interface AgentRuntimeSkippedVersion {
  version: string
  reason: 'FAILED_CHECK' | 'WENT_BACK'
}

/** A running or finished update, switch, install, return or sign-in. `step`: the installer's latest line; `error`: its failure text. */
export interface AgentRuntimeOperation {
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
  switchCommand: string
}

export interface RuntimeAccount {
  id: string
  label: string | null
  active: boolean
  state: AgentRuntimeAccountState
  signInCommand: string | null
  usage: {
    state: 'read' | 'not_reported' | 'unknown'
    limits: { name: string; remainingPercent: number | null; resetsAt: string | null }[]
  }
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
  /** Node installs: the kept copy "Use previous version" returns to; null on user installs. */
  previousVersion: string | null
  /** Node installs: the version not installed until a newer one appears; null on user installs. */
  skippedVersion: AgentRuntimeSkippedVersion | null
  accounts: RuntimeAccount[]
  supportsAccounts: boolean
  auth?: import('~/generated/graphql').AgentRuntimeAuth | null
  signInRoute: AgentRuntimeSignInRoute
  installInstructionsUrl: string
  runningAgentCount: number
  operation: AgentRuntimeOperation | null
  /** ISO time this runtime's last check finished; null before the first one. */
  checkedAt: string | null
}
