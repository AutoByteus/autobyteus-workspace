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
}>

export type RunningApplicationsMessage = Readonly<{
  type: 'RUNNING_APPLICATIONS'
  payload: Readonly<{
    applications: readonly RunningApplication[]
    /** The apps the user stopped: a window closes its kept page only for these. */
    stoppedApplicationIds: readonly string[]
  }>
}>
