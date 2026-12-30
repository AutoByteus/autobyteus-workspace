import path from "node:path";
import { readAgentDefinitionNode } from "../../agent-definition/providers/agent-definition-node-reader.js";
import type {
  DefinitionFolderReadContext,
  DefinitionFolderReader,
  DefinitionFolderReadResult,
  RegisteredPackageRoot,
} from "../domain/agent-package-definition-types.js";
import { isDefinitionFolderName, listDefinitionFolderNames } from "./definition-folder-presence.js";

/**
 * Shared agent folders: the first registered agent package where the ID is present wins
 * (unchanged agent precedence). Application-package agents are not agent package definitions;
 * the agent service reads them on demand.
 */
export class AgentFolderReader implements DefinitionFolderReader<"agent"> {
  async listFolderIds(roots: readonly RegisteredPackageRoot[]): Promise<readonly string[]> {
    return listDefinitionFolderNames(roots, "agents");
  }

  async readFolder(folderId: string, context: DefinitionFolderReadContext<"agent">): Promise<DefinitionFolderReadResult> {
    if (!isDefinitionFolderName(folderId)) return { status: "absent" };
    for (const root of context.roots) {
      const agentDir = path.join(root.kindDirs.agents, folderId);
      const result = await readAgentDefinitionNode({
        agentDir,
        definitionId: folderId,
        ownership: { ownershipScope: "shared", sourceInfo: { agentDirPath: agentDir } },
      });
      if (result.status === "absent") continue;
      return {
        status: "read",
        location: { packageRoot: root.rootPath, folderDir: agentDir, sourceClass: root.sourceClass },
        root: { kind: "agent", result },
        nested: new Map(),
      };
    }
    return { status: "absent" };
  }
}
