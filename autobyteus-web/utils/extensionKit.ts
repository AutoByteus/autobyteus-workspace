import type { TranslationKey, TranslationParams } from '~/localization/runtime/types'
import { extensionTextOf, type ExtensionItem } from '~/types/extensions'

/** What an extension gives an agent it is ticked for (contract 8). */
export type ExtensionKitNames = Pick<ExtensionItem, 'agentTools' | 'agentSkills'>

export const bringsAgentKit = (kit: ExtensionKitNames): boolean => kit.agentTools.length + kit.agentSkills.length > 0

type Translate = (key: TranslationKey, params?: TranslationParams) => string

/** Why an agent cannot use a ticked extension now; null when it can. `item` is null when the node's list has none. */
export const extensionUnusableText = (t: Translate, item: ExtensionItem | null): string | null => {
  if (!item) return t('extensions.agent.notInstalled')
  if (item.state === 'installed' || item.state === 'updating') return item.enabled ? null : t('extensions.agent.off')
  if (item.state === 'notAvailableHere') return t('extensions.agent.notAvailable')
  return t(item.state === 'failed' ? 'extensions.agent.failed' : 'extensions.agent.notInstalled')
}

/** The name of a ticked extension in the app's language; its id when the node's list does not name it. */
export const extensionNameOf = (item: ExtensionItem | null, id: string, locale: string): string =>
  item ? extensionTextOf(item, locale).name : id

/** "6 tools", "1 skill": one text for each kind the extension has. */
export const extensionKitCounts = (
  t: Translate,
  kit: ExtensionKitNames,
): string[] => ([['tool', kit.agentTools.length], ['skill', kit.agentSkills.length]] as const)
  .filter(([, count]) => count > 0)
  .map(([kind, count]) => t(`extensions.kit.${kind}.${count === 1 ? 'one' : 'other'}`, { count }))
