import path from "node:path";
import { appConfigProvider } from "../../config/app-config-provider.js";
import {
  readJsonArrayFile,
  writeJsonArrayFile,
} from "../../persistence/file/store-utils.js";
import type { ApplicationPackageRecord } from "../types.js";
import {
  buildFileApplicationPackageId,
  buildListingApplicationPackageId,
  buildLocalApplicationPackageId,
} from "../utils/application-package-root-summary.js";

type AppConfigLike = {
  getAppDataDir(): string;
};

type ReadJsonArrayFileLike = <T>(filePath: string) => Promise<T[]>;
type WriteJsonArrayFileLike = <T>(filePath: string, rows: T[]) => Promise<void>;

type Row = Record<string, unknown>;

const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;

/**
 * Reads one stored row as the record of its kind (design-spec C-3), keeping only the contract fields. Fields it does
 * not know are ignored (a row written by the released version carries more); a row of another kind, or one missing a
 * field of its kind, is not a record: `null`.
 */
const readRecord = (row: Row): ApplicationPackageRecord | null => {
  if (!isText(row.packageId) || !isText(row.rootPath)) {
    return null;
  }
  const base = {
    packageId: row.packageId,
    rootPath: path.resolve(row.rootPath),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
  switch (row.sourceKind) {
    case "LOCAL_PATH":
      return { ...base, sourceKind: "LOCAL_PATH" };
    case "LISTING":
      return isText(row.listingId) && isText(row.name) && isText(row.version)
        ? { ...base, sourceKind: "LISTING", listingId: row.listingId, name: row.name, version: row.version }
        : null;
    case "FILE":
      return isText(row.fileName) ? { ...base, sourceKind: "FILE", fileName: row.fileName } : null;
    default:
      return null;
  }
};

export class ApplicationPackageRegistryStore {
  constructor(
    private readonly config: AppConfigLike = appConfigProvider.config,
    private readonly readJsonArrayFileImpl: ReadJsonArrayFileLike = readJsonArrayFile,
    private readonly writeJsonArrayFileImpl: WriteJsonArrayFileLike = writeJsonArrayFile,
  ) {}

  getRegistryPath(): string {
    return path.join(
      this.config.getAppDataDir(),
      "application-packages",
      "registry.json",
    );
  }

  async listPackageRecords(): Promise<ApplicationPackageRecord[]> {
    const rows = await this.readJsonArrayFileImpl<Row>(this.getRegistryPath());
    const records: ApplicationPackageRecord[] = [];
    for (const row of rows) {
      const record = row ? readRecord(row) : null;
      if (record) {
        records.push(record);
      } else {
        // The folder stays on disk and the row is dropped by the next write (DESIGN.md rule 7: the app keeps working).
        console.warn(`APPLICATION_PACKAGE_RECORD_NOT_READ: ${String(row?.packageId)}: sourceKind ${String(row?.sourceKind)} is not read by this AutoByteus`);
      }
    }
    return records;
  }

  async findPackageById(packageId: string): Promise<ApplicationPackageRecord | null> {
    const rows = await this.listPackageRecords();
    return rows.find((row) => row.packageId === packageId) ?? null;
  }

  async upsertLinkedLocalPackageRecord(
    rootPath: string,
  ): Promise<ApplicationPackageRecord> {
    const resolved = path.resolve(rootPath);
    const now = new Date().toISOString();
    return this.upsertRecord(
      {
        packageId: buildLocalApplicationPackageId(resolved),
        rootPath: resolved,
        sourceKind: "LOCAL_PATH",
        createdAt: now,
        updatedAt: now,
      },
      (record) => record.rootPath === resolved,
    );
  }

  async upsertListingPackageRecord(input: {
    listingId: string;
    rootPath: string;
    name: string;
    version: string;
  }): Promise<ApplicationPackageRecord> {
    const now = new Date().toISOString();
    const packageId = buildListingApplicationPackageId(input.listingId);
    return this.upsertRecord(
      {
        packageId,
        rootPath: path.resolve(input.rootPath),
        sourceKind: "LISTING",
        listingId: input.listingId,
        name: input.name,
        version: input.version,
        createdAt: now,
        updatedAt: now,
      },
      (record) => record.packageId === packageId,
    );
  }

  async upsertFilePackageRecord(input: {
    applicationId: string;
    rootPath: string;
    fileName: string;
  }): Promise<ApplicationPackageRecord> {
    const now = new Date().toISOString();
    const packageId = buildFileApplicationPackageId(input.applicationId);
    return this.upsertRecord(
      {
        packageId,
        rootPath: path.resolve(input.rootPath),
        sourceKind: "FILE",
        fileName: input.fileName,
        createdAt: now,
        updatedAt: now,
      },
      (record) => record.packageId === packageId,
    );
  }

  /** Puts a record back exactly as it was (the rollback of a removal or an update). */
  async restorePackageRecord(record: ApplicationPackageRecord): Promise<void> {
    const rows = await this.listPackageRecords();
    const nextRows = rows.filter((row) => row.packageId !== record.packageId);
    nextRows.push(record);
    await this.writeJsonArrayFileImpl(this.getRegistryPath(), nextRows);
  }

  async removePackageRecord(packageId: string): Promise<void> {
    const rows = await this.listPackageRecords();
    const nextRows = rows.filter((row) => row.packageId !== packageId);

    if (nextRows.length === rows.length) {
      return;
    }

    await this.writeJsonArrayFileImpl(this.getRegistryPath(), nextRows);
  }

  private async upsertRecord(
    nextRecord: ApplicationPackageRecord,
    matcher: (record: ApplicationPackageRecord) => boolean,
  ): Promise<ApplicationPackageRecord> {
    const rows = await this.listPackageRecords();
    const existing = rows.find(matcher);

    const mergedRecord: ApplicationPackageRecord = existing
      ? { ...nextRecord, createdAt: existing.createdAt, updatedAt: new Date().toISOString() }
      : nextRecord;

    const nextRows = rows.filter((row) => !matcher(row));
    nextRows.push(mergedRecord);

    await this.writeJsonArrayFileImpl(this.getRegistryPath(), nextRows);
    return mergedRecord;
  }
}
