import { isSupportedContractVersion, type ExtensionCatalogEntry, type ExtensionRole } from "./extension-description.js";
import type { ExtensionNotAvailableReason } from "./extension-item.js";

/** What availability reads of the node it runs on: this computer's `<os>-<cpu>` and whether the node runs in a container. */
export type ExtensionHost = Readonly<{ platform: string; runsInContainer: boolean }>;

/**
 * The roles that need this computer itself: the Computer Engine runs a virtual machine here (autobyteus-770), the Shared
 * File System mounts folders here (autobyteus-834), and Desktop Control uses the desktop of the user signed in here
 * (autobyteus-60).
 */
const ROLES_NEEDING_THIS_COMPUTER: readonly ExtensionRole[] = ["computer-engine", "shared-file-system", "desktop-control"];

/**
 * The availability rule's local part (autobyteus-770 C-1): `container` when the role needs this computer itself and the
 * node runs in a container, where no virtual machine can run, nothing can be mounted and there is no desktop. Decided
 * from the node alone.
 */
export const roleUnavailableReason = (role: ExtensionRole | null, host: Pick<ExtensionHost, "runsInContainer">): "container" | null =>
  role !== null && host.runsInContainer && ROLES_NEEDING_THIS_COMPUTER.includes(role) ? "container" : null;

/**
 * The one availability rule of a catalog entry on this node (autobyteus-770, design Overlap Check), in this order: a
 * contract this AutoByteus does not support (`newerAutoByteus`), a node in a container where the extension needs the
 * computer's own network or its role needs this computer (`container`), no build for this platform (`platform`).
 */
export const unavailableReason = (entry: ExtensionCatalogEntry, host: ExtensionHost): ExtensionNotAvailableReason | null => {
  if (!isSupportedContractVersion(entry.contractVersion)) return "newerAutoByteus";
  if ((entry.needsHostNetwork && host.runsInContainer) || roleUnavailableReason(entry.provides, host)) return "container";
  if (!entry.platforms.includes(host.platform)) return "platform";
  return null;
};

/** The refusal text of Install and Update for each reason the availability rule gives. */
const NOT_AVAILABLE_TEXT: Readonly<Record<ExtensionNotAvailableReason, (entry: ExtensionCatalogEntry, platform: string) => string>> = {
  newerAutoByteus: (entry) => `${entry.name} ${entry.version} needs a newer AutoByteus.`,
  container: (entry) => `${entry.name} works for AutoByteus running directly on a computer, not in a container.`,
  platform: (entry, platform) => `${entry.name} is not available on ${platform}.`,
};

export const notAvailableText = (reason: ExtensionNotAvailableReason, entry: ExtensionCatalogEntry, platform: string): string =>
  NOT_AVAILABLE_TEXT[reason](entry, platform);
