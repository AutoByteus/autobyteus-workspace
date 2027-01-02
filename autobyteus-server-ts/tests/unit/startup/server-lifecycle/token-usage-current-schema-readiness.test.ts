import { PrismaClient } from '@prisma/client';
import { afterAll, describe, expect, it } from 'vitest';
import { assertTokenUsageCurrentSchema } from '../../../../src/startup/token-usage-current-schema-readiness.js';

/** The migrated test database, seen without one column or one unique index. */
const database = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
const without = (table: string, omitted: string): PrismaClient => ({
  $queryRawUnsafe: async (sql: string) => {
    const rows = await database.$queryRawUnsafe<Array<{ name: string; unique?: bigint }>>(sql);
    if (sql === `PRAGMA table_info("${table}")`) return rows.filter(({ name }) => name !== omitted);
    if (sql === `PRAGMA index_list("${table}")` && omitted === 'unique') return [];
    return rows;
  },
}) as unknown as PrismaClient;

describe('token usage current-schema readiness', () => {
  afterAll(() => database.$disconnect());

  it('accepts a database after every migration', async () => {
    await expect(assertTokenUsageCurrentSchema(database)).resolves.toBeUndefined();
  });

  it.each([
    ['token_usage_run_records', 'claude_sdk_usage_state_json'],
    ['token_usage_run_records', 'context_compaction_threshold_tokens'],
    ['token_usage_run_runtime_models', 'billing'],
    ['token_usage_run_runtime_models', 'provider_organization_id'],
    ['token_usage_run_days', 'day'],
    ['token_usage_analytics_coverage', 'billing_recorded_from'],
    ['token_usage_analytics_daily_facets', 'billing'],
    ['token_usage_analytics_daily_facets', 'provider_organization_id'],
  ])('fails closed when %s has no %s', async (table, column) => {
    await expect(assertTokenUsageCurrentSchema(without(table, column)))
      .rejects.toThrow(`TOKEN_USAGE_CURRENT_SCHEMA_COLUMNS_MISSING:${table}:${column}`);
  });

  it.each(['token_usage_run_runtime_models', 'token_usage_run_days'])('fails closed when %s could hold a row twice', async (table) => {
    await expect(assertTokenUsageCurrentSchema(without(table, 'unique')))
      .rejects.toThrow(`TOKEN_USAGE_CURRENT_SCHEMA_UNIQUE_CONSTRAINT_MISSING:${table}`);
  });

  it('does not ask for a column that is no longer read', async () => {
    await expect(assertTokenUsageCurrentSchema(without('token_usage_run_records', 'usage_report_count'))).resolves.toBeUndefined();
  });
});
