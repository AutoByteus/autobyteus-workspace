import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { initializePrisma, rootPrismaClient, shutdownPrisma } from "repository_prisma";
import {
  MAX_CUMULATIVE_SERIES_PER_RUN,
  MAX_RECENT_IDEMPOTENCY_DIGESTS,
  MAX_RECENT_IDEMPOTENCY_STATE_BYTES,
  MAX_SNAPSHOT_SERIES_STATE_BYTES,
} from "../../../../src/token-usage/domain/token-usage-snapshot-checkpoint.js";
import { configureTokenUsageCapability } from "../../../../src/token-usage/providers/token-usage-capability.js";
import {
  buildCurrentTokenUsagePayload,
  createCurrentTokenUsageTestHarness,
} from "../../../helpers/token-usage-run-record-fixtures.js";

type Repository = ReturnType<typeof createCurrentTokenUsageTestHarness>["repository"];
/** The run as it is stored, with its calls and gross input over all its rows. */
const stored = async (repository: Repository, runId: string) => {
  const [run] = await repository.listByRunIds([runId]);
  const { record, rows } = run!;
  return { record, rows, calls: rows.reduce((sum, row) => sum + row.modelCallCount, 0n),
    input: rows.reduce((sum, row) => sum + row.tokenTotals.accounting_input_tokens, 0n) };
};
const runIds = new Set<string>();
const remember = (runId: string): string => {
  runIds.add(runId);
  return runId;
};

beforeAll(async () => {
  await shutdownPrisma();
  await initializePrisma({ datasourceUrl: process.env.DATABASE_URL });
  configureTokenUsageCapability({ kind: "READY" });
});

afterEach(async () => {
  const ids = [...runIds];
  runIds.clear();
  if (ids.length > 0) await rootPrismaClient.tokenUsageRunRecord.deleteMany({ where: { runId: { in: ids } } });
});

afterAll(async () => {
  await shutdownPrisma();
});

describe("SqlTokenUsageRunRepository current-record integration", () => {
  it("serializes rapid same-time direct observations into one exact row using fold revision order", async () => {
    const runId = remember("current-repository-rapid-order");
    const { accumulator, repository } = createCurrentTokenUsageTestHarness(rootPrismaClient);

    await Promise.all(Array.from({ length: 25 }, (_, index) => accumulator.recordObservation(
      buildCurrentTokenUsagePayload({
        runId,
        eventId: `rapid-${index}`,
        idempotencyKey: `rapid-idem-${index}`,
        observedAt: "2026-08-19T12:00:00.000Z",
        inputTokens: 1,
        outputTokens: 1,
        latestPromptTokens: index,
        modelIdentifier: `model-${index}`,
      }),
    )));

    const { record, rows, calls, input } = await stored(repository, runId);
    expect(await rootPrismaClient.tokenUsageRunRecord.count({ where: { runId } })).toBe(1);
    expect(record!.revision).toBe(25n);
    expect([rows.length, calls, input]).toEqual([25, 25n, 25n]);
    expect(record!.latestPromptTokens).toBe(24n);
    expect(record!.latestModelIdentifier).toBe("model-24");
    expect(record!.latestObservation.ordinal).toBe(25n);
  });

  it("keeps how many tokens of a row have no price when its model gets one between two calls (API-F-002)", async () => {
    const runId = remember("current-repository-price-added");
    const { accumulator, repository } = createCurrentTokenUsageTestHarness(rootPrismaClient);
    const call = (totalCost: number | null) => buildCurrentTokenUsagePayload({ runId, inputTokens: 250_000, outputTokens: 9_000, totalCost });
    await accumulator.recordObservation(call(null));
    await accumulator.recordObservation(call(0.4));
    expect((await stored(repository, runId)).rows).toMatchObject([{ unpricedTokens: 259_000n, costTotals: { estimated_api_total_cost: 0.4 } }]);
  });

  it("reconciles cumulative advancement, suppresses exact replay, and records non-subtracting regression", async () => {
    const runId = remember("current-repository-cumulative");
    const { accumulator, repository } = createCurrentTokenUsageTestHarness(rootPrismaClient);
    const observation = (eventId: string, sourceInputTokens: number) => buildCurrentTokenUsagePayload({
      runId,
      eventId,
      idempotencyKey: `idem-${eventId}`,
      usageScope: "cumulative_snapshot",
      snapshotSeriesKey: "codex-thread:one",
      runtimeKind: "codex_app_server",
      ingestionKind: "codex_thread_token_usage",
      inputTokens: sourceInputTokens,
      outputTokens: 0,
      sourceInputTokens,
      sourceOutputTokens: 0,
    });

    await accumulator.recordObservation(observation("cumulative-100", 100));
    await accumulator.recordObservation(observation("cumulative-150", 150));
    const finalPayload = observation("cumulative-210", 210);
    await accumulator.recordObservation(finalPayload);
    await accumulator.recordObservation(finalPayload);
    await accumulator.recordObservation(observation("cumulative-regression", 180));

    const { record, calls, input } = await stored(repository, runId);
    expect(input).toBe(210n);
    expect(record!.snapshotSeriesState).toHaveLength(1);
    expect(record!.snapshotSeriesState[0]!.sourceTokens.accounting_input_tokens).toBe(210n);
    expect(record!.qualityFlags).toContain("cumulative_snapshot_regressed");
    expect(calls).toBe(4n);
    expect(record!.revision).toBe(4n);
  });

  it("round-trips ninth-series eviction, evicted-series reappearance, later advancement, and both compact-state byte caps", async () => {
    const runId = remember("current-repository-bounded-state");
    const { accumulator, repository } = createCurrentTokenUsageTestHarness(rootPrismaClient);
    const cumulative = (series: number, event: string, source: number) => buildCurrentTokenUsagePayload({
      runId,
      eventId: `${event}-${series}`,
      idempotencyKey: `${event}-idem-${series}`,
      usageScope: "cumulative_snapshot",
      snapshotSeriesKey: `series-${series}`,
      runtimeKind: "codex_app_server",
      ingestionKind: "codex_thread_token_usage",
      inputTokens: source,
      outputTokens: 0,
      sourceInputTokens: source,
      sourceOutputTokens: 0,
    });

    for (let series = 0; series < MAX_CUMULATIVE_SERIES_PER_RUN; series += 1) {
      await accumulator.recordObservation(cumulative(series, "initial", 100 + series));
    }
    const { input: beforeTotal } = await stored(repository, runId);

    const ninthBaseline = await accumulator.recordObservation(cumulative(8, "baseline", 500));
    expect(ninthBaseline.accounting_input_tokens).toBeNull();
    expect(ninthBaseline.quality_flags).toContain("cumulative_series_checkpoint_evicted");
    await accumulator.recordObservation(cumulative(8, "advance", 525));

    const reappearingBaseline = await accumulator.recordObservation(cumulative(0, "reappear", 700));
    expect(reappearingBaseline.accounting_input_tokens).toBeNull();
    expect(reappearingBaseline.quality_flags).toContain("cumulative_series_checkpoint_evicted");
    await accumulator.recordObservation(cumulative(0, "reappear-advance", 711));

    for (let index = 0; index < 80; index += 1) {
      await accumulator.recordObservation(buildCurrentTokenUsagePayload({
        runId,
        eventId: `direct-${index}`,
        idempotencyKey: `direct-idem-${index}`,
        observedAt: new Date(Date.UTC(2026, 7, 19, 13, 0, index)).toISOString(),
        inputTokens: 1,
        outputTokens: 0,
      }));
    }

    const { record, input } = await stored(repository, runId);
    const encoded = await rootPrismaClient.tokenUsageRunRecord.findUniqueOrThrow({ where: { runId } });
    expect(record!.snapshotSeriesState).toHaveLength(MAX_CUMULATIVE_SERIES_PER_RUN);
    expect(record!.recentIdempotencyDigests).toHaveLength(MAX_RECENT_IDEMPOTENCY_DIGESTS);
    expect(input).toBe(beforeTotal + 25n + 11n + 80n);
    expect(record!.qualityFlags).toContain("cumulative_series_checkpoint_evicted");
    expect(Buffer.byteLength(encoded.snapshotSeriesStateJson)).toBeLessThanOrEqual(MAX_SNAPSHOT_SERIES_STATE_BYTES);
    expect(Buffer.byteLength(encoded.recentIdempotencyDigestsJson)).toBeLessThanOrEqual(MAX_RECENT_IDEMPOTENCY_STATE_BYTES);
    expect(encoded.snapshotSeriesStateJson).not.toContain("series-0");
    expect(encoded.recentIdempotencyDigestsJson).not.toContain("direct-idem");
  });

  it("lists the runs that had usage on a UTC day of the period, each once, whenever they were created", async () => {
    const [active, early, late] = ["days-active", "days-early", "days-late"].map(remember);
    const { accumulator, repository } = createCurrentTokenUsageTestHarness(rootPrismaClient);
    const usageAt = (runId: string, observedAt: string) => accumulator.recordObservation(buildCurrentTokenUsagePayload({ runId, observedAt, runCreatedAt: "2031-01-01T00:00:00.000Z" }));
    await usageAt(active!, "2031-08-10T00:00:00.000Z");
    await usageAt(active!, "2031-08-11T23:59:59.999Z");
    await usageAt(early!, "2031-08-09T23:59:59.999Z");
    await usageAt(late!, "2031-08-12T00:00:00.000Z");

    expect(await repository.listRunIdsWithUsage({ startDay: new Date("2031-08-10T00:00:00.000Z"), endDayExclusive: new Date("2031-08-12T00:00:00.000Z") }))
      .toEqual([active]);
  });

  it("finds a Team's agents, and leaves out a run without a record", async () => {
    const [writer, reviewer, alone] = ["team-writer", "team-reviewer", "team-none"].map(remember);
    const { accumulator, repository } = createCurrentTokenUsageTestHarness(rootPrismaClient);
    for (const runId of [writer!, reviewer!]) await accumulator.recordObservation(buildCurrentTokenUsagePayload({ runId, rootTeamRunId: "repository-team" }));
    await accumulator.recordObservation(buildCurrentTokenUsagePayload({ runId: alone! }));
    const idsOf = (runs: Awaited<ReturnType<Repository["listByRunIds"]>>) => runs.map(({ record }) => record.runId).sort();
    expect(idsOf(await repository.listByRootTeamRunIds(["repository-team", " repository-team "]))).toEqual([reviewer, writer]);
    expect(idsOf(await repository.listByRunIds([alone!, writer!, writer!, "never-reported"]))).toEqual([alone, writer]);
  });
});
