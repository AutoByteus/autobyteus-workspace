import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import path from 'node:path';

const UNIT_PRICE_FIELDS = [
  'standard_input',
  'cache_read_input',
  'cache_creation_input',
  'cache_creation_5m_input',
  'cache_creation_1h_input',
  'output',
  'reasoning_output',
];

const single = (value) => ({ status: 'single', value });
const unknown = () => ({ status: 'unknown' });
const dayStart = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
const addDays = (date, days) => new Date(date.getTime() + days * 86_400_000);
const tuple = (values) => values.map((value) => {
  if (value == null) return 'N;';
  return `S${Buffer.byteLength(value, 'utf8')}:${value};`;
}).join('');
const digest = (text) => `v1:${createHash('sha256').update(text).digest('hex')}`;
const opaqueKey = (subject, values) => digest(`token-usage-analytics:${subject}:v1;${tuple(values)}`);
/** The identity of a run's row, as the server writes it (`runtimeModelKey`). */
const runtimeModelKey = (identity) => digest(`token-usage-runtime-model:v1;${tuple([
  identity.runtimeKind, identity.modelProvider, identity.providerName, identity.modelIdentifier, null, identity.billing, identity.providerOrganizationId ?? null])}`);

const pricingSummary = ({ status, currency, missing = [] }) => ({
  currencies: currency ? single(currency) : unknown(),
  apiCostStatuses: status === 'mixed' ? { status: 'mixed' } : single(status),
  pricingPolicyKeys: status === 'estimated' ? single(`e2e-${currency.toLowerCase()}-policy`) : unknown(),
  selectedPricingTierIds: unknown(),
  missingPriceDimensions: missing,
  unitPrices: Object.fromEntries(UNIT_PRICE_FIELDS.map((field) => [field, {
    status: status === 'local_no_api_bill'
      ? 'local_no_api_bill'
      : missing.includes(`${field}_price`)
        ? 'missing'
        : status === 'estimated' || status === 'partial_price_missing'
          ? 'single'
          : 'not_applicable',
    price_per_million: ['estimated', 'partial_price_missing'].includes(status) && !missing.includes(`${field}_price`) ? 1 : null,
  }])),
});

const identitySummary = ({ runtimeKind, modelProvider, providerName, modelIdentifier, rootTeamRunId = null }) => ({
  runtimeKinds: single(runtimeKind),
  modelProviders: modelProvider ? single(modelProvider) : unknown(),
  providerNames: providerName ? single(providerName) : unknown(),
  modelIdentifiers: modelIdentifier ? single(modelIdentifier) : unknown(),
  modelValues: unknown(),
  rootTeamRunIds: rootTeamRunId ? single(rootTeamRunId) : unknown(),
});

const tokenFields = ({ input, output, standard, cacheRead = 0, cacheWrite = 0, reasoning = 0 }) => ({
  accountingInputTokens: BigInt(input),
  accountingOutputTokens: BigInt(output),
  accountingTotalTokens: BigInt(input + output),
  standardInputTokens: BigInt(standard),
  cacheMissInputTokens: BigInt(standard),
  cacheReadInputTokens: BigInt(cacheRead),
  cacheCreationInputTokens: BigInt(cacheWrite),
  cacheCreation5mInputTokens: 0n,
  cacheCreation1hInputTokens: 0n,
  reasoningOutputTokens: BigInt(reasoning),
  billableInputTokens: BigInt(input),
  billableOutputTokens: BigInt(output),
});

const costFields = ({ inputCost, outputCost, totalCost }) => ({
  estimatedApiInputCost: inputCost,
  estimatedApiStandardInputCost: inputCost,
  estimatedApiCacheReadInputCost: inputCost == null ? null : 0,
  estimatedApiCacheCreationInputCost: inputCost == null ? null : 0,
  estimatedApiCacheCreation5mInputCost: inputCost == null ? null : 0,
  estimatedApiCacheCreation1hInputCost: inputCost == null ? null : 0,
  estimatedApiOutputCost: outputCost,
  estimatedApiReasoningOutputCost: outputCost == null ? null : 0,
  estimatedApiTotalCost: totalCost,
});

const facetData = ({
  bucketStart,
  identity,
  input,
  output,
  standard,
  cacheRead = 0,
  cacheWrite = 0,
  reasoning = 0,
  cacheState,
  status,
  currency,
  inputCost,
  outputCost,
  totalCost,
  missing = [],
}) => ({
  bucketStart,
  facetKey: opaqueKey('fixture-facet', [identity.key, identity.billing, identity.providerOrganizationId ?? null, cacheState, status, currency, missing.join(',')]),
  identityKey: opaqueKey('identity', [identity.runtimeKind, identity.modelProvider, identity.providerName, identity.modelIdentifier, null]),
  providerKey: opaqueKey('provider', [identity.modelProvider, identity.providerName]),
  modelKey: opaqueKey('model', [identity.modelIdentifier, null]),
  runtimeKind: identity.runtimeKind,
  modelProvider: identity.modelProvider,
  providerName: identity.providerName,
  modelIdentifier: identity.modelIdentifier,
  modelValue: null,
  billing: identity.billing,
  providerOrganizationId: identity.providerOrganizationId ?? null,
  cacheState,
  pricingSummaryJson: JSON.stringify(pricingSummary({ status, currency, missing })),
  ...tokenFields({ input, output, standard, cacheRead, cacheWrite, reasoning }),
  ...costFields({ inputCost, outputCost, totalCost }),
  usageReportCount: 1n,
  latestObservedAt: new Date(bucketStart.getTime() + 12 * 3_600_000),
});

const runRecordData = ({
  runId,
  rootTeamRunId = null,
  teamName = null,
  agentName,
  memberDisplayName = null,
  runSummary,
  createdAt,
  observedAt,
  runtimeKind,
  modelProvider,
  providerName,
  modelIdentifier,
  input,
  output,
  standard,
  cacheRead,
  reasoning,
  inputCost,
  outputCost,
  totalCost,
  status = 'estimated',
  missing = [],
}) => ({
  runId,
  revision: 1n,
  persistedAt: observedAt,
  rootTeamRunId,
  rootAttributionStatus: rootTeamRunId ? 'single' : 'unknown',
  agentDefinitionId: null,
  workspaceId: 'e2e-workspace',
  taskId: null,
  teamName,
  agentName,
  runSummary,
  runCreatedAt: createdAt,
  memberDisplayName,
  firstObservedAt: createdAt ?? observedAt,
  latestObservedAt: observedAt,
  latestObservationGeneration: 0,
  latestObservationOrdinal: 1n,
  usageReportCount: 3n,
  ...tokenFields({ input, output, standard, cacheRead, reasoning }),
  ...costFields({ inputCost, outputCost, totalCost }),
  cacheState: cacheRead > 0 ? 'positive' : 'zero_reported',
  currency: 'USD',
  apiCostStatus: status,
  pricingSummaryJson: JSON.stringify(pricingSummary({ status, currency: 'USD', missing })),
  qualityFlagsJson: '[]',
  latestRuntimeKind: runtimeKind,
  latestModelProvider: modelProvider,
  latestProviderName: providerName,
  latestModelIdentifier: modelIdentifier,
  latestModelValue: null,
  identitySummaryJson: JSON.stringify(identitySummary({
    runtimeKind,
    modelProvider,
    providerName,
    modelIdentifier,
    rootTeamRunId,
  })),
  latestPromptTokens: 256n,
  effectiveContextWindowTokens: 128_000n,
  contextWindowUsagePercent: 0.2,
  snapshotSeriesStateJson: '[]',
  recentIdempotencyDigestsJson: '[]',
});

/** The run's one row, with all of its record's usage. `unpricedTokens` null: nobody knows how many tokens had no price. */
const runRowData = (record, identity, unpricedTokens) => ({
  unpricedTokens,
  runId: record.runId, runtimeModelKey: runtimeModelKey(identity), runtimeKind: identity.runtimeKind, modelProvider: identity.modelProvider,
  providerName: identity.providerName, modelIdentifier: identity.modelIdentifier, billing: identity.billing, providerOrganizationId: identity.providerOrganizationId ?? null,
  firstObservedAt: record.firstObservedAt, modelCallCount: record.usageReportCount, cacheState: record.cacheState, pricingSummaryJson: record.pricingSummaryJson,
  ...Object.fromEntries(['accountingInputTokens', 'accountingOutputTokens', 'standardInputTokens', 'cacheReadInputTokens', 'cacheCreationInputTokens',
    'cacheCreation5mInputTokens', 'cacheCreation1hInputTokens', 'reasoningOutputTokens', 'estimatedApiInputCost', 'estimatedApiStandardInputCost',
    'estimatedApiCacheReadInputCost', 'estimatedApiCacheCreationInputCost', 'estimatedApiCacheCreation5mInputCost', 'estimatedApiCacheCreation1hInputCost',
    'estimatedApiOutputCost', 'estimatedApiReasoningOutputCost', 'estimatedApiTotalCost'].map((name) => [name, record[name]])),
});

/**
 * Where the fixture's days fall for a given `now` (autobyteus-426 REQ-021: any day of the month). Coverage starts after
 * the 1st of the current month when the month has room for it (This month partly covered, Last month before tracking).
 * The three partial-pricing buckets always land on three distinct days inside [coverageStart, today]: on the 1st to the
 * 4th the current month has no room for them after a start inside it, so coverage starts four days back, in the
 * previous month (This month fully covered, Last month partly covered).
 */
export const tokenStatisticsFixturePlan = (now) => {
  const today = dayStart(now);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const dayOfMonth = today.getUTCDate();
  const coverageStart = dayOfMonth >= 5 ? addDays(monthStart, Math.min(11, dayOfMonth - 3) - 1) : addDays(today, -4);
  const fixtureDays = Math.round((today.getTime() - coverageStart.getTime()) / 86_400_000) + 1;
  const coverageBeforeMonth = coverageStart < monthStart;
  return {
    today, monthStart, dayOfMonth, coverageStart, fixtureDays,
    partialDays: [1, 2, 3].map((offset) => addDays(coverageStart, offset)),
    singleDay: addDays(coverageStart, Math.min(4, fixtureDays - 1)),
    coverageBeforeMonth,
    /** What the app says about the preset ranges for this fixture. */
    thisMonthCoverage: coverageBeforeMonth ? 'full' : 'partial',
    lastMonthCoverage: coverageBeforeMonth ? 'partial' : 'before_tracking',
  };
};

export const seedTokenStatisticsFixture = async ({ serverDir, databaseUrl, now = new Date() }) => {
  const require = createRequire(path.join(serverDir, 'package.json'));
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  const plan = tokenStatisticsFixturePlan(now);
  const { today, monthStart, dayOfMonth, coverageStart, fixtureDays } = plan;

  // Who paid: a key of no Key Vault, a subscription, nobody (a local model), and a runtime that cannot tell.
  const identities = {
    complete: { key: 'complete', runtimeKind: 'autobyteus', modelProvider: 'OPENAI', providerName: 'OpenAI E2E', modelIdentifier: 'gpt-e2e-complete', billing: 'per_token' },
    partial: { key: 'partial', runtimeKind: 'claude_agent_sdk', modelProvider: 'ANTHROPIC', providerName: 'Partial E2E', modelIdentifier: 'claude-e2e-partial', billing: 'per_token' },
    subscription: { key: 'subscription', runtimeKind: 'codex_app_server', modelProvider: 'OPENAI', providerName: 'Subscription E2E', modelIdentifier: 'gpt-e2e-subscription', billing: 'subscription' },
    local: { key: 'local', runtimeKind: 'autobyteus', modelProvider: 'OLLAMA', providerName: 'Local E2E', modelIdentifier: 'local-e2e', billing: 'local' },
    zero: { key: 'zero', runtimeKind: 'autobyteus', modelProvider: 'OPENAI', providerName: 'Zero Cache E2E', modelIdentifier: 'gpt-e2e-zero-cache', billing: 'per_token' },
    notReported: { key: 'not-reported', runtimeKind: 'autobyteus', modelProvider: 'OPENAI', providerName: 'No Cache Report E2E', modelIdentifier: 'gpt-e2e-no-cache-report', billing: 'per_token' },
    unknown: { key: 'unknown', runtimeKind: 'antigravity_cli', modelProvider: 'CUSTOM', providerName: 'Unknown Cache E2E', modelIdentifier: 'custom-e2e-unknown-cache', billing: 'unknown' },
  };

  try {
    await prisma.tokenUsageAnalyticsCoverage.create({ data: { id: 1, coverageStart, billingRecordedFrom: coverageStart } });
    for (let index = 0; index < fixtureDays; index += 1) {
      const bucketStart = addDays(coverageStart, index);
      await prisma.tokenUsageAnalyticsDailyFacet.create({ data: facetData({
        bucketStart,
        identity: identities.complete,
        input: 1_000 + index * 10,
        output: 250 + index,
        standard: 600 + index * 10,
        cacheRead: 400,
        reasoning: 50,
        cacheState: 'positive',
        status: 'estimated',
        currency: 'USD',
        inputCost: 0.01 + index * 0.001,
        outputCost: 0.02,
        totalCost: 0.03 + index * 0.001,
      }) });
    }

    for (const [index, bucketStart] of plan.partialDays.entries()) {
      const priced = index !== 1;
      await prisma.tokenUsageAnalyticsDailyFacet.create({ data: facetData({
        bucketStart,
        identity: { ...identities.partial, key: `${identities.partial.key}-${index}` },
        input: 500,
        output: 100,
        standard: 500,
        cacheState: 'not_reported',
        status: priced ? 'estimated' : 'price_missing',
        currency: priced ? 'USD' : null,
        inputCost: priced ? 0.01 : null,
        outputCost: priced ? 0.02 : null,
        totalCost: priced ? 0.03 : null,
        missing: priced ? [] : ['standard_input_price', 'output_price'],
      }) });
    }

    const singleDay = plan.singleDay;
    const additional = [
      facetData({ bucketStart: singleDay, identity: identities.subscription, input: 300, output: 60, standard: 300, cacheState: 'not_reported', status: 'estimated', currency: 'USD', inputCost: 0.50, outputCost: 0.75, totalCost: 1.25 }),
      facetData({ bucketStart: singleDay, identity: identities.local, input: 400, output: 80, standard: 400, cacheState: 'unsupported_or_local', status: 'local_no_api_bill', currency: null, inputCost: null, outputCost: null, totalCost: null }),
      facetData({ bucketStart: singleDay, identity: identities.zero, input: 500, output: 100, standard: 500, cacheState: 'zero_reported', status: 'estimated', currency: 'USD', inputCost: 0.01, outputCost: 0.01, totalCost: 0.02 }),
      facetData({ bucketStart: singleDay, identity: identities.notReported, input: 500, output: 100, standard: 500, cacheState: 'not_reported', status: 'estimated', currency: 'USD', inputCost: 0.01, outputCost: 0.01, totalCost: 0.02 }),
      facetData({ bucketStart: singleDay, identity: identities.unknown, input: 500, output: 100, standard: 500, cacheState: 'unknown', status: 'price_missing', currency: null, inputCost: null, outputCost: null, totalCost: null, missing: ['standard_input_price', 'output_price'] }),
    ];
    for (const data of additional) await prisma.tokenUsageAnalyticsDailyFacet.create({ data });

    const teamRunId = 'e2e-team-run-001';
    const createdAt = addDays(today, -4);
    const observedAt = addDays(today, -1);
    const runs = [
      [identities.subscription, { runId: 'e2e-team-member-a', rootTeamRunId: teamRunId, teamName: 'E2E Product Team', agentName: 'Researcher', memberDisplayName: '/researcher', runSummary: 'Evidence review', createdAt, observedAt, input: 900, output: 300, standard: 500, cacheRead: 400, reasoning: 80, inputCost: 0.20, outputCost: 0.30, totalCost: 0.50 }],
      [identities.partial, { runId: 'e2e-team-member-b', rootTeamRunId: teamRunId, teamName: 'E2E Product Team', agentName: 'Writer', memberDisplayName: '/writer', runSummary: 'Validation report', createdAt, observedAt, input: 600, output: 200, standard: 500, cacheRead: 100, reasoning: 40, inputCost: 0.10, outputCost: 0.20, totalCost: 0.30, status: 'partial_price_missing', missing: ['cache_read_input_price'] }, 100n],
      [identities.complete, { runId: 'e2e-standalone', agentName: 'Standalone Assistant', runSummary: 'Fallback creation evidence', createdAt: null, observedAt: addDays(today, -5), input: 300, output: 100, standard: 250, cacheRead: 50, reasoning: 20, inputCost: 0.05, outputCost: 0.05, totalCost: 0.10 }],
    ];
    // The third entry is the row's count of tokens without a price: 0 unless it says something else.
    // Runs whose billed cost is empty: a subscription, and runs that nobody knows who paid (all usage from before billing was recorded).
    const usedOn = { createdAt: null, observedAt: addDays(today, -5), input: 200, output: 50, standard: 200, cacheRead: 0, reasoning: 0 };
    runs.push(
      [identities.unknown, { ...usedOn, runId: 'e2e-unknown-small', agentName: 'Unknown billing, small', runSummary: null, inputCost: 0.03, outputCost: 0.04, totalCost: 0.07, status: 'mixed' }, null],
      [identities.unknown, { ...usedOn, runId: 'e2e-unknown-large', agentName: 'Unknown billing, large', runSummary: null, inputCost: 4, outputCost: 5.02, totalCost: 9.02 }],
      [identities.subscription, { ...usedOn, runId: 'e2e-subscription', agentName: 'Subscription only', runSummary: null, inputCost: 1.2, outputCost: 1.2, totalCost: 2.4 }],
    );
    for (const [identity, run, unpricedTokens = 0n] of runs) {
      const record = runRecordData({ ...identity, ...run });
      await prisma.tokenUsageRunRecord.create({ data: record });
      await prisma.tokenUsageRunRuntimeModel.create({ data: runRowData(record, identity, unpricedTokens) });
      // Each run was used on one day.
      await prisma.tokenUsageRunDay.create({ data: { runId: run.runId, day: run.observedAt } });
    }

    return {
      now: today.toISOString(),
      monthStart: monthStart.toISOString(),
      dayOfMonth,
      coverageStart: coverageStart.toISOString(),
      fixtureDays,
      partialDays: plan.partialDays.map((day) => day.toISOString()),
      coverageBeforeMonth: plan.coverageBeforeMonth,
      thisMonthCoverage: plan.thisMonthCoverage,
      lastMonthCoverage: plan.lastMonthCoverage,
      identities,
      /** The day of the Team's usage, and a later day without usage. */
      teamUseDay: observedAt.toISOString().slice(0, 10),
      runRange: { start: addDays(today, -7).toISOString().slice(0, 10), end: today.toISOString().slice(0, 10) },
      teamRunId,
      /** Runs by estimated cost, the highest first: billed amounts, then a subscription's, then unknown billing. */
      runsByCost: ['E2E Product Team', 'Standalone Assistant', 'Subscription only', 'Unknown billing, large', 'Unknown billing, small'],
    };
  } finally {
    await prisma.$disconnect();
  }
};
