import type { SignedListStatus } from "../../distribution/signed-list.js";
import type { ExtensionDescription, ExtensionNetworkKind, ExtensionRole, ExtensionTranslations } from "./extension-description.js";
import type { DesktopRequirement, UserDesktop } from "./extension-requirements.js";

/**
 * What a node answers about its extensions (extension-contract.md §6; the exact payload is design-spec.md, Data
 * Contract). One item per extension offered on this node, plus every installed one. Each field is set only in the
 * states the contract table names and is `null` otherwise.
 */

export type ExtensionState = "notAvailableHere" | "notInstalled" | "installing" | "updating" | "installed" | "failed";

/**
 * `container` (autobyteus-736 C-5): the extension needs the computer's own network, and this node runs in a container.
 * `desktop` (autobyteus-94): it needs a desktop, and the node does not see one of those here.
 */
export type ExtensionNotAvailableReason = "platform" | "newerAutoByteus" | "container" | "desktop";

export type ExtensionUpdate = "available" | "needsNewerAutoByteus" | "none";

/** Install or update progress, as the extension's `ctx.progress` reports it: a percent only when it knows one. */
export type ExtensionProgress = Readonly<{ message: string; percent: number | null }>;

/** A text of a part's `status()` in other languages: `{ "<locale>": text }` (contract 5). */
export type ExtensionTextTranslations = Readonly<Record<string, string>>;

/** What stops when the extension is turned off (contract 5) or removed (contract 6); `{node}` stands for the node's name. */
export type ExtensionTurnOffWarning = Readonly<{ text: string; translations: ExtensionTextTranslations | null }>;

/** This extension's last failed Update (autobyteus-808 C-J): the version it tried, and the error's own text. */
export type ExtensionUpdateFailure = Readonly<{ version: string; message: string }>;

export type ExtensionItem = Readonly<{
  id: string;
  /** From the installed package, else the catalog entry. */
  name: string;
  description: string;
  translations: ExtensionTranslations | null;
  platforms: readonly string[];
  /** The role this extension fills on a node: from the installed package, else the catalog entry; `null` for none. */
  provides: ExtensionRole | null;
  /** A network provider's kind (autobyteus-736): `routed` (uses the computer's own VPN), else `null` (overlay, or no role). */
  networkKind: ExtensionNetworkKind | null;
  /** A network the owner makes in the extension's settings (contract 6). */
  ownerRun: boolean;
  /** The names of the tools an agent with this extension ticked gets; the installed package's, else the catalog entry's. */
  agentTools: readonly string[];
  /** The names of the skills it gets; only an installed package tells them. */
  agentSkills: readonly string[];
  /** The desktops it says it needs: from the installed package, else the catalog entry; empty when it names none. */
  requiredDesktops: readonly DesktopRequirement[];
  state: ExtensionState;
  /** The catalog's version; `null` when no verified catalog lists the extension. */
  catalogVersion: string | null;
  /** Only in `notAvailableHere`. */
  notAvailableReason: ExtensionNotAvailableReason | null;
  /** Only in `installing` and `updating`. */
  progress: ExtensionProgress | null;
  /** In `installed` and `updating`, and in `failed` when the package is readable. */
  installedVersion: string | null;
  /** `state.json` (installed, and failed with a package). */
  enabled: boolean | null;
  /** From the server part's `status()` (installed only). */
  ready: boolean | null;
  /** "Update to x failed: …", else "Could not start: …", else `status().message` (installed only). */
  message: string | null;
  /** `message` in other languages, when it is the server part's own (contract 5). */
  messageTranslations: ExtensionTextTranslations | null;
  /** The server part's warning for turning it off; `null` when nothing stops. */
  turnOffWarning: ExtensionTurnOffWarning | null;
  /** The network is not set up yet (contract 6, installed only). */
  needsSetup: boolean;
  /** The server part's warning for removing it, instead of the general one (contract 6). */
  removeWarning: ExtensionTurnOffWarning | null;
  /** The last failed Update, until an Update starts or the extension is removed (installed only; C-J). */
  updateFailure: ExtensionUpdateFailure | null;
  /** The server part's `start()` is running now. */
  starting: boolean;
  /** Installed only. */
  update: ExtensionUpdate | null;
  /** Why the extension is `failed`. */
  failureMessage: string | null;
}>;

/** The one rule of "this extension can be used now": installed, turned on and ready. */
export const isExtensionReady = (item: ExtensionItem): boolean =>
  item.state === "installed" && item.enabled === true && item.ready === true;

export type ExtensionList = Readonly<{
  catalog: SignedListStatus;
  /** This node's `<os>-<cpu>`: the card names it when an extension has no build for it. */
  platform: string;
  /** The user's desktop this node sees (autobyteus-94); `null` when it sees none. */
  userDesktop: UserDesktop | null;
  extensions: readonly ExtensionItem[];
}>;

/**
 * An item before anything is known about its state: what it is (from the installed package, else the catalog entry) and
 * every state field empty. The manager fills in what its state names.
 */
export const blankExtensionItem = (id: string, shown: ExtensionDescription | null, versions: Readonly<{
  catalog: string | null; installed: string | null;
}>): Omit<ExtensionItem, "state"> => ({
  id,
  name: shown?.name ?? id,
  description: shown?.description ?? "",
  translations: shown?.translations ?? null,
  platforms: shown?.platforms ?? [],
  provides: shown?.provides ?? null,
  networkKind: shown?.networkKind ?? null,
  ownerRun: shown?.ownerRun ?? false,
  agentTools: shown?.agentTools.map((tool) => tool.name) ?? [],
  agentSkills: [],
  requiredDesktops: shown?.requires?.desktops ?? [],
  catalogVersion: versions.catalog,
  notAvailableReason: null,
  progress: null,
  installedVersion: versions.installed,
  enabled: null,
  ready: null,
  message: null,
  messageTranslations: null,
  turnOffWarning: null,
  needsSetup: false,
  removeWarning: null,
  updateFailure: null,
  starting: false,
  update: null,
  failureMessage: null,
});
