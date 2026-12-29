import type {
  ApplicationLaunchIssue,
  ApplicationLaunchReadiness,
  ApplicationLaunchSlotView,
} from '@autobyteus/application-sdk-contracts'
import type { ApplicationLaunchSetupTranslate } from '~/utils/application/applicationLaunchProfile'

const KEY = 'applications.components.applications.ApplicationSetup'

export type ApplicationNoticeProblemKind = 'SAVED' | 'OTHER'

/** One line of the notice: a saved choice that no longer works, or what the page has no words of its own for. */
export type ApplicationNoticeProblem = Readonly<{ kind: ApplicationNoticeProblemKind; text: string }>

export type ApplicationNoticeFix = Readonly<{ kind: 'SAVED'; text: string }>

export type ApplicationLaunchReadinessNoticeModel = Readonly<{
  title: string
  problems: readonly ApplicationNoticeProblem[]
  effect: string
  fixes: readonly ApplicationNoticeFix[]
  /** What the page's header shows under Enter: "Can't run yet: {the first problem, short}." (TXT-ENTRY-NOT-RUNNABLE). */
  entryReason: string
}>

/**
 * The page's plain account of a setup that does not let the application run (autobyteus-55): one line for each agent or
 * team whose saved choice no longer works, one for anything else, never the server's sentence, and the reason under
 * Enter. `null` when the application can run. Nothing here is about a runtime: no runtime is asked before an agent starts
 * (autobyteus-68).
 */
export const buildLaunchReadinessNotice = (input: {
  readiness: ApplicationLaunchReadiness | null
  views: readonly ApplicationLaunchSlotView[]
  appName: string
  /**
   * The node's name when the reader is not on the node's computer (a paired phone, autobyteus-781): "on this computer"
   * reads "on {node}". Absent on the desktop.
   */
  nodeName?: string | null
  t: ApplicationLaunchSetupTranslate
}): ApplicationLaunchReadinessNoticeModel | null => {
  if (!input.readiness || input.readiness.status === 'RUNNABLE') return null
  const { t, appName } = input
  const node = input.nodeName?.trim() || null
  const nameOf = (slotKey: string): string => input.views.find((view) => view.slot.slotKey === slotKey)?.resourceName ?? slotKey
  /** The agent or team whose saved choice the issue is about; `null` for any other issue. */
  const savedChoiceOf = (issue: ApplicationLaunchIssue): string | null =>
    issue.scope === 'HOST_OVERRIDE' && issue.code.startsWith('SAVED_') ? nameOf(issue.slotKey) : null

  const subjects = [...new Set(input.readiness.issues.map(savedChoiceOf))]
  if (subjects.length === 0) subjects.push(null)
  const other = (): string => (node
    ? t(`${KEY}.problemOtherNode`, { app: appName, node })
    : t(`${KEY}.problemOther`, { app: appName }))
  const problems = subjects.map((slot): ApplicationNoticeProblem => (slot === null
    ? { kind: 'OTHER', text: other() }
    : { kind: 'SAVED', text: t(`${KEY}.problemSaved`, { app: appName, slot }) }))

  return {
    title: t(`${KEY}.noticeTitle`, { app: appName }),
    problems,
    effect: t(`${KEY}.noticeEffect`, { app: appName }),
    fixes: problems.some((problem) => problem.kind === 'SAVED') ? [{ kind: 'SAVED', text: t(`${KEY}.fixSaved`) }] : [],
    entryReason: t(`${KEY}.entryNotRunnable`, {
      reason: t(`${KEY}.${problems[0]!.kind === 'SAVED' ? 'shortSaved' : 'shortOther'}`),
    }),
  }
}
