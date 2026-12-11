import { isSupportedContractVersion, type ExtensionCatalogEntry, type ExtensionRole } from "./extension-description.js";
import type { ExtensionNotAvailableReason } from "./extension-item.js";

/** What availability reads of the node it runs on: this computer's `<os>-<cpu>` and whether the node runs in a container. */
export type ExtensionHost = Readonly<{ platform: string; runsInContainer: boolean }>;

/** The roles that need this computer itself (autobyteus-770): the Computer Engine runs a virtual machine here. */
const ROLES_NEEDING_THIS_COMPUTER: readonly ExtensionRole[] = ["computer-engine"];

/**
 * The availability rule's local part (autobyteus-770 C-1): `container` when the role needs this computer itself and the
 * node runs in a container, where no virtual machine can run. Decided from the node alone, no catalog needed.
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
