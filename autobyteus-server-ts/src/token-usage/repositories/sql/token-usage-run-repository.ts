import type {
  Prisma,
  PrismaClient,
} from "@prisma/client";
import { rootPrismaClient } from "repository_prisma";
import type { TokenUsageRuntimeModelRow } from "../../domain/runtime-model.js";
import type { TokenUsageRunRecord } from "../../domain/token-usage-run-record.js";
import {
  fromPrismaTokenUsageRunRecord,
  toPrismaTokenUsageRunRecordData,
} from "./token-usage-run-record-codec.js";
import { fromPrismaRuntimeModelRow, toPrismaRuntimeModelRow } from "./token-usage-runtime-model-codec.js";

export type TokenUsageRunTransaction = Prisma.TransactionClient;

/** A run as stored: its record and its runtime models' rows, both empty before its first usage. */
export type StoredTokenUsageRun = Readonly<{
  record: TokenUsageRunRecord | null;
  rows: readonly TokenUsageRuntimeModelRow[];
}>;

const utcDayOf = (moment: Date): Date =>
  new Date(Date.UTC(moment.getUTCFullYear(), moment.getUTCMonth(), moment.getUTCDate()));

export class SqlTokenUsageRunRepository {
  constructor(private readonly client: PrismaClient = rootPrismaClient) {}

  async withRunTransaction<T>(
    runId: string,
    work: (transaction: TokenUsageRunTransaction, stored: StoredTokenUsageRun) => Promise<T>,
  ): Promise<T> {
    const normalized = runId.trim();
    if (!normalized) throw new Error("Token usage run ID is required.");
    return this.client.$transaction(async (transaction) => {
      const persisted = await transaction.tokenUsageRunRecord.findUnique({ where: { runId: normalized } });
      const rows = await transaction.tokenUsageRunRuntimeModel.findMany({ where: { runId: normalized } });
      return work(transaction, {
        record: persisted ? fromPrismaTokenUsageRunRecord(persisted) : null,
        rows: rows.map(fromPrismaRuntimeModelRow),
      });
    }, { maxWait: 30_000, timeout: 120_000 });
  }

  async save(
    transaction: TokenUsageRunTransaction,
    record: TokenUsageRunRecord,
  ): Promise<TokenUsageRunRecord> {
    const data = toPrismaTokenUsageRunRecordData(record);
    const persisted = await transaction.tokenUsageRunRecord.upsert({
      where: { runId: record.runId },
      create: data,
      update: data,
    });
    return fromPrismaTokenUsageRunRecord(persisted);
  }

  /** The call's row, and that the run had usage on the call's UTC day. */
  async saveUsage(
    transaction: TokenUsageRunTransaction,
    row: TokenUsageRuntimeModelRow,
    observedAt: Date,
  ): Promise<void> {
    const data = toPrismaRuntimeModelRow(row);
    await transaction.tokenUsageRunRuntimeModel.upsert({
      where: { runId_runtimeModelKey: { runId: row.runId, runtimeModelKey: row.runtimeModelKey } },
      create: data,
      update: data,
    });
    const day = { runId: row.runId, day: utcDayOf(observedAt) };
    await transaction.tokenUsageRunDay.upsert({ where: { runId_day: day }, create: day, update: {} });
  }

  async getByRunId(runId: string): Promise<TokenUsageRunRecord | null> {
    const normalized = runId.trim();
    if (!normalized) return null;
    const record = await this.client.tokenUsageRunRecord.findUnique({ where: { runId: normalized } });
    return record ? fromPrismaTokenUsageRunRecord(record) : null;
  }

  async listAttributionsByRunIds(runIds: readonly string[]): Promise<Array<{
    runId: string; rootTeamRunId: string | null; rootAttributionStatus: string;
    identitySummary: { rootTeamRunIds?: unknown };
  }>> {
    const ids = [...new Set(runIds)];
    const result = [];
    for (let start = 0; start < ids.length; start += 250) {
      const records = await this.client.tokenUsageRunRecord.findMany({
        where: { runId: { in: ids.slice(start, start + 250) } }, orderBy: { runId: "asc" },
        select: { runId: true, rootTeamRunId: true, rootAttributionStatus: true, identitySummaryJson: true },
      });
      for (const { identitySummaryJson, ...record } of records) {
        const identitySummary = JSON.parse(identitySummaryJson);
        if (!identitySummary || typeof identitySummary !== "object" || Array.isArray(identitySummary)) {
          throw new Error(`Malformed token identity for '${record.runId}'.`);
        }
        result.push({ ...record, identitySummary });
      }
    }
    return result;
  }

  /** The records of exactly these runs (absent runs have no record), each once. */
  async listByRunIds(runIds: readonly string[]): Promise<TokenUsageRunRecord[]> {
    const ids = [...new Set(runIds.map((runId) => runId.trim()).filter(Boolean))];
    const result: TokenUsageRunRecord[] = [];
    for (let start = 0; start < ids.length; start += 250) {
      const records = await this.client.tokenUsageRunRecord.findMany({
        where: { runId: { in: ids.slice(start, start + 250) } },
        orderBy: [{ runId: "asc" }],
      });
      result.push(...records.map(fromPrismaTokenUsageRunRecord));
    }
    return result;
  }

  async listByRootTeamRunId(rootTeamRunId: string): Promise<TokenUsageRunRecord[]> {
    const normalized = rootTeamRunId.trim();
    if (!normalized) return [];
    const records = await this.client.tokenUsageRunRecord.findMany({
      where: { rootTeamRunId: normalized },
      orderBy: [{ runId: "asc" }],
    });
    return records.map(fromPrismaTokenUsageRunRecord);
  }

  async listRunsCreatedInRange(input: {
    startDate: Date;
    endDate: Date;
  }): Promise<TokenUsageRunRecord[]> {
    const records = await this.client.tokenUsageRunRecord.findMany({
      where: {
        OR: [
          { runCreatedAt: { gte: input.startDate, lte: input.endDate } },
          {
            runCreatedAt: null,
            firstObservedAt: { gte: input.startDate, lte: input.endDate },
          },
        ],
      },
      orderBy: [{ runCreatedAt: "asc" }, { firstObservedAt: "asc" }, { runId: "asc" }],
    });
    return records.map(fromPrismaTokenUsageRunRecord);
  }

}
