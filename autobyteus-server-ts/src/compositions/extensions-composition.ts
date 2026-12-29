import path from "node:path";
import { isDesktopEmbeddedNode } from "../config/desktop-embedded-node.js";
import { SignedList } from "../distribution/signed-list.js";
import type { SignedListSource } from "../distribution/signed-list-source.js";
import { readExtensionCatalogSource } from "../extensions/catalog/extension-catalog-source.js";
import { readExtensionCatalogEntry, thisPlatform } from "../extensions/domain/extension-description.js";
import type { UserDesktop } from "../extensions/domain/extension-requirements.js";
import { ExtensionPackageInstaller } from "../extensions/packages/extension-package-installer.js";
import {
  ServerPartHost, type ComputersContext, type HostNetworkContext, type OwnNodesContext, type PrivateNetworkAccess,
} from "../extensions/server-parts/server-part-host.js";
import { ExtensionManager } from "../extensions/services/extension-manager.js";
import { userDesktopReader } from "../extensions/services/user-desktop.js";
import { ExtensionLog } from "../extensions/storage/extension-log.js";
import { ExtensionStateStore } from "../extensions/storage/extension-state-store.js";
import { getNodeNetworkService } from "../remote-access/services/node-network-service.js";
import { readHostVpns } from "../remote-access/services/vpn-facts.js";
import { runsInContainer } from "../server-addressing/runs-in-container.js";
import { currentPrivateNetworkContext } from "./private-network-composition.js";

/**
 * Builds the node's Extension Manager with its collaborators (design-spec.md, Dependency Rules). The extensions
 * folder is `<data dir>/extensions` on every node (extension-contract.md §7).
 */
export const composeExtensions = (input: Readonly<{
  dataDir: string;
  platform: string;
  /** The desktop app's own node: `desktop-node` extensions are offered here. */
  isDesktopNode: boolean;
  catalogSource: SignedListSource;
  fetch: typeof fetch;
  /** autobyteus-661: the node's end of the private network, for the extension that provides it. */
  privateNetwork?(): PrivateNetworkAccess;
  /** autobyteus-736: the computer's VPNs, for a routed network provider. */
  hostNetwork?: HostNetworkContext;
  /** autobyteus-834: an extension's calls to itself on the owner's other nodes. */
  ownNodes?(id: string): OwnNodesContext;
  /** autobyteus-834: core's list of file shares; `read` asks the extension what is shared now. */
  sharesChanged?(read: () => Promise<unknown>): Promise<void>;
  /** autobyteus-961: the node's computers, for the extension that provides `computer-engine`. */
  computers?(): ComputersContext;
  /** autobyteus-736: this node runs in a container (an extension that needs the computer's network is not offered). */
  runsInContainer?: boolean;
  /** autobyteus-94: the user's desktop this node sees; required, so a forgotten one does not read as "no desktop". */
  readUserDesktop: () => Promise<UserDesktop | null>;
}>): ExtensionManager => {
  const store = new ExtensionStateStore(path.join(input.dataDir, "extensions"), input.dataDir);
  const log = new ExtensionLog((id) => store.logFile(id));
  return new ExtensionManager({
    catalog: new SignedList({
      url: input.catalogSource.url, publicKeyPem: input.catalogSource.publicKeyPem,
      listField: "extensions", readEntry: readExtensionCatalogEntry, logName: "EXTENSIONS_CATALOG",
    }, input.fetch),
    installer: new ExtensionPackageInstaller(input.fetch),
    host: new ServerPartHost({ platform: input.platform, log: (id, line) => log.append(id, line), privateNetwork: input.privateNetwork,
      hostNetwork: input.hostNetwork, ownNodes: input.ownNodes, sharesChanged: input.sharesChanged, computers: input.computers }),
    store,
    log,
    platform: input.platform,
    isDesktopNode: input.isDesktopNode,
    runsInContainer: input.runsInContainer ?? false,
    readUserDesktop: input.readUserDesktop,
  });
};

/**
 * The running node's Extension Manager: this computer's platform, whether it is the desktop app's own node or runs in a
 * container, the published catalog, the node's end of the private network (autobyteus-516, autobyteus-661), the
 * computer's VPNs (autobyteus-736), the calls to own nodes and the list of file shares (autobyteus-834), the node's
 * computers (autobyteus-961), and the user's desktop it sees (autobyteus-94).
 */
export const composeNodeExtensions = (
  dataDir: string, ownNodes: (id: string) => OwnNodesContext, sharesChanged: (read: () => Promise<unknown>) => Promise<void>,
  computers: () => ComputersContext,
): ExtensionManager => composeExtensions({
  dataDir, platform: thisPlatform(), isDesktopNode: isDesktopEmbeddedNode(), runsInContainer: runsInContainer(), ownNodes, sharesChanged,
  computers,
  catalogSource: readExtensionCatalogSource(), fetch: globalThis.fetch, privateNetwork: currentPrivateNetworkContext,
  hostNetwork: Object.freeze({ vpns: () => readHostVpns(), changed: () => getNodeNetworkService().admissionFactsChanged() }),
  readUserDesktop: userDesktopReader(thisPlatform(), process.env),
});
