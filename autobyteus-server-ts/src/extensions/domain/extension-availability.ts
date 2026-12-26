import { isSupportedContractVersion, type ExtensionCatalogEntry, type ExtensionRole } from "./extension-description.js";
import type { ExtensionNotAvailableReason } from "./extension-item.js";
import { desktopRequirementText, unmetRequirement, type UserDesktop } from "./extension-requirements.js";

/**
 * What availability reads of the node it runs on: this computer's `<os>-<cpu>`, whether the node runs in a container and
 * the user's desktop it sees.
 */
export type ExtensionHost = Readonly<{ platform: string; runsInContainer: boolean; userDesktop: UserDesktop | null }>;

/**
 * The roles that need this computer itself: the Computer Engine runs a virtual machine here (autobyteus-770) and the
 * Shared File System mounts folders here (autobyteus-834).
 */
const ROLES_NEEDING_THIS_COMPUTER: readonly ExtensionRole[] = ["computer-engine", "shared-file-system"];

/**
 * The availability rule's local part (autobyteus-770 C-1): `container` when the role needs this computer itself and the
 * node runs in a container, where no virtual machine can run and nothing can be mounted. Decided from the node alone.
 */
export const roleUnavailableReason = (role: ExtensionRole | null, host: Pick<ExtensionHost, "runsInContainer">): "container" | null =>
  role !== null && host.runsInContainer && ROLES_NEEDING_THIS_COMPUTER.includes(role) ? "container" : null;

/**
 * The one availability rule of a catalog entry on this node (autobyteus-770, design Overlap Check), in this order: a
 * contract this AutoByteus does not support (`newerAutoByteus`), a node in a container where the extension needs the
 * computer's own network or the computer itself, or its role does (`container`), no build for this platform (`platform`),
 * then what it `requires` of the computer (autobyteus-94): a requirement this AutoByteus does not know
 * (`newerAutoByteus`), another desktop than the one here (`desktop`).
 */
export const unavailableReason = (entry: ExtensionCatalogEntry, host: ExtensionHost): ExtensionNotAvailableReason | null => {
  if (!isSupportedContractVersion(entry.contractVersion)) return "newerAutoByteus";
  if (((entry.needsHostNetwork || entry.needsThisComputer) && host.runsInContainer) || roleUnavailableReason(entry.provides, host)) {
    return "container";
  }
  if (!entry.platforms.includes(host.platform)) return "platform";
  return entry.requires && unmetRequirement(entry.requires, host);
};

/** The refusal text of Install and Update for each reason the availability rule gives. */
const NOT_AVAILABLE_TEXT: Readonly<Record<ExtensionNotAvailableReason, (entry: ExtensionCatalogEntry, host: ExtensionHost) => string>> = {
  newerAutoByteus: (entry) => `${entry.name} ${entry.version} needs a newer AutoByteus.`,
  container: (entry) => `${entry.name} works for AutoByteus running directly on a computer, not in a container.`,
  platform: (entry, host) => `${entry.name} is not available on ${host.platform}.`,
  desktop: (entry, host) => `${entry.name} ${desktopRequirementText(entry.requires!, host.userDesktop)}`,
};

export const notAvailableText = (reason: ExtensionNotAvailableReason, entry: ExtensionCatalogEntry, host: ExtensionHost): string =>
  NOT_AVAILABLE_TEXT[reason](entry, host);
