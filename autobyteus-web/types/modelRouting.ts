export type ModelRoutingReasonCode =
  | 'OFF' | 'ROUTER_NOT_SET' | 'RUNTIME_UNAVAILABLE' | 'SIGNED_OUT' | 'MODEL_NOT_OFFERED' | 'MODEL_BLOCKED' | 'REPORT_UNREADABLE'

/** The Model Router's launch configuration: runtime, model and model settings, like any agent's (autobyteus-313). */
export type ModelRouterLaunch = Readonly<{
  runtimeKind: string
  llmModelIdentifier: string
  llmConfig: Readonly<Record<string, unknown>> | null
}>

export type ModelRoutingStatus = Readonly<{
  /** Effectively on: the switch is on and the router's runtime and model are set (autobyteus-771). */
  enabled: boolean
  /** A root-held run switches to the router's proposal by itself at a usage limit; false while effectively off. */
  autoApprove: boolean
  timeLimitMinutes: number
  routerLaunch: ModelRouterLaunch | null
  active: boolean
  reasonCode: ModelRoutingReasonCode | null
  reasonParams: Readonly<Record<string, string | null>>
  reasonText: string | null
  agentRunId: string | null
  lastFailedRequest: (RequestReason & { requestId: string; at: string }) | null
}>

export type RequestReason = Readonly<{ code: string; detail: string | null }>

export type SwitchProposalReading = Readonly<{
  revision: number
  status: 'asking' | 'ready'
  askMsLeft: number | null
  /** The launch to preselect; null when nothing is usable now. */
  proposal: ModelRouterLaunch | null
  /** `model_router`, `agent_history` or `node_fallback`. */
  proposedBy: string | null
  reason: string | null
  routerFailure: RequestReason | null
}>

export type RouterRequest = Readonly<{
  requestId: string
  openedAt: string
  endedAt: string
  routerRunId: string | null
  kind: 'usage_limit' | 'start'
  agents: readonly { agent: string; agentDefinitionId: string }[]
  subject: { kind: 'usage_limit'; from: Pick<ModelRouterLaunch, 'runtimeKind' | 'llmModelIdentifier'> }
    | { kind: 'start'; taskKey: string | null; taskTitle: string; target: string }
  outcome: 'answered' | 'failed' | 'cancelled'
  outcomeReason: RequestReason | null
  choices: readonly (ModelRouterLaunch & { agent: string; reason: string })[]
}>
export type RouterRequestPage = { requests: RouterRequest[]; nextBefore: string | null }
