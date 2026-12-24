import { ExtensionError } from "../extensions/domain/extension-error.js";
import type { ExtensionRole } from "../extensions/domain/extension-description.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import { bindProcessFileShares, FileShares, type SharesCall } from "../file-shares/file-shares.js";
import type { WorkspaceManager } from "../workspaces/workspace-manager.js";

const ROLE: ExtensionRole = "shared-file-system";

type ShareProviders = Pick<ExtensionManager, "enabledProvider" | "installedProvider" | "callAction" | "onRemoved">;

/** The `shared-file-system` role's `shares` action, at each use: the extension that is on and provides the role. */
const askShares = async (extensions: ShareProviders): Promise<SharesCall> => {
  const id = await extensions.enabledProvider(ROLE);
  if (!id) return { unavailable: await extensions.installedProvider(ROLE) ? "off" : "notInstalled" };
  try {
    return { answer: await extensions.callAction(id, "shares", { json: {}, bytes: null }) };
  } catch (error) {
    const code = error instanceof ExtensionError ? error.code : null;
    return { unavailable: code === "EXTENSION_BUSY" ? "updating" : code === "EXTENSION_OFF" ? "off"
      : code === "EXTENSION_NOT_INSTALLED" ? "notInstalled" : "noAnswer" };
  }
};

/**
 * A host's file shares (autobyteus-834), given once, before it listens: the process's `FileShares`, the check of a run's
 * folder for the workspace manager, and the end of the shares when the extension is removed. `extensions` is null on a
 * host without extensions: it has no shares.
 */
export const composeFileShares = (input: Readonly<{
  extensions: ShareProviders | null;
  ownNodeId(): Promise<string>;
  workspaces: Pick<WorkspaceManager, "useRunFolderCheck">;
  dataDir: string;
}>): FileShares => {
  const { extensions } = input;
  const shares = new FileShares({
    shares: async () => extensions ? askShares(extensions) : { unavailable: "notInstalled" },
    ownNodeId: input.ownNodeId,
    dataDir: input.dataDir,
  });
  bindProcessFileShares(shares);
  input.workspaces.useRunFolderCheck({ unavailable: (folder) => shares.unavailable(folder) });
  extensions?.onRemoved(({ description }) => {
    if (description.provides !== ROLE) return;
    void shares.removed().catch((error: unknown) =>
      console.warn(`The file shares were not ended: ${error instanceof Error ? error.message : String(error)}`));
  });
  return shares;
};
