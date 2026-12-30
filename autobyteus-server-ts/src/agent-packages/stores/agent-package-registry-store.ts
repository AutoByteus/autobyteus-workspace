import path from "node:path";
import { appConfigProvider } from "../../config/app-config-provider.js";
import {
  readJsonArrayFile,
  writeJsonArrayFile,
} from "../../persistence/file/store-utils.js";
import type {
  AgentPackageGitHubSourceMetadata,
  AgentPackageImportSourceKind,
  AgentPackageRecord,
  AgentPackageSourceMetadata,
} from "../types.js";
import {
  buildGitHubPackageId,
  buildLocalPackageId,
} from "../utils/package-root-summary.js";

type AppConfigLike = {
  getAppDataDir(): string;
};

const UNKNOWN_GITHUB_SOURCE_METADATA: AgentPackageGitHubSourceMetadata = {
  defaultBranch: null,
  installedRevision: null,
  latestRevision: null,
  latestCheckedAt: null,
  updateStatus: "UNKNOWN",
  lastError: null,
};

const normalizeGitHubSourceMetadata = (
  metadata: AgentPackageGitHubSourceMetadata | null | undefined,
): AgentPackageGitHubSourceMetadata => ({
  defaultBranch: metadata?.defaultBranch?.trim() || null,
  installedRevision: metadata?.installedRevision?.trim() || null,
  latestRevision: metadata?.latestRevision?.trim() || null,
  latestCheckedAt: metadata?.latestCheckedAt?.trim() || null,
  updateStatus: metadata?.updateStatus ?? UNKNOWN_GITHUB_SOURCE_METADATA.updateStatus,
  lastError: metadata?.lastError?.trim() || null,
});

const normalizeSourceMetadata = (
  sourceKind: AgentPackageImportSourceKind,
  metadata: AgentPackageSourceMetadata | null | undefined,
): AgentPackageSourceMetadata | null => {
  if (sourceKind !== "GITHUB_REPOSITORY") {
    return null;
  }

  return {
    github: normalizeGitHubSourceMetadata(metadata?.github),
  };
};

const normalizeRecord = (record: AgentPackageRecord): AgentPackageRecord => {
  const sourceKind = record.sourceKind as AgentPackageImportSourceKind;

  return {
    ...record,
    rootPath: path.resolve(record.rootPath),
    managedInstallPath: record.managedInstallPath
      ? path.resolve(record.managedInstallPath)
      : null,
    normalizedSource: record.normalizedSource.trim().toLowerCase(),
    sourceKind,
    sourceMetadata: normalizeSourceMetadata(sourceKind, record.sourceMetadata),
  };
};

const isPersistedSourceKind = (
  value: string,
): value is AgentPackageImportSourceKind =>
  value === "LOCAL_PATH" || value === "GITHUB_REPOSITORY";

export class AgentPackageRegistryStore {
  constructor(
    private readonly config: AppConfigLike = appConfigProvider.config,
  ) {}

  getRegistryPath(): string {
    return path.join(
      this.config.getAppDataDir(),
      "agent-packages",
      "registry.json",
    );
  }

  async listPackageRecords(): Promise<AgentPackageRecord[]> {
    const rows = await readJsonArrayFile<AgentPackageRecord>(
      this.getRegistryPath(),
    );

    return rows
      .filter(
        (row) =>
          Boolean(row?.packageId) &&
          Boolean(row?.rootPath) &&
          Boolean(row?.normalizedSource) &&
          isPersistedSourceKind(row?.sourceKind),
      )
      .map(normalizeRecord);
  }

  async findPackageById(packageId: string): Promise<AgentPackageRecord | null> {
    const rows = await this.listPackageRecords();
    return rows.find((row) => row.packageId === packageId) ?? null;
  }

  async findGitHubPackageBySource(
    normalizedSource: string,
  ): Promise<AgentPackageRecord | null> {
    const target = normalizedSource.trim().toLowerCase();
    const rows = await this.listPackageRecords();
    return (
      rows.find(
        (row) =>
          row.sourceKind === "GITHUB_REPOSITORY" &&
          row.normalizedSource === target,
      ) ?? null
    );
  }

  async upsertLinkedLocalPackageRecord(
    rootPath: string,
  ): Promise<void> {
    const resolved = path.resolve(rootPath);
    const now = new Date().toISOString();
    const nextRecord: AgentPackageRecord = {
      packageId: buildLocalPackageId(resolved),
      rootPath: resolved,
      sourceKind: "LOCAL_PATH",
      source: resolved,
      normalizedSource: resolved,
      managedInstallPath: null,
      sourceMetadata: null,
      createdAt: now,
      updatedAt: now,
    };

    await this.upsertRecord(nextRecord, (record) => record.rootPath === resolved);
  }

  async upsertManagedGitHubPackageRecord(input: {
    normalizedSource: string;
    source: string;
    rootPath: string;
    managedInstallPath: string;
    sourceMetadata: AgentPackageSourceMetadata;
  }): Promise<void> {
    const normalizedSource = input.normalizedSource.trim().toLowerCase();
    const resolvedRootPath = path.resolve(input.rootPath);
    const resolvedManagedInstallPath = path.resolve(input.managedInstallPath);
    const now = new Date().toISOString();

    const nextRecord: AgentPackageRecord = {
      packageId: buildGitHubPackageId(normalizedSource),
      rootPath: resolvedRootPath,
      sourceKind: "GITHUB_REPOSITORY",
      source: input.source,
      normalizedSource,
      managedInstallPath: resolvedManagedInstallPath,
      sourceMetadata: normalizeSourceMetadata(
        "GITHUB_REPOSITORY",
        input.sourceMetadata,
      ),
      createdAt: now,
      updatedAt: now,
    };

    await this.upsertRecord(
      nextRecord,
      (record) =>
        record.packageId === nextRecord.packageId ||
        record.normalizedSource === normalizedSource ||
        record.rootPath === resolvedRootPath,
    );
  }

  async removePackageRecord(packageId: string): Promise<void> {
    const rows = await this.listPackageRecords();
    const nextRows = rows.filter((row) => row.packageId !== packageId);

    if (nextRows.length === rows.length) {
      return;
    }

    await writeJsonArrayFile(this.getRegistryPath(), nextRows);
  }

  async replacePackageRecord(record: AgentPackageRecord): Promise<void> {
    const normalizedRecord = normalizeRecord({
      ...record,
      updatedAt: new Date().toISOString(),
    });
    const rows = await this.listPackageRecords();
    const nextRows = rows.filter(
      (row) => row.packageId !== normalizedRecord.packageId,
    );
    nextRows.push(normalizedRecord);

    await writeJsonArrayFile(this.getRegistryPath(), nextRows);
  }

  async updateGitHubSourceMetadata(
    packageId: string,
    metadata: AgentPackageGitHubSourceMetadata,
  ): Promise<void> {
    const rows = await this.listPackageRecords();
    const existing = rows.find((row) => row.packageId === packageId);
    if (!existing) {
      throw new Error(`Agent package not found: ${packageId}`);
    }
    if (existing.sourceKind !== "GITHUB_REPOSITORY") {
      throw new Error("Only GitHub agent packages have source metadata.");
    }

    await this.replacePackageRecord({
      ...existing,
      sourceMetadata: {
        github: normalizeGitHubSourceMetadata(metadata),
      },
    });
  }

  private async upsertRecord(
    nextRecord: AgentPackageRecord,
    matcher: (record: AgentPackageRecord) => boolean,
  ): Promise<void> {
    const rows = await this.listPackageRecords();
    const existing = rows.find(matcher);

    const mergedRecord: AgentPackageRecord = existing
      ? {
          ...existing,
          ...nextRecord,
          createdAt: existing.createdAt,
          updatedAt: new Date().toISOString(),
        }
      : nextRecord;

    const nextRows = rows.filter((row) => !matcher(row));
    nextRows.push(mergedRecord);

    await writeJsonArrayFile(this.getRegistryPath(), nextRows);
  }
}
