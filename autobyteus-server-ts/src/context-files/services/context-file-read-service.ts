import { assertContainedContextFile, ContextFilePathUnavailableError } from "./context-file-path-validation.js";
import fs from "node:fs/promises";
import type {
  ContextFileDraftOwnerDescriptor,
  ContextFileFinalOwnerDescriptor,
} from "../domain/context-file-owner-types.js";
import { assertStoredFilename } from "../domain/context-file-owner-types.js";
import { ContextFileLayout } from "../store/context-file-layout.js";
import { ContextFileDraftCleanupService } from "./context-file-draft-cleanup-service.js";
import { ContextFileOwnerResolver } from "./context-file-owner-resolver.js";

export class ContextFileReadService {
  constructor(
    private readonly layout: ContextFileLayout,
    private readonly cleanupService: ContextFileDraftCleanupService,
    private readonly ownerResolver: ContextFileOwnerResolver,
  ) {
    if (!layout || !cleanupService || !ownerResolver ||
        typeof ownerResolver.resolveFinalOwner !== "function") {
      throw new Error("ContextFileReadService requires layout, cleanup, and owner resolver dependencies.");
    }
  }

  async getDraftFilePath(
    owner: ContextFileDraftOwnerDescriptor,
    storedFilename: string,
  ): Promise<string | null> {
    await this.ownerResolver.validateDraftOwner(owner);
    await this.cleanupService.cleanupExpiredDrafts();
    return this.resolveExistingFilePath(this.layout.getDraftFilePath(owner, storedFilename));
  }

  async getFinalFilePath(
    owner: ContextFileFinalOwnerDescriptor,
    storedFilename: string,
  ): Promise<string | null> {
    await this.cleanupService.cleanupExpiredDrafts();
    const resolvedOwner = await this.ownerResolver.resolveFinalOwner(owner);
    const filePath = this.layout.getFinalFilePath(resolvedOwner, storedFilename);
    const homeDir = this.layout.memoryHomeDirOf(filePath);
    if (homeDir === null) return null;
    try {
      await assertContainedContextFile(homeDir, filePath);
      return filePath;
    } catch (error) {
      if (error instanceof ContextFilePathUnavailableError || (error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async deleteDraftFile(
    owner: ContextFileDraftOwnerDescriptor,
    storedFilename: string,
  ): Promise<boolean> {
    await this.ownerResolver.validateDraftOwner(owner);
    await this.cleanupService.cleanupExpiredDrafts();
    const draftFilePath = this.layout.getDraftFilePath(owner, assertStoredFilename(storedFilename));

    try {
      await fs.unlink(draftFilePath);
      await this.cleanupService.pruneDraftOwnerDirectories(owner);
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        await this.cleanupService.pruneDraftOwnerDirectories(owner);
        return false;
      }
      throw error;
    }
  }

  private async resolveExistingFilePath(filePath: string): Promise<string | null> {
    try {
      const stat = await fs.stat(filePath);
      return stat.isFile() ? filePath : null;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return null;
      }
      throw error;
    }
  }
}
