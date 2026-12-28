/**
 * The extension contract's description file (`extension.json`, extension-contract.md §1) and the signed catalog's
 * entries (§3): one entry is a description plus `packageUrl` and `sha256`. The reader is tolerant: it requires the
 * fields AutoByteus reads, checks their types and ignores the rest, so a description that grew by an optional field
 * still reads (the contract grows only by optional fields).
 */
import { readDeclaredAgentTools, type DeclaredAgentTool } from "../../declared-agent-tools/declared-agent-tool.js";
import { RELEASE_VERSION } from "../../distribution/release-version.js";
import { errorMessage } from "./extension-error.js";
import { readRequirements, type ExtensionRequirements } from "./extension-requirements.js";

/**
 * The contract versions this AutoByteus supports; an extension that needs another one is "not available here"
 * ("Needs a newer AutoByteus"). Version 2 (autobyteus-736 C-1) is version 1 plus `networkKind` and `needsHostNetwork`
 * and, for a routed network provider, `ctx.hostNetwork`: a routed provider cannot work on an older AutoByteus. Version 3
 * (autobyteus-770 C-1) is version 2 plus the role `computer-engine` as it shipped (`start`'s `hostFolders` the broad
 * roots, no `mountPoint`). Version 4 (autobyteus-808 C-2) is version 3 plus, for `computer-engine`, `start`'s
 * `hostFolders` the folders the node lists, each with `mountPoint`: an AutoByteus at 3 would send the broad roots.
 * Version 5 (autobyteus-834) is version 4 plus the role `shared-file-system`: its `ctx.ownNodes`, `ctx.sharesChanged`,
 * `ctx.shortDir` and `fromOwnNode`, and the status fields `messageTranslations` and `turnOffWarning`. Version 6
 * (autobyteus-945) is version 5 plus, for `private-network`, the description's `ownerRun`, the status fields `needsSetup`
 * and `removeWarning`, `ctx.privateNetwork.host`/`deviceRemoved`, the role's phone actions and the page messages
 * `openPage`/`saveFile`: an owner-run network cannot be made on an older AutoByteus.
 * Version 7 (autobyteus-60) is version 6 plus the role `desktop-control`, `stop`'s `removing` and more program files in
 * `server/`: on an AutoByteus at 6 the extension would be on and no agent would have its tools.
 * Version 8 is version 7 without that role, plus `needsThisComputer`, `agentTools` with the server part's `agentTools`
 * handlers of the same names, and `skills/<name>/SKILL.md` in the package: an agent with the extension ticked gets its
 * tools and skills, which an AutoByteus at 7 would not give.
 * Version 9 (autobyteus-951) is version 8 plus, for `private-network`, `ctx.privateNetwork.phoneAdded`/`connectedPhones`,
 * the phones' `state` in the role action `phones` and the first page message's `open`: the page of an owner-run network
 * adds its phones itself, which it cannot on an older AutoByteus.
 * Version 10 (autobyteus-961) is version 9 plus, for `computer-engine`, `ctx.computers`: the engine gives agents the
 * computer tools itself, and on an AutoByteus at 9 it would be on while each of them failed.
 */
export const SUPPORTED_CONTRACT_VERSIONS: readonly number[] = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
export const isSupportedContractVersion = (version: number): boolean => SUPPORTED_CONTRACT_VERSIONS.includes(version);

/** `desktop-node`: only the desktop app's own node (used by every window); `every-node`: any node. */
export type ExtensionOfferedOn = "desktop-node" | "every-node";

/**
 * Optional (autobyteus-661, contract §1 `provides`): a role the node itself uses. At most one extension that is on may
 * provide a role on a node; an unknown value reads as none (the contract grows by optional fields). `computer-engine`
 * (autobyteus-770 C-2; contract version 4 and later, autobyteus-808 C-2): the engine agents' computers run in.
 * `shared-file-system` (autobyteus-834; contract version 5): one computer's folder, used at the same path on the others.
 */
export type ExtensionRole = "private-network" | "computer-engine" | "shared-file-system";
const EXTENSION_ROLES: readonly ExtensionRole[] = ["private-network", "computer-engine", "shared-file-system"];
/** The contract version each role needs; a description below it provides none. */
const ROLE_CONTRACT_VERSION: Readonly<Record<ExtensionRole, number>> =
  { "private-network": 1, "computer-engine": 4, "shared-file-system": 5 };
const OWNER_RUN_CONTRACT_VERSION = 6;
/** The first contract version with `needsThisComputer`, `agentTools` and `skills/`; below it they read as absent. */
const AGENT_KIT_CONTRACT_VERSION = 8;

/**
 * Optional, contract version 2 (autobyteus-736 C-1), only with `provides: "private-network"`: `routed` is a provider that
 * uses the computer's own VPN (no machine list, no relay, no caller identity: admission by range, discovery by asking
 * addresses). Absent (`null`) is the overlay kind, as Tailscale.
 */
export type ExtensionNetworkKind = "routed";

/** Optional (DEC-015): the card's name and description per app language, e.g. `{ "zh-CN": { name, description } }`. */
export type ExtensionTranslations = Readonly<Record<string, Readonly<{ name: string; description: string }>>>;

export type ExtensionDescription = Readonly<{
  id: string;
  name: string;
  description: string;
  version: string;
  contractVersion: number;
  offeredOn: ExtensionOfferedOn;
  platforms: readonly string[];
  translations: ExtensionTranslations | null;
  provides: ExtensionRole | null;
  networkKind: ExtensionNetworkKind | null;
  /** Optional, contract version 2: it needs the computer's own network interfaces, so a node in a container cannot use it. */
  needsHostNetwork: boolean;
  /**
   * Optional, contract version 6 (autobyteus-945), only with `provides: "private-network"`: the owner makes this network
   * in the extension's own settings, so it is turned on before it is set up.
   */
  ownerRun: boolean;
  /**
   * Optional, contract version 8: it needs the computer itself (its desktop, its devices), so a node in a container
   * cannot use it.
   */
  needsThisComputer: boolean;
  /** Optional, contract version 8: the tools an agent with this extension ticked gets; empty when it declares none. */
  agentTools: readonly DeclaredAgentTool[];
  /** Optional, read at every contract version: what the computer must have beyond `platforms`; `null` when absent. */
  requires: ExtensionRequirements | null;
}>;

export type ExtensionCatalogEntry = ExtensionDescription & Readonly<{ packageUrl: string; sha256: string }>;

export class ExtensionDescriptionError extends Error {}

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHA256 = /^[0-9a-f]{64}$/;

/** An extension id: lowercase letters and digits with single dashes (it names folders and route segments). */
export const isExtensionId = (value: string): boolean => ID.test(value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Keeps the locales whose entry has a string name and description; anything else in the map is ignored. */
const readTranslations = (value: unknown): ExtensionTranslations | null => {
  if (!isRecord(value)) return null;
  const entries = Object.entries(value).filter(([, text]) =>
    isRecord(text) && typeof text.name === "string" && typeof text.description === "string");
  if (!entries.length) return null;
  return Object.fromEntries(entries.map(([locale, text]) => {
    const { name, description } = text as { name: string; description: string };
    return [locale, { name, description }];
  }));
};

/**
 * Whether this AutoByteus gives agents what this extension brings: contract 8 or later, of a version it supports. Of a
 * version it does not support the tools are not even parsed: their form may have grown.
 */
export const bringsAgentKit = (description: Pick<ExtensionDescription, "contractVersion">): boolean =>
  description.contractVersion >= AGENT_KIT_CONTRACT_VERSION && isSupportedContractVersion(description.contractVersion);

/**
 * The extension contract's own form of a tool (docs/modules/extensions.md, part 1). The three fields it knows are picked
 * first, so a tool that grew by an optional field still reads; inside `inputSchema` nothing unknown is accepted.
 */
const readAgentTools = (value: unknown): readonly DeclaredAgentTool[] => {
  try {
    return readDeclaredAgentTools(Array.isArray(value)
      ? value.map((tool) => isRecord(tool)
        ? { name: tool.name, description: tool.description, inputSchema: tool.inputSchema } : tool)
      : value);
  } catch (error) {
    throw new ExtensionDescriptionError(`its agentTools is invalid: ${errorMessage(error)}`);
  }
};

export const readExtensionDescription = (value: unknown): ExtensionDescription => {
  if (!isRecord(value)) throw new ExtensionDescriptionError("the description is not a JSON object");
  const problem = (field: string) => new ExtensionDescriptionError(`its ${field} is missing or invalid`);
  if (typeof value.id !== "string" || !ID.test(value.id)) throw problem("id");
  if (typeof value.name !== "string" || !value.name.trim()) throw problem("name");
  if (typeof value.description !== "string") throw problem("description");
  if (typeof value.version !== "string" || !RELEASE_VERSION.test(value.version)) throw problem("version");
  if (!Number.isInteger(value.contractVersion)) throw problem("contractVersion");
  if (value.offeredOn !== "desktop-node" && value.offeredOn !== "every-node") throw problem("offeredOn");
  if (!Array.isArray(value.platforms) || !value.platforms.every((platform) => typeof platform === "string")) {
    throw problem("platforms");
  }
  const role = EXTENSION_ROLES.includes(value.provides as ExtensionRole) ? value.provides as ExtensionRole : null;
  const provides = role && (value.contractVersion as number) >= ROLE_CONTRACT_VERSION[role] ? role : null;
  const contractVersion = value.contractVersion as number;
  return {
    id: value.id,
    name: value.name,
    description: value.description,
    version: value.version,
    contractVersion: value.contractVersion as number,
    offeredOn: value.offeredOn,
    platforms: [...value.platforms] as string[],
    translations: readTranslations(value.translations),
    provides,
    networkKind: provides === "private-network" && value.networkKind === "routed" ? "routed" : null,
    needsHostNetwork: value.needsHostNetwork === true,
    ownerRun: provides === "private-network" && contractVersion >= OWNER_RUN_CONTRACT_VERSION && value.ownerRun === true,
    needsThisComputer: contractVersion >= AGENT_KIT_CONTRACT_VERSION && value.needsThisComputer === true,
    agentTools: bringsAgentKit({ contractVersion }) ? readAgentTools(value.agentTools) : [],
    requires: readRequirements(value.requires),
  };
};

export const readExtensionCatalogEntry = (value: unknown): ExtensionCatalogEntry => {
  const description = readExtensionDescription(value);
  const entry = value as Record<string, unknown>;
  if (typeof entry.packageUrl !== "string" || !/^https?:\/\//.test(entry.packageUrl)) {
    throw new ExtensionDescriptionError("its packageUrl is missing or invalid");
  }
  if (typeof entry.sha256 !== "string" || !SHA256.test(entry.sha256)) {
    throw new ExtensionDescriptionError("its sha256 is missing or invalid");
  }
  return { ...description, packageUrl: entry.packageUrl, sha256: entry.sha256 };
};

/** The package's `extension.json` must equal its catalog entry without `packageUrl` and `sha256` (contract §3). */
export const describesSameExtension = (packaged: ExtensionDescription, entry: ExtensionCatalogEntry): boolean => {
  const canonical = (description: ExtensionDescription) => JSON.stringify([
    description.id, description.name, description.description, description.version, description.contractVersion,
    description.offeredOn, description.platforms, description.provides, description.networkKind, description.needsHostNetwork,
    description.ownerRun, description.needsThisComputer, description.agentTools, description.requires,
    Object.entries(description.translations ?? {}).sort(([a], [b]) => a.localeCompare(b))
      .map(([locale, text]) => [locale, text.name, text.description]),
  ]);
  return canonical(packaged) === canonical(entry);
};

/** This computer as the contract's `platforms` names it: `<os>-<cpu>`, e.g. `darwin-arm64`. */
export const thisPlatform = (): string => `${process.platform}-${process.arch}`;
