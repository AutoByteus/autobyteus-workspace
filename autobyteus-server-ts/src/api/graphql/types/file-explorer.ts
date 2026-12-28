import path from "node:path";
import { GraphQLError } from "graphql";
import { Arg, Ctx, Mutation, Query, Resolver } from "type-graphql";
import { getWorkspaceManager } from "../../../workspaces/workspace-manager.js";
import type { FileSystemWorkspace } from "../../../workspaces/filesystem-workspace.js";
import { WorkspaceAccessError } from "../../../workspaces/workspace-access-error.js";
import { serializeChangeEvent } from "../../../file-explorer/file-system-changes.js";
import {
  isClosedToPhone, NODE_FILE_CLOSED_TO_PHONE, NODE_FILE_CLOSED_TO_PHONE_MESSAGE,
} from "../../../node-files/phone-file-access.js";
import type { GraphqlRequestContext } from "../graphql-request-context.js";

const logger = {
  error: (...args: unknown[]) => console.error(...args),
};

const jsonError = (message: string): string => JSON.stringify({ error: message });

/**
 * A file the node does not give (autobyteus-579): `fileContent` answers exact text, so a refusal is a GraphQL error with its
 * code in `extensions.code`, never text a viewer would show as the file.
 */
const fileContentRefusal = (message: string, code: string): GraphQLError => new GraphQLError(message, { extensions: { code } });

const isPhone = (context: GraphqlRequestContext | undefined): boolean => context?.clientIdentity?.kind === "phone";

/**
 * Whether a phone may not read this workspace path (NAS-96). The path is normalized as the file explorer normalizes it,
 * so the path checked is the path read; one the workspace refuses throws its refusal.
 */
const isClosedWorkspacePath = async (workspace: FileSystemWorkspace, relativePath: string): Promise<boolean> =>
  isClosedToPhone(await workspace.resolveReadablePath(path.normalize(relativePath || ".").replace(/^[\\/]+/, "")));

const toMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};

@Resolver()
export class FileExplorerResolver {
  private get workspaceManager() {
    return getWorkspaceManager();
  }

  private async resolveWorkspace(workspaceId: string): Promise<FileSystemWorkspace | null> {
    try {
      return await this.workspaceManager.getOrCreateWorkspace(workspaceId);
    } catch {
      return null;
    }
  }

  /** For a write: refused `WORKSPACE_READ_ONLY` before the file explorer or any file is touched. */
  private async resolveWritableWorkspace(workspaceId: string): Promise<FileSystemWorkspace> {
    const workspace = await this.resolveWorkspace(workspaceId);
    if (!workspace) {
      throw new Error("Workspace not found");
    }
    workspace.assertWritable();
    return workspace;
  }

  @Query(() => String)
  async fileContent(
    @Arg("workspaceId", () => String) workspaceId: string,
    @Arg("filePath", () => String) filePath: string,
    @Ctx() context?: GraphqlRequestContext,
  ): Promise<string> {
    const workspace = await this.resolveWorkspace(workspaceId);
    if (!workspace) {
      throw fileContentRefusal("Workspace not found", "WORKSPACE_NOT_FOUND");
    }

    const lease = await workspace.acquireFileExplorer("graphql-file-content");
    try {
      if (isPhone(context) && await isClosedWorkspacePath(workspace, filePath)) {
        throw fileContentRefusal(NODE_FILE_CLOSED_TO_PHONE_MESSAGE, NODE_FILE_CLOSED_TO_PHONE);
      }
      return await lease.fileExplorer.readFileContent(filePath);
    } catch (error) {
      if (error instanceof GraphQLError) throw error;
      const message = toMessage(error);
      const lower = message.toLowerCase();
      if (error instanceof WorkspaceAccessError) throw fileContentRefusal(message, error.code);
      if (lower.includes("file not found")) throw fileContentRefusal(message, "FILE_NOT_FOUND");
      if (lower.includes("access denied")) throw fileContentRefusal(message, "WORKSPACE_ACCESS_REFUSED");
      if (lower.includes("permission")) throw fileContentRefusal(message, "FILE_PERMISSION_DENIED");

      logger.error(`Error reading file content: ${message}`);
      throw fileContentRefusal("An unexpected error occurred while reading the file", "FILE_READ_FAILED");
    } finally {
      await lease.release();
    }
  }

  @Query(() => [String])
  async searchFiles(
    @Arg("workspaceId", () => String) workspaceId: string,
    @Arg("query", () => String) query: string,
    @Ctx() context?: GraphqlRequestContext,
  ): Promise<string[]> {
    const workspace = await this.resolveWorkspace(workspaceId);
    if (!workspace) {
      return [];
    }

    const lease = await workspace.acquireFileExplorer("graphql-search");
    try {
      const found = await lease.fileExplorer.searchFiles(query, context?.requestAbortSignal);
      return isPhone(context) ? found.filter((file) => !isClosedToPhone(workspace.getAbsolutePath(file))) : found;
    } catch (error) {
      logger.error(`Error searching files: ${toMessage(error)}`);
      return [];
    } finally {
      await lease.release();
    }
  }

  @Query(() => String)
  async folderChildren(
    @Arg("workspaceId", () => String) workspaceId: string,
    @Arg("folderPath", () => String) folderPath: string,
    @Ctx() context?: GraphqlRequestContext,
  ): Promise<string> {
    const workspace = await this.resolveWorkspace(workspaceId);
    if (!workspace) {
      return jsonError("Workspace not found");
    }

    const lease = await workspace.acquireFileExplorer("graphql-folder-children");
    try {
      if (isPhone(context) && await isClosedWorkspacePath(workspace, folderPath)) return jsonError(NODE_FILE_CLOSED_TO_PHONE_MESSAGE);
      const folderNode = await lease.fileExplorer.loadFolderChildren(folderPath);
      return JSON.stringify(folderNode.toShallowDict(1));
    } catch (error) {
      const message = toMessage(error);
      if (
        error instanceof WorkspaceAccessError ||
        message.includes("Folder not found") ||
        message.includes("Path is a file") ||
        message.includes("Path is not a folder") ||
        message.includes("Access denied")
      ) {
        return jsonError(message);
      }

      logger.error(`Error fetching folder children: ${message}`);
      return jsonError("An unexpected error occurred while fetching folder children");
    } finally {
      await lease.release();
    }
  }

  @Mutation(() => String)
  async writeFileContent(
    @Arg("workspaceId", () => String) workspaceId: string,
    @Arg("filePath", () => String) filePath: string,
    @Arg("content", () => String) content: string,
  ): Promise<string> {
    const workspace = await this.resolveWritableWorkspace(workspaceId);

    const lease = await workspace.acquireFileExplorer("graphql-write-file");
    try {
      const changeEvent = await lease.fileExplorer.writeFileContent(filePath, content);
      return serializeChangeEvent(changeEvent);
    } finally {
      await lease.release();
    }
  }

  @Mutation(() => String)
  async deleteFileOrFolder(
    @Arg("workspaceId", () => String) workspaceId: string,
    @Arg("path", () => String) targetPath: string,
  ): Promise<string> {
    const workspace = await this.resolveWritableWorkspace(workspaceId);

    const lease = await workspace.acquireFileExplorer("graphql-delete-file");
    try {
      const changeEvent = await lease.fileExplorer.removeFileOrFolder(targetPath);
      return serializeChangeEvent(changeEvent);
    } finally {
      await lease.release();
    }
  }

  @Mutation(() => String)
  async moveFileOrFolder(
    @Arg("workspaceId", () => String) workspaceId: string,
    @Arg("sourcePath", () => String) sourcePath: string,
    @Arg("destinationPath", () => String) destinationPath: string,
  ): Promise<string> {
    const workspace = await this.resolveWritableWorkspace(workspaceId);

    const lease = await workspace.acquireFileExplorer("graphql-move-file");
    try {
      const changeEvent = await lease.fileExplorer.moveFileOrFolder(sourcePath, destinationPath);
      return serializeChangeEvent(changeEvent);
    } finally {
      await lease.release();
    }
  }

  @Mutation(() => String)
  async renameFileOrFolder(
    @Arg("workspaceId", () => String) workspaceId: string,
    @Arg("targetPath", () => String) targetPath: string,
    @Arg("newName", () => String) newName: string,
  ): Promise<string> {
    const workspace = await this.resolveWritableWorkspace(workspaceId);

    const lease = await workspace.acquireFileExplorer("graphql-rename-file");
    try {
      const changeEvent = await lease.fileExplorer.renameFileOrFolder(targetPath, newName);
      return serializeChangeEvent(changeEvent);
    } finally {
      await lease.release();
    }
  }

  @Mutation(() => String)
  async createFileOrFolder(
    @Arg("workspaceId", () => String) workspaceId: string,
    @Arg("path", () => String) targetPath: string,
    @Arg("isFile", () => Boolean) isFile: boolean,
  ): Promise<string> {
    const workspace = await this.resolveWritableWorkspace(workspaceId);

    const lease = await workspace.acquireFileExplorer("graphql-create-file");
    try {
      const changeEvent = await lease.fileExplorer.addFileOrFolder(targetPath, isFile);
      return serializeChangeEvent(changeEvent);
    } finally {
      await lease.release();
    }
  }
}
