import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts';
import { localTime } from '~/components/settings/model-routing/availableAgentRuntimesPresentation';
import { isThinkingParamKey } from '~/utils/llmThinkingConfigAdapter';
import type { TranslationParams } from '~/localization/runtime/types';

type Translate = (key: string, params?: TranslationParams) => string;
type Launch = { runtimeKind: string; llmModelIdentifier: string };
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const launch = (value: unknown): value is Launch =>
  record(value) && text(value.runtimeKind) && text(value.llmModelIdentifier);

const launchSettings = (config: Record<string, unknown>, t: Translate, locale: string): string[] => {
  const thinking: string[] = [];
  const other: string[] = [];
  for (const [key, value] of Object.entries(config)) {
    const shown = typeof value === 'string' ? value : JSON.stringify(value);
    if (!isThinkingParamKey(key)) {
      other.push(`${key.replaceAll('_', ' ')}: ${shown}`);
    } else if (typeof value === 'boolean') {
      thinking.push((value ? t('chat.thinking.on') : t('chat.thinking.off')).toLocaleLowerCase(locale));
    } else {
      thinking.push(shown);
    }
  }
  if (!thinking.length) return other;
  const value = new Intl.ListFormat(locale, { style: 'narrow' }).format(thinking);
  return [t('turnFailure.switchNotice.thinking', { value }), ...other];
};

/** The notice alone interprets the opaque data. Use the recorded identifiers, not a new runtime inquiry on replay. */
export const runtimeSwitchNotice = (details: unknown, t: Translate, locale: string) => {
  if (!record(details) || details.kind !== 'runtime_switch') return null;
  const { from, to, resetAt, chosenBy, reason } = details;
  if (!launch(from) || !launch(to) || !('llmConfig' in to) || !record(to.llmConfig)
    || !(resetAt === null || (text(resetAt) && Number.isFinite(Date.parse(resetAt))))
    || !(reason === null || typeof reason === 'string')) return null;

  let choice: string;
  switch (chosenBy) {
    case 'model_router':
      choice = text(reason) ? t('turnFailure.switchNotice.routerReason', { reason }) : t('turnFailure.switchNotice.router');
      break;
    case 'agent_history': choice = t('turnFailure.switchNotice.history'); break;
    case 'node_fallback': choice = t('turnFailure.switchNotice.node'); break;
    default: return null;
  }
  const runtime = agentRuntimeName(from.runtimeKind);
  const settings = launchSettings(to.llmConfig, t, locale);
  return {
    change: t('turnFailure.switchNotice.change', {
      from: [runtime, from.llmModelIdentifier].join(' · '),
      to: [agentRuntimeName(to.runtimeKind), to.llmModelIdentifier, ...settings].join(' · '),
    }),
    limit: resetAt === null ? t('turnFailure.switchNotice.reached', { runtime })
      : t('turnFailure.switchNotice.reset', { runtime, time: localTime(resetAt, locale) }),
    choice,
  };
};
