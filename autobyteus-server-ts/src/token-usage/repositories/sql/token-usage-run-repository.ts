import type {
  Prisma,
  PrismaClient,
} from "@prisma/client";
import { rootPrismaClient } from "repository_prisma";
import type { TokenUsageRuntimeModelRow } from "../../domain/runtime-model.js";
import type { TokenUsageRunRecord } from "../../domain/token-usage-run-record.js";
import type { TokenUsageRun } from "../../projections/token-usage-run-aggregate.js";
import { emptyTokenUsagePricingSummary } from "../../projections/token-usage-pricing-summary.js";
import { TOKEN_USAGE_ANALYTICS_COVERAGE_ID } from "../../domain/token-usage-analytics.js";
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

/** The one usage column without a default, for a new record: a value that an older build can read. */
const UNUSED_PRICING_SUMMARY = JSON.stringify(emptyTokenUsagePricingSummary());
const READ_CHUNK = 250;

const chunksOf = <T>(values: readonly T[]): T[][] =>
  Array.from({ length: Math.ceil(values.length / READ_CHUNK) }, (_, index) => values.slice(index * READ_CHUNK, (index + 1) * READ_CHUNK));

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
      create: { ...data, pricingSummaryJson: UNUSED_PRICING_SUMMARY },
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

  async listAttributionsByRunIds(runIds: readonly string[]): Promise<Array<{
    runId: string; rootTeamRunId: string | null; rootAttributionStatus: string;
    identitySummary: { rootTeamRunIds?: unknown };
  }>> {
    const result = [];
    for (const ids of chunksOf([...new Set(runIds)])) {
      const records = await this.client.tokenUsageRunRecord.findMany({
        where: { runId: { in: ids } }, orderBy: { runId: "asc" },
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

  /** Exactly these runs, each once; a run without usage has no record and is left out. */
  async listByRunIds(runIds: readonly string[]): Promise<TokenUsageRun[]> {
    const found: TokenUsageRun[] = [];
    for (const ids of chunksOf([...new Set(runIds.map((runId) => runId.trim()).filter(Boolean))])) {
      found.push(...await this.listWhere({ runId: { in: ids } }));
    }
    return found;
  }

  /** Every agent of these Teams that has a record. */
  async listByRootTeamRunIds(rootTeamRunIds: readonly string[]): Promise<TokenUsageRun[]> {
    const found: TokenUsageRun[] = [];
    for (const ids of chunksOf([...new Set(rootTeamRunIds.map((runId) => runId.trim()).filter(Boolean))])) {
      found.push(...await this.listWhere({ rootTeamRunId: { in: ids } }));
    }
    return found;
  }

  /** The runs that had usage on a day of the period (whole UTC days, the end day excluded). */
  async listRunIdsWithUsage(period: Readonly<{ startDay: Date; endDayExclusive: Date }>): Promise<string[]> {
    const days = await this.client.tokenUsageRunDay.findMany({
      where: { day: { gte: period.startDay, lt: period.endDayExclusive } },
      distinct: ["runId"], select: { runId: true }, orderBy: { runId: "asc" },
    });
    return days.map(({ runId }) => runId);
  }

  /** Since when this node records how usage is paid; null when it did from its first call. */
  async billingRecordedFrom(): Promise<Date | null> {
    const coverage = await this.client.tokenUsageAnalyticsCoverage.findUnique({ where: { id: TOKEN_USAGE_ANALYTICS_COVERAGE_ID } });
    return coverage?.billingRecordedFrom ?? null;
  }

  /** The records and their rows, read at one moment. */
  private async listWhere(where: Prisma.TokenUsageRunRecordWhereInput): Promise<TokenUsageRun[]> {
    return this.client.$transaction(async (transaction) => {
      const records = await transaction.tokenUsageRunRecord.findMany({ where, orderBy: { runId: "asc" } });
      const rowsByRun = new Map<string, TokenUsageRuntimeModelRow[]>();
      for (const runIds of chunksOf(records.map(({ runId }) => runId))) {
        for (const row of await transaction.tokenUsageRunRuntimeModel.findMany({ where: { runId: { in: runIds } } })) {
          rowsByRun.set(row.runId, [...rowsByRun.get(row.runId) ?? [], fromPrismaRuntimeModelRow(row)]);
        }
      }
      return records.map((record) => ({ record: fromPrismaTokenUsageRunRecord(record), rows: rowsByRun.get(record.runId) ?? [] }));
    }, { maxWait: 30_000, timeout: 120_000 });
  }
}
