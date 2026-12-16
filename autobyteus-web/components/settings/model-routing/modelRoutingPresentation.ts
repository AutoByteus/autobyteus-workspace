import type { RequestReason, RouterRequest, ModelRoutingStatus } from '~/types/modelRouting'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'

type T = (key: any, params?: Record<string, string | number>) => string
/** A model's label in its runtime's catalog (the model menu's; the model ID until the catalog has loaded). */
type ModelLabelOf = (runtimeKind: string, llmModelIdentifier: string) => string

/** One fixed colour per runtime (UI/UX specification § Visual Language), on the card and in Decisions. */
export const RUNTIME_COLORS: Readonly<Record<string, string>> = {
  codex_app_server: '#2a78d6', claude_agent_sdk: '#eb6834', antigravity_cli: '#1baf7a', grok_build: '#e87ba4', deepseek_harness: '#4d6bfe', autobyteus: '#eda100',
}
export const runtimeColor = (runtimeKind: string): string => RUNTIME_COLORS[runtimeKind] ?? '#64748b'

export const shortDate = (ms: number, locale: string): string =>
  new Intl.DateTimeFormat(locale || 'en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ms))

const clock = (ms: number, locale: string): string =>
  new Intl.DateTimeFormat(locale || 'en', { hour: '2-digit', minute: '2-digit' }).format(new Date(ms))

/** The same short time and failure wording on the strip, in the list and on the card. */
export const decisionTime = (iso: string, locale: string, t: T, now: number = Date.now()): string => {
  const date = new Date(iso)
  const today = new Date(now)
  if (date.toDateString() === today.toDateString()) return clock(date.getTime(), locale)
  today.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return t('settings.modelRouting.time.yesterdayShort')
  return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' })
}

export const failureWords = ({ code, detail }: RequestReason, t: T, locale: string) => {
  if (detail && ['TURN_FAILED', 'NOT_ACTIVE', 'REQUEST_ERROR'].includes(code)) {
    const sentence = detail.match(/^.*?(?:[.!?](?=\s|$)|[。！？]|\n)/)?.[0] ?? detail
    const text = sentence.trim().replace(/[.。]$/, '')
    if (text) return {
      short: locale.startsWith('en') ? text.charAt(0).toLowerCase() + text.slice(1) : text,
      extra: detail.slice(sentence.length).trim(),
    }
  }
  const step = detail === 'before asking' ? 'beforeAsking' : detail
  return { short: t(`settings.modelRouting.short.${code}`),
    extra: code === 'TIME_LIMIT' && step ? t(`settings.modelRouting.timeLimitStep.${step}`) : detail ?? '' }
}

export const duration = (row: RouterRequest, t: T) => {
  const seconds = Math.max(0, Math.round((Date.parse(row.endedAt) - Date.parse(row.openedAt)) / 1000))
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return t(`settings.modelRouting.duration.${!m ? 'seconds' : s ? 'minutesSeconds' : 'minutes'}`, { m, s })
}

/**
 * The problem line while Model Routing is on but the router cannot answer, from the server's reason code (D6); ''
 * otherwise. A runtime on its own has its full name; a blocked model is named as the model menu names it
 * (autobyteus-313 REQ-004).
 */
export const routerProblem = (
  status: ModelRoutingStatus | null, t: T, locale: string, modelLabel: ModelLabelOf = (_runtimeKind, id) => id,
): string => {
  if (!status || !status.enabled || status.active || !status.reasonCode) return ''
  const params = status.reasonParams
  const runtimeKind = params.runtime ?? status.routerLaunch?.runtimeKind ?? ''
  const runtime = agentRuntimeName(runtimeKind)
  const model = modelLabel(runtimeKind, params.model ?? status.routerLaunch?.llmModelIdentifier ?? '')
  switch (status.reasonCode) {
    case 'MODEL_BLOCKED': return params.until
      ? t('settings.modelRouting.problem.blockedUntil', { runtime, model, time: shortDate(Date.parse(params.until), locale), by: params.limit ?? '' })
      : t('settings.modelRouting.problem.blocked', { runtime, model, by: params.limit ?? '' })
    case 'MODEL_NOT_OFFERED': return t('settings.modelRouting.problem.modelMissing', { runtime, model })
    case 'RUNTIME_UNAVAILABLE': return t('settings.modelRouting.problem.runtimeMissing', { runtime })
    case 'SIGNED_OUT': return t('settings.modelRouting.problem.signedOut', { runtime })
    case 'REPORT_UNREADABLE': return t('settings.modelRouting.problem.unknown', { runtime, reason: status.reasonText ?? '' })
    default: return ''
  }
}


/** An address's last segment ("/set/code_reviewer" → "code_reviewer"), as the delegation result names agents. */
export const agentName = (address: string): string => address.split('/').filter(Boolean).at(-1) ?? address
