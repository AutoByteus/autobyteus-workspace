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
 * autobyteus-60 `desktop-control`: sees and operates this computer's desktop for agents' tools.
 */
export type ExtensionRole = typeof PRIVATE_NETWORK_ROLE | 'computer-engine' | typeof SHARED_FILE_SYSTEM_ROLE | 'desktop-control'
export type ExtensionState = 'notAvailableHere' | 'notInstalled' | 'installing' | 'updating' | 'installed' | 'failed'

export interface ExtensionItem {
  id: string
  name: string
  description: string
  /** Optional: `{ "<locale>": { name, description } }`; the card shows the app language's entry when there is one. */
  translations: Record<string, { name: string; description: string }> | null
  platforms: string[]
  /** The role this extension fills on a node, from its installed package, else its catalog entry; `null` for none. */
  provides: ExtensionRole | null
  /** autobyteus-736: `routed` for a network provider that uses this computer's own VPN (Your VPN); `null` otherwise. */
  networkKind: 'routed' | null
  state: ExtensionState
  catalogVersion: string | null
  /** `container`: a node in Docker cannot use it (autobyteus-736 Your VPN; autobyteus-770 the Computer Engine). */
  notAvailableReason: 'platform' | 'newerAutoByteus' | 'container' | null
  progress: { message: string; percent: number | null } | null
  installedVersion: string | null
  enabled: boolean | null
  ready: boolean | null
  message: string | null
  /** autobyteus-834: `message` in other languages, `{ "<locale>": text }`. */
  messageTranslations: Record<string, string> | null
  /** What stops when it is turned off; null when nothing does. `{node}` stands for the node's name. */
  turnOffWarning: { text: string; translations: Record<string, string> | null } | null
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
  extensions: ExtensionItem[]
}

/** The name and description the card shows in the app's language (contract §1, DEC-015). */
export const extensionTextOf = (item: Pick<ExtensionItem, 'name' | 'description' | 'translations'>, locale: string) => {
  const translated = item.translations?.[locale]
  return translated ? { ...translated, lang: locale } : { name: item.name, description: item.description, lang: 'en' }
}
