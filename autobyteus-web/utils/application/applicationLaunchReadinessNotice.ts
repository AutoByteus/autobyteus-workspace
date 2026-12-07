import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import type {
  ApplicationLaunchIssue,
  ApplicationLaunchReadiness,
  ApplicationLaunchSlotView,
} from '@autobyteus/application-sdk-contracts'
import type { ApplicationLaunchSetupTranslate } from '~/utils/application/applicationLaunchProfile'

const KEY = 'applications.components.applications.ApplicationSetup'

/** The command that signs a runtime in from its command line (the notice's fix when Studio cannot sign in for it). */
const SIGN_IN_COMMANDS: Readonly<Record<string, string>> = {
  codex_app_server: 'codex login',
  grok_build: 'grok login --oauth',
  claude_agent_sdk: 'claude auth login',
  antigravity_cli: 'agy',
}

export type ApplicationNoticeProblemKind = 'SIGN_IN' | 'KEY_PROVIDER' | 'KEY_RUNTIME' | 'RUNTIME' | 'MODEL' | 'SAVED' | 'OTHER'

/** One line of the notice: identical problems of several members or slots are one line (DEC-005). */
export type ApplicationNoticeProblem = Readonly<{ kind: ApplicationNoticeProblemKind; text: string }>

/** A way to fix it, in the order the user should try them; the view renders each kind with its control. */
export type ApplicationNoticeFix =
  | Readonly<{ kind: 'CHOOSE'; text: string }>
  | Readonly<{ kind: 'SIGN_IN'; runtimeKind: string; runtimeName: string; command: string | null }>
  /** A sentence with a link to a Settings section inside it: `before`, the link's `link` text going `to`, then `after`. */
  | Readonly<{ kind: 'API_KEY' | 'INSTALL'; before: string; link: string; after: string; to: string }>
  | Readonly<{ kind: 'SAVED'; text: string }>

export type ApplicationLaunchReadinessNoticeModel = Readonly<{
  title: string
  problems: readonly ApplicationNoticeProblem[]
  effect: string
  fixes: readonly ApplicationNoticeFix[]
  /** What the page's header shows under Enter: "Can't run yet: {the first problem, short}." (TXT-ENTRY-NOT-RUNNABLE). */
  entryReason: string
}>

type Group = { kind: ApplicationNoticeProblemKind; runtimeKind: string; providerName: string | null; slotNames: string[] }

const groupOf = (issue: ApplicationLaunchIssue, slotName: string): Group => {
  const cause = issue.cause
  if (cause?.kind === 'SIGN_IN_REQUIRED') return { kind: 'SIGN_IN', runtimeKind: cause.runtimeKind, providerName: null, slotNames: [slotName] }
  if (cause?.kind === 'API_KEY_REQUIRED') {
    return { kind: cause.providerName ? 'KEY_PROVIDER' : 'KEY_RUNTIME', runtimeKind: cause.runtimeKind, providerName: cause.providerName, slotNames: [slotName] }
  }
  if (cause?.kind === 'RUNTIME_NOT_AVAILABLE') return { kind: 'RUNTIME', runtimeKind: cause.runtimeKind, providerName: null, slotNames: [slotName] }
  if (cause?.kind === 'MODEL_NOT_OFFERED') return { kind: 'MODEL', runtimeKind: cause.runtimeKind, providerName: null, slotNames: [slotName] }
  if (issue.scope === 'HOST_OVERRIDE' && issue.code.startsWith('SAVED_')) return { kind: 'SAVED', runtimeKind: '', providerName: null, slotNames: [slotName] }
  return { kind: 'OTHER', runtimeKind: '', providerName: null, slotNames: [slotName] }
}

const groupKey = (group: Group): string =>
  group.kind === 'SAVED' ? `SAVED:${group.slotNames[0]}` : `${group.kind}:${group.runtimeKind}:${group.providerName ?? ''}`

/** Whether the slot's agent or team lets the user choose another runtime or model for it (the page's runtime and model fields). */
const slotLetsUserChoose = (view: ApplicationLaunchSlotView | undefined): boolean => {
  const supported = view?.slot.supportedLaunchConfig
  return Boolean(supported?.AGENT?.runtimeKind || supported?.AGENT?.llmModelIdentifier
    || supported?.AGENT_TEAM?.runtimeKind || supported?.AGENT_TEAM?.llmModelIdentifier)
}

/**
 * The page's plain account of a launch readiness that is not runnable (autobyteus-55): the host issues grouped by what
 * is missing (the issue's `cause`, never its server text), the fixes in the order REQ-005 gives, and the reason under
 * Enter. `null` when the application can run.
 */
export const buildLaunchReadinessNotice = (input: {
  readiness: ApplicationLaunchReadiness | null
  views: readonly ApplicationLaunchSlotView[]
  appName: string
  t: ApplicationLaunchSetupTranslate
}): ApplicationLaunchReadinessNoticeModel | null => {
  if (!input.readiness || input.readiness.status === 'RUNNABLE') return null
  const { t, appName } = input
  const nameOf = (slotKey: string): string => input.views.find((view) => view.slot.slotKey === slotKey)?.slot.name ?? slotKey

  const groups = new Map<string, Group>()
  for (const issue of input.readiness.issues) {
    const group = groupOf(issue, nameOf(issue.slotKey))
    const known = groups.get(groupKey(group))
    if (known) known.slotNames.push(...group.slotNames)
    else groups.set(groupKey(group), group)
  }
  if (groups.size === 0) groups.set('OTHER::', { kind: 'OTHER', runtimeKind: '', providerName: null, slotNames: [] })

  const problems: ApplicationNoticeProblem[] = []
  const shortReasons: string[] = []
  const fixes: ApplicationNoticeFix[] = []
  const fixKeys = new Set<string>()
  const addFix = (key: string, fix: ApplicationNoticeFix) => { if (!fixKeys.has(key)) { fixKeys.add(key); fixes.push(fix) } }

  for (const group of groups.values()) {
    const runtime = group.runtimeKind ? agentRuntimeName(group.runtimeKind) : ''
    const provider = group.providerName ?? runtime
    const slot = group.slotNames[0] ?? ''
    switch (group.kind) {
      case 'SIGN_IN':
        problems.push({ kind: 'SIGN_IN', text: t(`${KEY}.problemSignIn`, { app: appName, runtime }) })
        shortReasons.push(t(`${KEY}.shortSignIn`, { runtime }))
        addFix(`SIGN_IN:${group.runtimeKind}`, { kind: 'SIGN_IN', runtimeKind: group.runtimeKind, runtimeName: runtime, command: SIGN_IN_COMMANDS[group.runtimeKind] ?? null })
        break
      case 'KEY_PROVIDER':
      case 'KEY_RUNTIME':
        problems.push({ kind: group.kind, text: group.kind === 'KEY_PROVIDER'
          ? t(`${KEY}.problemKeyProvider`, { app: appName, provider })
          : t(`${KEY}.problemKeyRuntime`, { app: appName, runtime }) })
        shortReasons.push(t(`${KEY}.shortKey`))
        addFix(`API_KEY:${provider}`, {
          kind: 'API_KEY',
          before: t(`${KEY}.fixKeyBefore`, { provider }),
          link: t(`${KEY}.linkApiKeys`),
          after: t(`${KEY}.fixKeyAfter`, { provider }),
          to: '/settings?section=api-keys',
        })
        break
      case 'RUNTIME':
        problems.push({ kind: 'RUNTIME', text: t(`${KEY}.problemRuntime`, { app: appName, runtime }) })
        shortReasons.push(t(`${KEY}.shortRuntime`, { runtime }))
        addFix(`INSTALL:${group.runtimeKind}`, {
          kind: 'INSTALL',
          before: t(`${KEY}.fixInstallBefore`, { runtime }),
          link: t(`${KEY}.linkAgentRuntimes`),
          after: t(`${KEY}.fixInstallAfter`, { runtime }),
          to: '/settings?section=agent-runtimes',
        })
        break
      case 'MODEL':
        problems.push({ kind: 'MODEL', text: t(`${KEY}.problemModel`, { app: appName, runtime }) })
        shortReasons.push(t(`${KEY}.shortModel`))
        break
      case 'SAVED':
        problems.push({ kind: 'SAVED', text: t(`${KEY}.problemSaved`, { app: appName, slot }) })
        shortReasons.push(t(`${KEY}.shortSaved`))
        addFix('SAVED', { kind: 'SAVED', text: t(`${KEY}.fixSaved`) })
        break
      case 'OTHER':
        problems.push({ kind: 'OTHER', text: t(`${KEY}.problemOther`, { app: appName }) })
        shortReasons.push(t(`${KEY}.shortOther`))
        break
    }
  }

  // "Choose another" comes first, and only for slots whose runtime or model cannot run here (a stale saved choice has its
  // own fix) and can be chosen by the user. An application with one slot needs no slot name (the page shows none then);
  // with several, the fix names the slots (TXT-FIX-CHOOSE-SLOT).
  const choosable = [...new Set(input.readiness.issues
    .filter((issue) => issue.scope === 'HOST_CAPABILITY')
    .map((issue) => input.views.find((view) => view.slot.slotKey === issue.slotKey))
    .filter((view): view is ApplicationLaunchSlotView => slotLetsUserChoose(view))
    .map((view) => view.slot.name))]
  const chooseFix: ApplicationNoticeFix[] = choosable.length === 0
    ? []
    : [{
      kind: 'CHOOSE',
      text: input.views.length > 1 ? t(`${KEY}.fixChooseSlot`, { slot: choosable.join(', ') }) : t(`${KEY}.fixChoose`),
    }]

  return {
    title: t(`${KEY}.noticeTitle`, { app: appName }),
    problems,
    effect: t(`${KEY}.noticeEffect`, { app: appName }),
    fixes: [...chooseFix, ...fixes],
    entryReason: t(`${KEY}.entryNotRunnable`, { reason: shortReasons[0] ?? t(`${KEY}.shortOther`) }),
  }
}
