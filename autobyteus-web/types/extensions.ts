/**
 * A node's extensions as its `extensions` query answers them (extension-contract.md §6; design-spec.md, Data
 * Contract): one item per extension offered on that node, plus every installed one.
 */
export type ExtensionCatalogStatus = 'verified' | 'unverified' | 'unreachable'
/** The node's network slot: the role a network extension (Tailscale, later others) provides. */
export const PRIVATE_NETWORK_ROLE = 'private-network'
/** autobyteus-834: one computer's folder, used by the owner's other computers at the same path. */
export const SHARED_FILE_SYSTEM_ROLE = 'shared-file-system'
/**
 * autobyteus-770 `computer-engine`: the engine computers run in (the Computer Engine), a virtual machine on this computer.
 */
export type ExtensionRole = typeof PRIVATE_NETWORK_ROLE | 'computer-engine' | typeof SHARED_FILE_SYSTEM_ROLE
export type ExtensionState = 'notAvailableHere' | 'notInstalled' | 'installing' | 'updating' | 'installed' | 'failed'

/** A desktop an extension says it needs (autobyteus-94); `null` means any session type or version. */
export interface ExtensionDesktop { name: string; session: 'wayland' | 'x11' | null; minVersion: string | null }

/** The desktop of the user signed in on the node's computer, as the node sees it (autobyteus-94). */
export interface UserDesktop { name: string; version: string | null; session: string | null }

/** What stops, in the extension's words (autobyteus-834, contract 6); `{node}` stands for the node's name. */
export interface ExtensionWarning { text: string; translations: Record<string, string> | null }

export interface ExtensionItem {
  id: string
  name: string
  description: string
  /** Optional: `{ "<locale>": { name, description } }`; the card shows the app language's entry when there is one. */
  translations: Record<string, { name: string; description: string }> | null
  platforms: string[]
  /** The names of the tools an agent gets when this extension is ticked for it (contract 8). */
  agentTools: string[]
  /** The names of the skills it gets; known once the extension is installed. */
  agentSkills: string[]
  /** The desktops it says it needs; empty when it names none. */
  requiredDesktops: ExtensionDesktop[]
  /** The role this extension fills on a node, from its installed package, else its catalog entry; `null` for none. */
  provides: ExtensionRole | null
  /** autobyteus-736: `routed` for a network provider that uses this computer's own VPN (Your VPN); `null` otherwise. */
  networkKind: 'routed' | null
  state: ExtensionState
  catalogVersion: string | null
  /**
   * `container`: a node in Docker cannot use it (autobyteus-736 Your VPN; autobyteus-770 the Computer Engine).
   * `desktop`: it needs a desktop the node does not see (autobyteus-94).
   */
  notAvailableReason: 'platform' | 'newerAutoByteus' | 'container' | 'desktop' | null
  progress: { message: string; percent: number | null } | null
  installedVersion: string | null
  enabled: boolean | null
  ready: boolean | null
  message: string | null
  /** autobyteus-834: `message` in other languages, `{ "<locale>": text }`. */
  messageTranslations: Record<string, string> | null
  /** What stops when it is turned off; null when nothing does. */
  turnOffWarning: ExtensionWarning | null
  /** autobyteus-945: the owner makes this network himself, in the extension's settings (contract 6). */
  ownerRun: boolean
  /** autobyteus-945: its network is not set up yet. Nothing is wrong. */
  needsSetup: boolean
  /** autobyteus-945: what stops when it is removed; null when the general text says it. */
  removeWarning: ExtensionWarning | null
  starting: boolean
  update: 'available' | 'needsNewerAutoByteus' | 'none' | null
  failureMessage: string | null
  /** autobyteus-808 C-J: the last failed Update (the version it tried, the error's text) until an Update starts or a Remove. */
  updateFailure: { version: string; message: string } | null
}

export interface ExtensionList {
  catalog: ExtensionCatalogStatus
  /** The node's `<os>-<cpu>`. */
  platform: string
  /** The user's desktop the node sees; `null` when it sees none. */
  userDesktop: UserDesktop | null
  extensions: ExtensionItem[]
}

/** The name and description the card shows in the app's language (contract §1, DEC-015). */
export const extensionTextOf = (item: Pick<ExtensionItem, 'name' | 'description' | 'translations'>, locale: string) => {
  const translated = item.translations?.[locale]
  return translated ? { ...translated, lang: locale } : { name: item.name, description: item.description, lang: 'en' }
}

/** The item's status line in the app's language, when the extension has one (autobyteus-834). */
export const extensionMessageTextOf = (item: Pick<ExtensionItem, 'message' | 'messageTranslations'>, locale: string) => {
  const translated = item.message ? item.messageTranslations?.[locale] : undefined
  return translated ? { text: translated, lang: locale } : { text: item.message ?? '', lang: 'en' }
}

/** A warning in the app's language, with the node's name in it. */
export const extensionWarningTextOf = (warning: ExtensionWarning | null | undefined, locale: string, nodeName: string) => {
  const translated = warning?.translations?.[locale]
  return { text: (translated ?? warning?.text ?? '').replace(/\{node\}/g, () => nodeName), lang: translated ? locale : 'en' }
}
