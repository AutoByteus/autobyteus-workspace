/**
 * The node's running applications (autobyteus-732, record F), as `/ws/applications/running` sends them, on connect and
 * on every change. Running means the app's backend is starting, ready or stopping on the node; every window agrees.
 */
export type RunningApplicationState = 'STARTING' | 'RUNNING' | 'STOPPING'

export type RunningApplication = Readonly<{
  applicationId: string
  state: RunningApplicationState
  /** How many of the app's agents and teams are working now (Agent activity's WORKING rows). */
  workingAgentCount: number
  /**
   * Changes when the app's Agent activity loses a row other than by a working change (the app deleted one of its runs,
   * autobyteus-80); 0 at each node start.
   */
  agentActivityRevision: number
}>

export type RunningApplicationsMessage = Readonly<{
  type: 'RUNNING_APPLICATIONS'
  payload: Readonly<{
    applications: readonly RunningApplication[]
    /** The apps the user stopped: a window closes its kept page only for these. */
    stoppedApplicationIds: readonly string[]
    /** Made once when the node starts (autobyteus-781): a different one than the last means the node restarted. */
    nodeInstanceId: string
    installedApplicationsRevision: number
  }>
}>
