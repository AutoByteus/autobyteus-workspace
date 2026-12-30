import fs from "node:fs";
import path from "node:path";
import { extension as mimeExtension, lookup as lookupMime } from "mime-types";
import { downloadFileFromUrl } from "../utils/download-utils.js";
import { appConfigProvider } from "../config/app-config-provider.js";

const logger = {
  info: (...args: unknown[]) => console.info(...args),
  warn: (...args: unknown[]) => console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
  debug: (...args: unknown[]) => console.debug(...args),
};

type AppConfigLike = {
  getAppDataDir(): string;
};

export class InvalidMediaCategoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidMediaCategoryError";
  }
}

export class InvalidMediaPathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidMediaPathError";
  }
}

export class MediaFileNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaFileNotFoundError";
  }
}

export class MediaStorageService {
  private static instance: MediaStorageService | null = null;

  static getInstance(): MediaStorageService {
    if (!MediaStorageService.instance) {
      MediaStorageService.instance = new MediaStorageService();
    }
    return MediaStorageService.instance;
  }

  private mediaRoot: string;
  private imagesDir: string;
  private audioDir: string;
  private videoDir: string;
  private documentsDir: string;
  private othersDir: string;
  private ingestedContextDir: string;
  private categoryMap: Record<string, string>;

  constructor(config: AppConfigLike = appConfigProvider.config) {
    this.mediaRoot = path.join(config.getAppDataDir(), "media");
    this.imagesDir = path.join(this.mediaRoot, "images");
    this.audioDir = path.join(this.mediaRoot, "audio");
    this.videoDir = path.join(this.mediaRoot, "video");
    this.documentsDir = path.join(this.mediaRoot, "documents");
    this.othersDir = path.join(this.mediaRoot, "others");
    this.ingestedContextDir = path.join(this.mediaRoot, "ingested_context");

    this.categoryMap = {
      images: this.imagesDir,
      audio: this.audioDir,
      video: this.videoDir,
      documents: this.documentsDir,
      others: this.othersDir,
    };

    for (const dirPath of [...Object.values(this.categoryMap), this.ingestedContextDir]) {
      fs.mkdirSync(dirPath, { recursive: true });
    }

    logger.info(`MediaStorageService initialized. Media root: ${this.mediaRoot}`);
  }

  getMediaRoot(): string {
    return this.mediaRoot;
  }

  getStorageDirByCategory(category: string): string {
    const categoryMapSemantic: Record<string, string> = {
      ...this.categoryMap,
      texts: this.documentsDir,
    };
    return categoryMapSemantic[category] ?? this.othersDir;
  }

  async listMediaFiles(category: string | undefined, page: number, limit: number): Promise<{
    files: Array<{ filename: string; category: string; url: string; createdAt: number }>;
    pagination: { currentPage: number; totalPages: number; totalFiles: number; limit: number };
  }> {
    logger.info(`Listing media files for category '${category}' - Page: ${page}, Limit: ${limit}`);
    const allFiles: Array<{ filename: string; category: string; url: string; createdAt: number }> = [];

    const categoriesToScan =
      category && Object.prototype.hasOwnProperty.call(this.categoryMap, category)
        ? [category]
        : Object.keys(this.categoryMap);

    for (const catName of categoriesToScan) {
      const directory = this.categoryMap[catName];
      try {
        const entries = fs.readdirSync(directory, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isFile()) {
            continue;
          }
          const filePath = path.join(directory, entry.name);
          const relativePath = path.relative(this.mediaRoot, filePath).split(path.sep).join("/");
          const stat = fs.statSync(filePath);

          allFiles.push({
            filename: entry.name,
            category: catName,
            url: `/rest/files/${relativePath}`,
            createdAt: stat.mtimeMs,
          });
        }
      } catch (error) {
        logger.warn(`Media directory not found for category: ${catName}`);
      }
    }

    allFiles.sort((a, b) => b.createdAt - a.createdAt);

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedFiles = allFiles.slice(startIndex, endIndex);
    const totalFiles = allFiles.length;
    const totalPages = Math.ceil(totalFiles / limit) || 1;

    return {
      files: paginatedFiles,
      pagination: {
        currentPage: page,
        totalPages,
        totalFiles,
        limit,
      },
    };
  }

  deleteMediaFile(category: string, filename: string): void {
    logger.info(`Attempting to delete media file: '${filename}' from category: '${category}'`);

    const allowedCategories: Record<string, string> = {
      ...this.categoryMap,
      ingested_context: this.ingestedContextDir,
    };
    if (!allowedCategories[category]) {
      throw new InvalidMediaCategoryError(`Invalid media category: ${category}`);
    }

    if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
      throw new InvalidMediaPathError(`Invalid characters in filename: ${filename}`);
    }

    const directory = allowedCategories[category];
    const filePath = path.join(directory, filename);
    const resolvedPath = path.resolve(filePath);
    const resolvedRoot = path.resolve(this.mediaRoot);

    if (!resolvedPath.startsWith(resolvedRoot + path.sep)) {
      throw new InvalidMediaPathError(
        "Attempted to access a file outside the designated media directory.",
      );
    }

    if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
      throw new MediaFileNotFoundError(`File not found: ${filePath}`);
    }

    fs.unlinkSync(resolvedPath);
    logger.info(`Successfully deleted file: ${resolvedPath}`);
  }

  async storeMediaAndGetUrl(sourceUri: string, desiredFilename: string): Promise<string> {
    if (!desiredFilename || !String(desiredFilename).trim()) {
      throw new Error("desiredFilename is required when storing media");
    }
    const filePath = await this.saveMedia(sourceUri, desiredFilename);
    const relativePath = path
      .relative(this.mediaRoot, filePath)
      .split(path.sep)
      .join("/");
    const serverUrl = `/rest/files/${relativePath}`;
    logger.info(`Successfully saved media to ${filePath}. Server URL: ${serverUrl}`);
    return serverUrl;
  }

  private async saveMedia(sourceUri: string, desiredFilename: string): Promise<string> {
    logger.debug(`Processing media source URI: ${sourceUri.slice(0, 100)}...`);
    if (!sourceUri) {
      throw new Error("sourceUri is required");
    }

    if (sourceUri.startsWith("data:")) {
      return this.saveFromDataUri(sourceUri, desiredFilename);
    }
    if (sourceUri.startsWith("http")) {
      return this.saveFromUrl(sourceUri, desiredFilename);
    }
    if (fs.existsSync(sourceUri)) {
      return this.saveFromLocalPath(sourceUri, desiredFilename);
    }

    logger.warn(`Unrecognized or non-existent media source: ${sourceUri.slice(0, 100)}`);
    throw new Error(`Unsupported media source: ${sourceUri.slice(0, 100)}`);
  }

  private async saveFromUrl(url: string, desiredFilename: string): Promise<string> {
    const mimeType = lookupMime(url) || undefined;
    const destinationDir = this.getDirFromMimeType(mimeType);

    const filePath = await downloadFileFromUrl(url, destinationDir);
    return this.renameWithStem(filePath, desiredFilename);
  }

  private saveFromDataUri(dataUri: string, desiredFilename: string): string {
    try {
      const [header, encodedData] = dataUri.split(",", 2);
      const mimeType = header.split(":")[1]?.split(";")[0];

      const destinationDir = this.getDirFromMimeType(mimeType);
      const ext = mimeType ? mimeExtension(mimeType) : false;
      const extension = ext ? `.${ext}` : ".bin";

      const fileBytes = Buffer.from(encodedData, "base64");
      const filename = this.buildFilename(destinationDir, desiredFilename, extension);
      const filePath = path.join(destinationDir, filename);

      fs.writeFileSync(filePath, fileBytes);
      return filePath;
    } catch (error) {
      logger.error(`Failed to save from data URI: ${String(error)}`);
      throw new Error("Invalid data URI format.");
    }
  }

  private saveFromLocalPath(localPathStr: string, desiredFilename: string): string {
    const mimeType = lookupMime(localPathStr) || undefined;
    const destinationDir = this.getDirFromMimeType(mimeType);
    const extension = path.extname(localPathStr) || ".bin";
    const filename = this.buildFilename(destinationDir, desiredFilename, extension);
    const destinationPath = path.join(destinationDir, filename);

    fs.copyFileSync(localPathStr, destinationPath);
    return destinationPath;
  }

  private getDirFromMimeType(mimeType: string | undefined): string {
    for (const dirPath of Object.values(this.categoryMap)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }

    if (!mimeType) {
      return this.othersDir;
    }
    if (mimeType.startsWith("image/")) {
      return this.imagesDir;
    }
    if (mimeType.startsWith("audio/")) {
      return this.audioDir;
    }
    if (mimeType.startsWith("video/")) {
      return this.videoDir;
    }
    return this.documentsDir;
  }

  private sanitizeStem(stem: string): string {
    const cleaned = [...stem].filter((ch) => /[a-z0-9_-]/i.test(ch)).join("");
    return cleaned.replace(/^[-_]+|[-_]+$/g, "") || "file";
  }

  private buildFilename(destinationDir: string, desiredFilename: string, extension: string): string {
    const stem = this.sanitizeStem(path.parse(desiredFilename).name);

    let candidateName = `${stem}${extension}`;
    let counter = 1;
    while (fs.existsSync(path.join(destinationDir, candidateName))) {
      candidateName = `${stem}_${counter}${extension}`;
      counter += 1;
    }
    return candidateName;
  }

  private renameWithStem(filePath: string, desiredFilename: string): string {
    const destinationDir = path.dirname(filePath);
    const extension = path.extname(filePath);
    const newName = this.buildFilename(destinationDir, desiredFilename, extension);
    const newPath = path.join(destinationDir, newName);

    try {
      fs.renameSync(filePath, newPath);
      return newPath;
    } catch (error) {
      logger.error(`Failed to rename file '${filePath}' to '${newPath}': ${String(error)}`);
      return filePath;
    }
  }
}

export const getMediaStorageService = (): MediaStorageService => MediaStorageService.getInstance();
