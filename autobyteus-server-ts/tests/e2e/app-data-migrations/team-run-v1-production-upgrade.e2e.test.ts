import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PrismaClient } from "@prisma/client";
import { afterEach, describe, expect, it } from "vitest";
import { EMBEDDED_SERVER_PLATFORM_FATAL_PROTOCOL } from "../../../src/startup/embedded-server-platform-fatal.js";
import { runMigrations } from "../../../src/startup/migrations.js";
import {
  buildCurrentTokenUsagePayload,
  createCurrentTokenUsageTestHarness,
} from "../../helpers/token-usage-run-record-fixtures.js";
import {
  createSanitizedTestEnvironment,
  executeGraphql,
  removeOwnedTestRuntime,
  resolveTestDatabaseLocation,
  serverRoot,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { restoreByMemberMessage } from "../helpers/restore-by-member-message.js";

type RunningTestServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type DatabaseLocation = ReturnType<typeof resolveTestDatabaseLocation>;

type MigrationStatus = {
  migrationId: string;
  status: string;
  recoveryAction: "MANUAL_RETRY" | "RESTART_TO_RETRY" | "NONE";
  canRetry: boolean;
  attempts: number;
  summary: string | null;
  errorMessage: string | null;
  logPath: string | null;
};

type ExecutionCounts = {
  scannedCount: number;
  migratedCount: number;
  skippedCount: number;
  failedCount: number;
};

type AttemptLogDetail = {
  itemId: string;
  status: string;
  message: string | null;
};

const V1_PROMOTION_MIGRATION_ID = "20260814_team_run_execution_tree_v1";
const TEAM_AGENT_MEMORY_LAYOUT_MIGRATION_ID = "20260823_repair_team_agent_memory_layout";
const V2_MIGRATION_ID = "20260824_team_run_execution_tree_v2";
// Converts an Org-like released Team (a Team member inside the root) into an AgentOrg V1 package.
const FLAT_FAMILIES_MIGRATION_ID = "20260901_agent_org_flat_team_families_v1";
const TASK_AGENT_OWN_RUN_MIGRATION_ID = "20261017_task_agent_own_run_v1";
const APPEND_ONLY_MESSAGE_LOGS_MIGRATION_ID = "20261018_append_only_message_logs_v1";
const DELEGATED_COPY_OWN_FILE_MIGRATION_ID = "20261019_delegated_copy_own_file_complete_v1";
const TOKEN_USAGE_CONSOLIDATION_MIGRATION_ID = "20260819_token_usage_run_records_v1";
const HISTORICAL_AUDIT_SENTINEL_MIGRATION_ID = "20260730_token_usage_provider_name_snapshot_backfill";
const REMOVED_CANONICAL_MIGRATION_ID = "20260801_team_canonical_identity";
const SUMMARY_SCHEMA_MIGRATION_ID = "20260820090000_redesign_app_data_migration_summary";
const PRODUCTION_PROFILE = path.resolve(process.env.HOME ?? "", ".autobyteus/server-data");
const WITHDRAWN_AUDIT_BOUND_BYTES = 64 * 1024;

const RELEASED_COHORT = Object.freeze([
  ["20260727_custom_provider_v1_secret_migration", "SUCCEEDED"],
  ["20260706_remove_global_skill_discovery_mode", "SUCCEEDED"],
  ["20260517_team_run_metadata_member_tree", "SUCCEEDED"],
  ["20260731_remove_external_runtime_working_context_snapshots", "SUCCEEDED"],
  ["20260617_raw_trace_rotation_layout", "SUCCEEDED"],
  ["20260707_raw_trace_active_file_name", "SUCCEEDED"],
  ["20260731_migrate_native_working_context_snapshots_v5", "SUCCEEDED_WITH_WARNINGS"],
  ["20260701_team_communication_projection_addresses", "SUCCEEDED_WITH_WARNINGS"],
  ["20260730_token_usage_custom_provider_model_value_backfill", "SUCCEEDED"],
  ["20260730_token_usage_provider_name_snapshot_backfill", "SUCCEEDED"],
  ["20260623_remove_self_evolution_run_metadata", "SUCCEEDED"],
  ["20260521_team_run_history_index_v2", "SUCCEEDED"],
  ["20260521_run_history_index_v2", "SUCCEEDED_WITH_WARNINGS"],
  ["20260803_custom_provider_readable_identity", "SUCCEEDED_WITH_WARNINGS"],
] as const);

const ownedServers = new Set<RunningTestServer>();
const ownedTargets: Array<{ runtimeRoot: string; database: DatabaseLocation }> = [];

const json = (filePath: string, value: unknown): void => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
};

const productionProfileMetadata = (): Record<string, number | boolean> => {
  try {
    const stat = fs.lstatSync(PRODUCTION_PROFILE);
    return {
      exists: true,
      device: stat.dev,
      inode: stat.ino,
      mode: stat.mode,
      size: stat.size,
      modifiedAtMs: stat.mtimeMs,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { exists: false };
    throw error;
  }
};

const makeTarget = (label: string) => {
  const suffix = `${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const runtimeRoot = path.join(testRuntimeRoot, `${label}-${suffix}`);
  const database = resolveTestDatabaseLocation(`file:./db/${label}-${suffix}.db`);
  const isolatedHome = path.join(runtimeRoot, "isolated-home");
  const resolvedRuntime = path.resolve(runtimeRoot);
  expect(resolvedRuntime).not.toBe(PRODUCTION_PROFILE);
  expect(resolvedRuntime.startsWith(`${PRODUCTION_PROFILE}${path.sep}`)).toBe(false);
  ownedTargets.push({ runtimeRoot, database });
  return { runtimeRoot, database, isolatedHome };
};

const deploySchema = (database: DatabaseLocation): void => runMigrations({
  appRoot: serverRoot,
  databaseUrl: database.databaseUrl,
});

const formatSummary = (counts: ExecutionCounts): string =>
  `Scanned ${counts.scannedCount}; migrated ${counts.migratedCount}; skipped ${counts.skippedCount}; failed ${counts.failedCount}.`;

const prepareReleasedSummarySchema = (database: DatabaseLocation): void => {
  deploySchema(database);
  const sqlite = new DatabaseSync(database.databasePath);
  try {
    sqlite.exec("BEGIN IMMEDIATE");
    sqlite.exec(
      `ALTER TABLE app_data_migration_records RENAME COLUMN summary TO summary_json`,
    );
    const removed = sqlite.prepare(
      `DELETE FROM _prisma_migrations WHERE migration_name = ?`,
    ).run(SUMMARY_SCHEMA_MIGRATION_ID);
    expect(removed.changes).toBe(1);
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    throw error;
  } finally {
    sqlite.close();
  }
};

/**
 * The migration ledger of the modeled release, written row by row from `RELEASED_COHORT` (what that release ran): a
 * faithful ledger built by hand, which `faithful-upgrade-ledger.ts` (a first start, then rows removed) could not make for a
 * release whose cohort is not a prefix of this build's registration order (TESTING.md; autobyteus-546 A10).
 */
const seedReleasedLedger = async (
  database: DatabaseLocation,
  runtimeRoot: string,
): Promise<{
  migrationId: string;
  summary: string;
  legacySummaryJson: string;
  logPath: string;
  logBytes: Buffer;
}> => {
  const startedAt = "2026-08-17T09:00:00.000Z";
  const completedAt = "2026-08-17T09:00:01.000Z";
  const historicalSummary = {
    scannedCount: 1,
    migratedCount: 1,
    skippedCount: 0,
    failedCount: 0,
    details: [{
      itemId: "accepted-historical-audit-sentinel",
      status: "MIGRATED",
      message: `accepted-unchanged:${"s".repeat(WITHDRAWN_AUDIT_BOUND_BYTES)}`,
    }],
  };
  const historicalLogPath = path.join(runtimeRoot, "historical-audit", "released-provider-name.log");
  const historicalLogBytes = Buffer.from(
    `accepted historical audit log must remain byte-exact\n${"l".repeat(WITHDRAWN_AUDIT_BOUND_BYTES)}\n`,
    "utf8",
  );
  fs.mkdirSync(path.dirname(historicalLogPath), { recursive: true, mode: 0o700 });
  fs.writeFileSync(historicalLogPath, historicalLogBytes, { mode: 0o600 });
  const sqlite = new DatabaseSync(database.databasePath);
  try {
    const insert = sqlite.prepare(`
      INSERT INTO app_data_migration_records (
        migration_id, display_name, status, attempts, started_at, completed_at,
        summary_json, error_message, log_path
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const [migrationId, status] of RELEASED_COHORT) {
      const isHistoricalAuditSentinel = migrationId === HISTORICAL_AUDIT_SENTINEL_MIGRATION_ID;
      insert.run(
        migrationId,
        `Released ${migrationId}`,
        status,
        1,
        startedAt,
        completedAt,
        JSON.stringify(isHistoricalAuditSentinel ? historicalSummary : {
          scannedCount: 1,
          migratedCount: status === "SUCCEEDED" ? 1 : 0,
          skippedCount: 0,
          failedCount: status === "SUCCEEDED_WITH_WARNINGS" ? 1 : 0,
          details: [{ itemId: `released:${migrationId}`, status: status === "SUCCEEDED" ? "MIGRATED" : "FAILED", message: "synthetic released cohort evidence" }],
        }),
        status === "SUCCEEDED_WITH_WARNINGS" ? "synthetic released warning" : null,
        isHistoricalAuditSentinel
          ? historicalLogPath
          : `/synthetic/released/${migrationId}.log`,
      );
    }
    insert.run(
      REMOVED_CANONICAL_MIGRATION_ID,
      "Removed canonical identity migration",
      "FAILED",
      6,
      startedAt,
      completedAt,
      JSON.stringify({ scannedCount: 1, migratedCount: 0, skippedCount: 0, failedCount: 1, details: [] }),
      "historical unpublished failure remains inert",
      "/synthetic/released/removed-canonical.log",
    );
  } finally {
    sqlite.close();
  }
  const legacySummaryJson = JSON.stringify(historicalSummary);
  return {
    migrationId: HISTORICAL_AUDIT_SENTINEL_MIGRATION_ID,
    summary: formatSummary(historicalSummary),
    legacySummaryJson,
    logPath: historicalLogPath,
    logBytes: historicalLogBytes,
  };
};

const readMigrationLedger = (databasePath: string): Array<Record<string, unknown>> => {
  const database = new DatabaseSync(databasePath, { readOnly: true });
  try {
    const columns = database.prepare(`PRAGMA table_info('app_data_migration_records')`)
      .all() as unknown as Array<{ name: string }>;
    const summaryColumn = columns.some(({ name }) => name === "summary")
      ? "summary"
      : "summary_json";
    return database.prepare(`
      SELECT migration_id, display_name, status, attempts, started_at, completed_at,
             ${summaryColumn} AS summary, error_message, log_path, created_at, updated_at
        FROM app_data_migration_records
       ORDER BY id ASC
    `).all() as unknown as Array<Record<string, unknown>>;
  } finally {
    database.close();
  }
};

// This migration fixture exercises the General process history contract. Application provenance
// would require a real current package and durable binding, which is outside this migration's
// purpose and must not be synthesized because SR-005 intentionally fails closed on it.
const GENERAL_PROCESS_APPLICATION_BINDING = null;

const ROOT_COORDINATOR_CONFIGURATION = Object.freeze({
  runtimeKind: "autobyteus",
  llmModelIdentifier: "gpt-5.6-luna",
  autoExecuteTools: false,
  skillAccessMode: "PRELOADED_ONLY",
  llmConfig: { temperature: 0.15 },
  workspaceRootPath: "/tmp/autobyteus-team-v1-root-workspace",
});

const NESTED_COORDINATOR_CONFIGURATION = Object.freeze({
  runtimeKind: "autobyteus",
  llmModelIdentifier: "gpt-5.6-luna",
  autoExecuteTools: true,
  skillAccessMode: "NONE",
  llmConfig: null,
  workspaceRootPath: "/tmp/autobyteus-team-v1-nested-workspace",
});

const predecessorAddress = (
  rootTeamRunId: string,
  memberAddress: string,
  taskAgentRunId: string | null = null,
) => ({
  rootTeamRunId,
  taskTeamRunIds: [],
  memberAddress,
  taskAgentRunId,
});

const agent = (
  memberPath: string[],
  memberRunId: string,
  configuration: typeof ROOT_COORDINATOR_CONFIGURATION | typeof NESTED_COORDINATOR_CONFIGURATION,
) => ({
  memberKind: "agent",
  memberRouteKey: memberPath.join("/"),
  memberPath,
  memberName: memberPath.at(-1),
  memberRunId,
  runtimeKind: configuration.runtimeKind,
  platformAgentRunId: null,
  agentDefinitionId: "autobyteus-memory-compactor",
  llmModelIdentifier: configuration.llmModelIdentifier,
  autoExecuteTools: configuration.autoExecuteTools,
  skillAccessMode: configuration.skillAccessMode,
  llmConfig: configuration.llmConfig,
  workspaceRootPath: configuration.workspaceRootPath,
  applicationExecutionContext: GENERAL_PROCESS_APPLICATION_BINDING,
  role: "Synthetic migration member",
  description: "Synthetic released-shape member",
});

const writeSupportedPredecessor = (runtimeRoot: string, rootTeamRunId: string) => {
  const rootDir = path.join(runtimeRoot, "memory", "agent_teams", rootTeamRunId);
  const metadata = {
    teamRunId: rootTeamRunId,
    teamDefinitionId: "synthetic-released-root-definition",
    teamDefinitionName: "Synthetic Released Team",
    coordinatorMemberRouteKey: "lead",
    createdAt: "2026-08-16T12:00:00.000Z",
    archivedAt: null,
    handoffs: [{ from: "lead", to: "research/reviewer", rules: ["Review the migration evidence."] }],
    memberTree: [
      agent(["lead"], `${rootTeamRunId}-lead-run`, ROOT_COORDINATOR_CONFIGURATION),
      {
        memberKind: "agent_team",
        memberRouteKey: "research",
        memberPath: ["research"],
        memberName: "research",
        memberRunId: `${rootTeamRunId}-wrapper-team-run`,
        teamRunId: `${rootTeamRunId}-explicit-child-team-run`,
        teamDefinitionId: "synthetic-released-child-definition",
        coordinatorMemberRouteKey: "research/reviewer",
        role: "Research",
        description: "Nested released-shape team",
        memberTree: [agent(
          ["research", "reviewer"],
          `${rootTeamRunId}-reviewer-run`,
          NESTED_COORDINATOR_CONFIGURATION,
        )],
      },
    ],
  };
  const metadataPath = path.join(rootDir, "team_run_metadata.json");
  json(metadataPath, metadata);
  const taskRecordsPath = path.join(rootDir, "task_delegation_records.json");
  const taskId = `${rootTeamRunId}-accepted-review-task`;
  const taskAgentRunId = `${rootTeamRunId}-task-reviewer-run`;
  const submissionId = `${taskId}_submission_0001`;
  json(taskRecordsPath, {
    teamRunId: rootTeamRunId,
    records: [{
      taskId,
      senderAddress: predecessorAddress(rootTeamRunId, "/lead"),
      receiverAddress: predecessorAddress(rootTeamRunId, "/research/reviewer"),
      receiverTargetKind: "agent",
      taskRun: {
        address: predecessorAddress(rootTeamRunId, "/research/reviewer", taskAgentRunId),
        startedAt: "2026-08-16T12:03:00.000Z",
      },
      content: "Review the preserved migration package.",
      referenceFiles: ["/synthetic/migration-task.md"],
      status: "accepted",
      updates: [
        {
          kind: "submission",
          submissionId,
          senderAddress: predecessorAddress(rootTeamRunId, "/research/reviewer", taskAgentRunId),
          receiverAddress: predecessorAddress(rootTeamRunId, "/lead"),
          content: "The preserved migration package is valid.",
          referenceFiles: ["/synthetic/migration-result.md"],
          createdAt: "2026-08-16T12:04:00.000Z",
        },
        {
          kind: "review",
          reviewId: `${taskId}_review_0001`,
          reviewedSubmissionId: submissionId,
          decision: "accept",
          senderAddress: predecessorAddress(rootTeamRunId, "/lead"),
          receiverAddress: predecessorAddress(rootTeamRunId, "/research/reviewer", taskAgentRunId),
          content: "Accepted migration evidence.",
          referenceFiles: [],
          createdAt: "2026-08-16T12:05:00.000Z",
        },
      ],
      createdAt: "2026-08-16T12:02:00.000Z",
    }],
  });
  json(path.join(rootDir, "team_communication_messages.json"), {
    teamRunId: rootTeamRunId,
    version: 1,
    messages: [
      {
        messageId: `${rootTeamRunId}-address-message`,
        senderAddress: { segments: [{ kind: "member", memberPath: ["lead"] }] },
        receiverAddress: { segments: [{ kind: "member", memberPath: ["research", "reviewer"] }] },
        content: "address projection",
        messageType: "agent_message",
        referenceFiles: ["/synthetic/address-evidence.md"],
        createdAt: "2026-08-16T12:01:00.000Z",
      },
      {
        messageId: `${rootTeamRunId}-run-id-message`,
        senderRunId: `${rootTeamRunId}-reviewer-run`,
        receiverRunId: `${rootTeamRunId}-lead-run`,
        senderMemberRouteKey: "research/reviewer",
        receiverMemberPath: ["lead"],
        content: "run ID projection",
        messageType: "agent_message",
        referenceFiles: ["/synthetic/run-id-evidence.md"],
        createdAt: "2026-08-16T12:02:00.000Z",
      },
    ],
  });
  const memorySentinelPath = path.join(rootDir, `${rootTeamRunId}-lead-run`, "synthetic-memory.bin");
  const orgDir = path.join(runtimeRoot, "memory", "agent_orgs", rootTeamRunId);
  fs.mkdirSync(path.dirname(memorySentinelPath), { recursive: true, mode: 0o700 });
  const memorySentinel = Buffer.from(`synthetic-memory-bytes:${rootTeamRunId}:\u0000\u0001`, "utf8");
  fs.writeFileSync(memorySentinelPath, memorySentinel, { mode: 0o600 });
  return {
    rootDir,
    orgDir,
    // The Org's direct agent is an agent unit of its own after 20261122_agent_org_units_own_runs_v1: its folder is renamed there.
    orgMemorySentinelPath: path.join(runtimeRoot, "memory", "agents", `${rootTeamRunId}-lead-run`, "synthetic-memory.bin"),
    metadataPath,
    metadataBytes: fs.readFileSync(metadataPath),
    taskRecordsPath,
    taskId,
    taskAgentRunId,
    submissionId,
    memorySentinelPath,
    memorySentinel,
  };
};

const insertTokenRow = (databasePath: string, input: {
  usageEventId: string;
  runId: string;
  rootTeamRunId: string | null;
  executionAddressJson: string | null;
  memberAgentRunId: string | null;
  memberRouteKey: string | null;
}): void => {
  const database = new DatabaseSync(databasePath);
  try {
    database.prepare(`
      INSERT INTO token_usage_ledger_events (
        usage_event_id, idempotency_key, observed_at, run_id, root_team_run_id,
        member_agent_run_id, member_route_key, runtime_kind, model_provider,
        model_identifier, model_value, ingestion_kind, usage_scope,
        reported_input_tokens, reported_output_tokens, reported_total_tokens,
        accounting_input_tokens, accounting_output_tokens, accounting_total_tokens,
        raw_usage_json, raw_event_json, quality_flags_json, pricing_status,
        api_cost_status, execution_address_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.usageEventId,
      `${input.usageEventId}:idempotency`,
      "2026-08-16T12:03:00.000Z",
      input.runId,
      input.rootTeamRunId,
      input.memberAgentRunId,
      input.memberRouteKey,
      "autobyteus",
      "OPENAI",
      "gpt-5.6-luna",
      "gpt-5.6-luna",
      "synthetic-team-v1-e2e",
      "per_turn",
      13,
      8,
      21,
      13,
      8,
      21,
      JSON.stringify({ prompt_tokens: 13, completion_tokens: 8, total_tokens: 21 }),
      JSON.stringify({ source: "synthetic-team-v1-e2e", immutable: true }),
      JSON.stringify(["synthetic_evidence"]),
      "missing",
      "price_missing",
      input.executionAddressJson,
    );
  } finally {
    database.close();
  }
};

const readSyntheticTokenRows = (databasePath: string): Array<Record<string, unknown>> => {
  const database = new DatabaseSync(databasePath, { readOnly: true });
  try {
    return database.prepare(`
      SELECT * FROM token_usage_ledger_events
       WHERE usage_event_id LIKE 'team-v1-e2e-%'
       ORDER BY id ASC
    `).all() as unknown as Array<Record<string, unknown>>;
  } finally {
    database.close();
  }
};

const readCurrentSyntheticTokenRows = (databasePath: string): Array<Record<string, unknown>> => {
  const database = new DatabaseSync(databasePath, { readOnly: true });
  try {
    return database.prepare(`
      SELECT run_id, root_team_run_id, root_attribution_status, usage_report_count,
             accounting_input_tokens, accounting_output_tokens, accounting_total_tokens
        FROM token_usage_run_records
       WHERE run_id LIKE 'team-v1-%'
       ORDER BY run_id ASC
    `).all() as unknown as Array<Record<string, unknown>>;
  } finally {
    database.close();
  }
};

const seedScenario = async (target: ReturnType<typeof makeTarget>, warning: boolean) => {
  fs.mkdirSync(target.isolatedHome, { recursive: true, mode: 0o700 });
  prepareReleasedSummarySchema(target.database);
  const historicalAudit = await seedReleasedLedger(target.database, target.runtimeRoot);
  const rootTeamRunId = warning ? "team-v1-warning-root" : "team-v1-supported-root";
  const supported = writeSupportedPredecessor(target.runtimeRoot, rootTeamRunId);
  insertTokenRow(target.database.databasePath, {
    usageEventId: `team-v1-e2e-${warning ? "warning" : "supported"}-direct`,
    runId: `${rootTeamRunId}-lead-run`,
    rootTeamRunId,
    executionAddressJson: JSON.stringify({
      rootTeamRunId,
      taskTeamRunIds: [],
      memberAddress: "/lead",
      taskAgentRunId: null,
    }),
    memberAgentRunId: `${rootTeamRunId}-lead-run`,
    memberRouteKey: "lead",
  });
  let warningEvidence: null | { path: string; bytes: Buffer; historyPath: string; historyBytes: Buffer } = null;
  if (warning) {
    const invalidRoot = path.join(target.runtimeRoot, "memory", "agent_teams", "team-v1-preserved-warning-root");
    const invalidPath = path.join(invalidRoot, "team_run_metadata.json");
    const invalidBytes = Buffer.from('{"schemaVersion":3,"broken":true,"sentinel":"pre-mutation"}\n', "utf8");
    fs.mkdirSync(invalidRoot, { recursive: true, mode: 0o700 });
    fs.writeFileSync(invalidPath, invalidBytes, { mode: 0o600 });
    const historyPath = path.join(target.runtimeRoot, "memory", "team_run_history_index.json");
    const historyBytes = Buffer.from('{"not":"a valid history index","sentinel":"history-warning"}\n', "utf8");
    fs.mkdirSync(path.dirname(historyPath), { recursive: true, mode: 0o700 });
    fs.writeFileSync(historyPath, historyBytes, { mode: 0o600 });
    insertTokenRow(target.database.databasePath, {
      usageEventId: "team-v1-e2e-warning-unsupported",
      runId: "team-v1-warning-unsupported-run",
      rootTeamRunId: "team-v1-preserved-warning-root",
      executionAddressJson: "not-json",
      memberAgentRunId: "team-v1-warning-unsupported-run",
      memberRouteKey: "unknown",
    });
    warningEvidence = { path: invalidPath, bytes: invalidBytes, historyPath, historyBytes };
  }
  const historicalAuditRecord = readMigrationLedger(target.database.databasePath)
    .find(({ migration_id }) => migration_id === historicalAudit.migrationId);
  expect(historicalAuditRecord).toBeDefined();
  return {
    rootTeamRunId,
    supported,
    warningEvidence,
    historicalAudit: { ...historicalAudit, record: historicalAuditRecord! },
  };
};

const migrationStatuses = async (serverUrl: string): Promise<MigrationStatus[]> => {
  const result = await executeGraphql<{ getAppDataMigrations: MigrationStatus[] }>(serverUrl, `
    query TeamRunV1MigrationStatuses {
      getAppDataMigrations {
        migrationId status recoveryAction canRetry attempts summary errorMessage logPath
      }
    }
  `);
  return result.getAppDataMigrations;
};

const promotionStatus = async (serverUrl: string): Promise<MigrationStatus> => {
  const statuses = await migrationStatuses(serverUrl);
  expect(statuses.map(({ migrationId }) => migrationId)).not.toContain(REMOVED_CANONICAL_MIGRATION_ID);
  const status = statuses.find(({ migrationId }) => migrationId === V1_PROMOTION_MIGRATION_ID);
  if (!status) throw new Error("TEAM_RUN_V1_PROMOTION_STATUS_MISSING");
  return status;
};

const currentTreeStatus = async (serverUrl: string): Promise<MigrationStatus> => {
  const statuses = await migrationStatuses(serverUrl);
  const status = statuses.find(({ migrationId }) => migrationId === V2_MIGRATION_ID);
  if (!status) throw new Error("TEAM_RUN_V2_MIGRATION_STATUS_MISSING");
  return status;
};

const flatFamiliesStatus = async (serverUrl: string): Promise<MigrationStatus> => {
  const statuses = await migrationStatuses(serverUrl);
  const status = statuses.find(({ migrationId }) => migrationId === FLAT_FAMILIES_MIGRATION_ID);
  if (!status) throw new Error("AGENT_ORG_FLAT_TEAM_FAMILIES_STATUS_MISSING");
  return status;
};

const taskAgentOwnRunStatus = async (serverUrl: string): Promise<MigrationStatus> => {
  const statuses = await migrationStatuses(serverUrl);
  const status = statuses.find(({ migrationId }) => migrationId === TASK_AGENT_OWN_RUN_MIGRATION_ID);
  if (!status) throw new Error("TASK_AGENT_OWN_RUN_STATUS_MISSING");
  return status;
};

const appendOnlyMessageLogsStatus = async (serverUrl: string): Promise<MigrationStatus> => {
  const statuses = await migrationStatuses(serverUrl);
  const status = statuses.find(({ migrationId }) => migrationId === APPEND_ONLY_MESSAGE_LOGS_MIGRATION_ID);
  if (!status) throw new Error("APPEND_ONLY_MESSAGE_LOGS_STATUS_MISSING");
  return status;
};

const delegatedCopyOwnFileStatus = async (serverUrl: string): Promise<MigrationStatus> => {
  const statuses = await migrationStatuses(serverUrl);
  const status = statuses.find(({ migrationId }) => migrationId === DELEGATED_COPY_OWN_FILE_MIGRATION_ID);
  if (!status) throw new Error("DELEGATED_COPY_OWN_FILE_STATUS_MISSING");
  return status;
};

const readAttemptLog = (logPath: string): {
  counts: ExecutionCounts;
  details: AttemptLogDetail[];
} => {
  const lines = fs.readFileSync(logPath, "utf8").trimEnd().split("\n");
  const statusLine = lines.find((line) => line.startsWith("statusSummary="));
  if (!statusLine) throw new Error("APP_DATA_MIGRATION_STATUS_SUMMARY_MISSING_FROM_LOG");
  const detailsIndex = lines.indexOf("details=");
  if (detailsIndex < 0) throw new Error("APP_DATA_MIGRATION_DETAILS_MARKER_MISSING_FROM_LOG");
  return {
    counts: JSON.parse(statusLine.slice("statusSummary=".length)) as ExecutionCounts,
    details: lines.slice(detailsIndex + 1).filter(Boolean).map((line) =>
      JSON.parse(line) as AttemptLogDetail),
  };
};

const expectSummaryMatchesAttemptLog = (status: MigrationStatus): ReturnType<typeof readAttemptLog> => {
  expect(status.summary).toMatch(/^Scanned \d+; migrated \d+; skipped \d+; failed \d+\.$/);
  expect(status.logPath).toEqual(expect.any(String));
  const log = readAttemptLog(status.logPath!);
  expect(status.summary).toBe(formatSummary(log.counts));
  return log;
};

const tokenConsolidationStatus = async (serverUrl: string): Promise<MigrationStatus> => {
  const statuses = await migrationStatuses(serverUrl);
  const status = statuses.find(({ migrationId }) => migrationId === TOKEN_USAGE_CONSOLIDATION_MIGRATION_ID);
  if (!status) throw new Error("TOKEN_USAGE_CONSOLIDATION_STATUS_MISSING");
  return status;
};

const expectHistoricalAuditTransitioned = async (
  serverUrl: string,
  databasePath: string,
  scenario: Awaited<ReturnType<typeof seedScenario>>,
): Promise<void> => {
  const status = (await migrationStatuses(serverUrl))
    .find(({ migrationId }) => migrationId === scenario.historicalAudit.migrationId);
  expect(status).toMatchObject({
    status: "SUCCEEDED",
    attempts: 1,
    recoveryAction: "NONE",
    canRetry: false,
    summary: scenario.historicalAudit.summary,
    logPath: scenario.historicalAudit.logPath,
  });
  expect(Buffer.byteLength(scenario.historicalAudit.legacySummaryJson, "utf8"))
    .toBeGreaterThan(WITHDRAWN_AUDIT_BOUND_BYTES);
  expect(Buffer.byteLength(status!.summary!, "utf8")).toBeLessThan(128);
  expect(status!.summary).not.toContain("accepted-historical-audit-sentinel");
  expect(readMigrationLedger(databasePath)
    .find(({ migration_id }) => migration_id === scenario.historicalAudit.migrationId))
    .toEqual({
      ...scenario.historicalAudit.record,
      summary: scenario.historicalAudit.summary,
    });
  expect(fs.readFileSync(scenario.historicalAudit.logPath))
    .toEqual(scenario.historicalAudit.logBytes);
};

const expectHealthy = async (serverUrl: string): Promise<void> => {
  const response = await fetch(`${serverUrl}/rest/health`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(expect.objectContaining({ status: "ok" }));
};

const expectTokenHistoryUnavailable = async (serverUrl: string): Promise<void> => {
  const response = await fetch(`${serverUrl}/graphql`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      query: `query DegradedTokenHistory($start: DateTime!, $end: DateTime!) {
        usageStatisticsInPeriod(startTime: $start, endTime: $end) { runtimeKind inputTokens }
      }`,
      variables: {
        start: "2026-01-01T00:00:00.000Z",
        end: "2049-01-01T00:00:00.000Z",
      },
    }),
  });
  const payload = await response.json() as { errors?: Array<{ message?: string }> };
  expect(payload.errors?.map(({ message }) => message).join("\n"))
    .toContain("TOKEN_USAGE_HISTORY_MIGRATION_REQUIRED");
};

const createCurrentAgentRun = async (serverUrl: string, runtimeRoot: string, label: string): Promise<string> => {
  const createdAgent = await executeGraphql<{ createAgentDefinition: { id: string } }>(serverUrl, `
    mutation CreateDegradedAgent($input: CreateAgentDefinitionInput!) {
      createAgentDefinition(input: $input) { id }
    }
  `, {
    input: {
      name: `${label}-${Date.now()}`,
      role: "migration validation agent",
      description: "Proves current-run admission during token-history degradation.",
      instructions: "No external work.",
      category: "api-e2e",
    },
  });
  const models = await executeGraphql<{
    providerModelCatalogSnapshots: Array<{ llmModels: Array<{ modelIdentifier: string }> }>;
  }>(serverUrl, `
    query DegradedModels($runtimeKind: String) {
      providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } }
    }
  `, { runtimeKind: "autobyteus" });
  const modelIdentifier = models.providerModelCatalogSnapshots
    .flatMap(({ llmModels: values }) => values.map(({ modelIdentifier: value }) => value))
    .find((value) => value.trim());
  expect(modelIdentifier).toBeTruthy();
  const workspaceRootPath = path.join(runtimeRoot, "degraded-current-workspace");
  fs.mkdirSync(workspaceRootPath, { recursive: true, mode: 0o700 });
  const created = await executeGraphql<{
    createAgentRun: { success: boolean; runId: string | null; message: string };
  }>(serverUrl, `
    mutation CreateDegradedAgentRun($input: CreateAgentRunInput!) {
      createAgentRun(input: $input) { success runId message }
    }
  `, {
    input: {
      agentDefinitionId: createdAgent.createAgentDefinition.id,
      workspaceRootPath,
      llmModelIdentifier: modelIdentifier,
      autoExecuteTools: false,
      runtimeKind: "autobyteus",
    },
  });
  expect(created.createAgentRun).toMatchObject({ success: true, runId: expect.any(String) });
  return created.createAgentRun.runId!;
};

const terminateAgentRun = async (serverUrl: string, runId: string): Promise<void> => {
  const terminated = await executeGraphql<{ terminateAgentRun: { success: boolean } }>(serverUrl, `
    mutation TerminateDegradedAgentRun($runId: String!) {
      terminateAgentRun(agentRunId: $runId) { success }
    }
  `, { runId });
  expect(terminated.terminateAgentRun.success).toBe(true);
};

/**
 * Restores a stopped run as the app does: a message to one of its own members on its view (autobyteus-461 CR-461-008: the
 * Team and Org restore mutations are gone). The answer keeps the removed mutation's shape for the assertions: a refusal's
 * text is the view's or the message's error. A run whose config cannot be read gets a placeholder member: the view refuses it.
 */
const restoreByMessage = async (serverUrl: string, kind: "team" | "org", runId: string) => {
  const memberRunId = await (kind === "team"
    ? executeGraphql<any>(serverUrl, "query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}", { id: runId })
      .then((data) => data.getTeamRunResumeConfig.executionTree.root_team.members[0].agent_run_id as string)
    : executeGraphql<any>(serverUrl, "query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}", { id: runId })
      .then((data) => data.getAgentOrgRunConfig.executionTree.rootOrg.members[0].agentRunId as string)).catch(() => "unreadable-run-member");
  try {
    await restoreByMemberMessage({ url: serverUrl, gql: (query, variables) => executeGraphql<any>(serverUrl, query, variables ?? {}), kind, runId, memberRunId, timeoutMs: 30_000 });
    return { success: true, runId, message: "" };
  } catch (error) {
    return { success: false, runId: null, message: String(error) };
  }
};
const restoreTeamRun = async (serverUrl: string, teamRunId: string) => {
  const r = await restoreByMessage(serverUrl, "team", teamRunId);
  return { restoreAgentTeamRun: { success: r.success, teamRunId: r.runId, message: r.message } };
};
const restoreOrgRun = async (serverUrl: string, orgRunId: string) => {
  const r = await restoreByMessage(serverUrl, "org", orgRunId);
  return { restoreAgentOrgRun: { success: r.success, agentOrgRunId: r.runId, message: r.message } };
};

const terminateOrgRun = async (serverUrl: string, orgRunId: string) => executeGraphql<{
  terminateAgentOrgRun: { success: boolean; agentOrgRunId: string | null };
}>(serverUrl, `
  mutation TerminateMigratedAgentOrgRun($orgRunId: String!) {
    terminateAgentOrgRun(agentOrgRunId: $orgRunId) { success agentOrgRunId }
  }
`, { orgRunId });

const countTokenRows = (databasePath: string): { legacy: number; current: number } => {
  const database = new DatabaseSync(databasePath, { readOnly: true });
  try {
    return {
      legacy: Number((database.prepare(`SELECT COUNT(*) AS count FROM token_usage_ledger_events`).get() as { count: number }).count),
      current: Number((database.prepare(`SELECT COUNT(*) AS count FROM token_usage_run_records`).get() as { count: number }).count),
    };
  } finally {
    database.close();
  }
};

/** A run's message log in the append-only layout: sealed files in index order, then the active file. */
const readMessageLog = (dir: string, baseName: string): unknown[] => {
  const names = fs.readdirSync(dir).filter((name) => new RegExp(`^${baseName}_(\\d{6}|active)\\.jsonl$`).test(name));
  const ordered = [...names.filter((name) => !name.endsWith("_active.jsonl")).sort(), ...names.filter((name) => name.endsWith("_active.jsonl"))];
  return ordered.flatMap((name) => fs.readFileSync(path.join(dir, name), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as unknown));
};

/** The end of the startup chain: the Org-like released root is an AgentOrg V1 package with all content. */
const assertAgentOrgPackage = (scenario: Awaited<ReturnType<typeof seedScenario>>): void => {
  const { rootTeamRunId, supported } = scenario;
  expect(fs.existsSync(supported.metadataPath)).toBe(false);
  // The Team family copy is retired once the Org package is admitted.
  expect(fs.existsSync(supported.rootDir)).toBe(false);
  // The chain ends with 20261122_agent_org_units_own_runs_v1 (org-teams-follow-definition, storage contract §2–§5): the Org
  // is a container; its direct agent `/lead` and its Team `/research` are runs of their own, each with `containedIn`.
  const memoryRoot = path.dirname(path.dirname(supported.orgDir));
  // The conversion keeps today's launch keys only (contract §9): the released `skillAccessMode` is dropped.
  const currentLaunch = ({ skillAccessMode: _removed, ...launch }: Record<string, unknown>) => launch;
  const tree = JSON.parse(fs.readFileSync(path.join(supported.orgDir, "agent_org_run_execution_tree.json"), "utf8"));
  const leadRun = `${rootTeamRunId}-lead-run`;
  const researchRun = `${rootTeamRunId}-explicit-child-team-run`;
  expect(tree).toEqual({
    subjectKind: "agent_org",
    createdAt: "2026-08-16T12:00:00.000Z",
    archivedAt: null,
    applicationBinding: GENERAL_PROCESS_APPLICATION_BINDING,
    // An Org rule across units stays with the container, in Org addresses.
    handoffs: [{ from: "/lead", to: "/research/reviewer", rules: ["Review the migration evidence."] }],
    rootOrg: {
      address: "/",
      orgRunId: rootTeamRunId,
      orgDefinitionId: "synthetic-released-root-definition",
      orgDefinitionName: "Synthetic Released Team",
      defaultLaunchConfiguration: currentLaunch(ROOT_COORDINATOR_CONFIGURATION),
      units: [
        { address: "/lead", kind: "agent", runId: leadRun, definitionId: "autobyteus-memory-compactor" },
        { address: "/research", kind: "agent_team", runId: researchRun, definitionId: "synthetic-released-child-definition" },
      ],
      formerUnits: [],
    },
  });
  expect(JSON.parse(fs.readFileSync(path.join(memoryRoot, "agents", leadRun, "run_metadata.json"), "utf8"))).toMatchObject({
    runId: leadRun, agentDefinitionId: "autobyteus-memory-compactor", address: "/lead", containedIn: { orgRunId: rootTeamRunId, address: "/lead" },
    runtimeKind: ROOT_COORDINATOR_CONFIGURATION.runtimeKind, llmModelIdentifier: ROOT_COORDINATOR_CONFIGURATION.llmModelIdentifier,
  });
  const research = path.join(memoryRoot, "agent_teams", researchRun);
  expect(JSON.parse(fs.readFileSync(path.join(research, "team_run_execution_tree.json"), "utf8"))).toMatchObject({
    containedIn: { orgRunId: rootTeamRunId, address: "/research" },
    applicationBinding: GENERAL_PROCESS_APPLICATION_BINDING,
    handoffs: [],
    rootTeam: {
      address: "/", teamRunId: researchRun, teamDefinitionId: "synthetic-released-child-definition", coordinatorAddress: "/reviewer",
      defaultLaunchConfiguration: currentLaunch(NESTED_COORDINATOR_CONFIGURATION),
      members: [expect.objectContaining({ address: "/reviewer", agentDefinitionId: "autobyteus-memory-compactor",
        agentRunId: `${rootTeamRunId}-reviewer-run`, launchConfiguration: currentLaunch(NESTED_COORDINATOR_CONFIGURATION) })],
    },
  });
  const own = JSON.parse(fs.readFileSync(path.join(memoryRoot, "agents", supported.taskAgentRunId!, "run_metadata.json"), "utf8"));
  expect(JSON.stringify(tree), `no stored list of delegated runs (461 contract §6); the task agent's own file: ${JSON.stringify(own).slice(0, 900)}`).not.toContain("taskExecutions");
  // A copy of the configured place `/research/reviewer`: 20261019_delegated_copy_own_file_complete_v1 records the
  // place's launch as the copy's own, with the `configured` origin, and drops the released `origin` (REQ-001, M4).
  expect(own).toMatchObject({
    runId: supported.taskAgentRunId,
    agentDefinitionId: "autobyteus-memory-compactor",
    runtimeKind: NESTED_COORDINATOR_CONFIGURATION.runtimeKind,
    llmModelIdentifier: NESTED_COORDINATOR_CONFIGURATION.llmModelIdentifier,
    llmConfig: NESTED_COORDINATOR_CONFIGURATION.llmConfig,
    autoExecuteTools: NESTED_COORDINATOR_CONFIGURATION.autoExecuteTools,
    workspaceRootPath: NESTED_COORDINATOR_CONFIGURATION.workspaceRootPath,
    // autobyteus-461 (contract E6): `taskAgent` is replaced by the run's own `address`, `launchSource` and `delegatedFrom`.
    address: "/research/reviewer",
    launchSource: { origin: "configured", fallbacks: [] },
    delegatedFrom: { delegatingRun: { kind: "agent_org", runId: rootTeamRunId } },
  });
  expect(own).not.toHaveProperty("taskAgent");
  expect(own).not.toHaveProperty("skillAccessMode");
  // The Org's log is split into its units' logs (contract §5): both lines cross units, so each is in both logs, with the
  // other side's Org address; the Org log is gone (the container has no log).
  expect(fs.readdirSync(supported.orgDir).filter((name) => name.startsWith("agent_org_communication_messages"))).toEqual([]);
  const line = (id: string, sender: string, receiver: string, content: string, file: string, counterpart: string) => expect.objectContaining({
    messageId: `${rootTeamRunId}-${id}`, senderAgentRunId: `${rootTeamRunId}-${sender}`, receiverAgentRunId: `${rootTeamRunId}-${receiver}`,
    content, referenceFiles: [file], counterpart: { address: counterpart, nodeId: null } });
  expect(readMessageLog(path.join(memoryRoot, "agents", leadRun), "communication_messages")).toEqual([
    line("address-message", "lead-run", "reviewer-run", "address projection", "/synthetic/address-evidence.md", "/research/reviewer"),
    line("run-id-message", "reviewer-run", "lead-run", "run ID projection", "/synthetic/run-id-evidence.md", "/research/reviewer"),
  ]);
  expect(readMessageLog(research, "team_communication_messages")).toEqual([
    line("address-message", "lead-run", "reviewer-run", "address projection", "/synthetic/address-evidence.md", "/lead"),
    line("run-id-message", "reviewer-run", "lead-run", "run ID projection", "/synthetic/run-id-evidence.md", "/lead"),
  ]);
  // The released Task records file stays as inert residue (contract §9).
  const tasks = JSON.parse(fs.readFileSync(path.join(supported.orgDir, "agent_org_task_delegation_records.json"), "utf8"));
  expect(tasks).toEqual({
    schemaVersion: 1,
    subjectKind: "agent_org",
    orgRunId: rootTeamRunId,
    records: [{
      taskId: supported.taskId,
      delegatorAgentRunId: `${rootTeamRunId}-lead-run`,
      recipientAddress: "/research/reviewer",
      taskExecution: { agentRunId: supported.taskAgentRunId },
      description: "Review the preserved migration package.",
      referenceFiles: ["/synthetic/migration-task.md"],
      status: "accepted",
      updates: [
        {
          submissionId: supported.submissionId,
          message: "The preserved migration package is valid.",
          referenceFiles: ["/synthetic/migration-result.md"],
          createdAt: "2026-08-16T12:04:00.000Z",
        },
        {
          reviewId: `${supported.taskId}_review_0001`,
          reviewedSubmissionId: supported.submissionId,
          decision: "accept",
          comment: "Accepted migration evidence.",
          referenceFiles: [],
          createdAt: "2026-08-16T12:05:00.000Z",
        },
      ],
      createdAt: "2026-08-16T12:02:00.000Z",
    }],
  });
  expect(fs.readFileSync(supported.orgMemorySentinelPath)).toEqual(supported.memorySentinel);
};

/** The V2 Team package the chain leaves when the Org conversion fails closed (warning case). */
const assertV2TeamPackage = (scenario: Awaited<ReturnType<typeof seedScenario>>): void => {
  expect(fs.existsSync(scenario.supported.metadataPath)).toBe(false);
  const tree = JSON.parse(fs.readFileSync(path.join(scenario.supported.rootDir, "team_run_execution_tree.json"), "utf8"));
  expect(tree).toMatchObject({
    schemaVersion: 2,
    applicationBinding: GENERAL_PROCESS_APPLICATION_BINDING,
    handoffs: [{
      from: "/lead",
      to: "/research/reviewer",
      rules: ["Review the migration evidence."],
    }],
    rootTeam: {
      address: "/",
      teamRunId: scenario.rootTeamRunId,
      coordinatorAddress: "/lead",
      defaultLaunchConfiguration: ROOT_COORDINATOR_CONFIGURATION,
      members: expect.arrayContaining([
        expect.objectContaining({
          address: "/lead",
          agentDefinitionId: "autobyteus-memory-compactor",
          agentRunId: `${scenario.rootTeamRunId}-lead-run`,
          launchConfiguration: ROOT_COORDINATOR_CONFIGURATION,
        }),
        expect.objectContaining({
          address: "/research",
          teamRunId: `${scenario.rootTeamRunId}-explicit-child-team-run`,
          coordinatorAddress: "/research/reviewer",
          defaultLaunchConfiguration: NESTED_COORDINATOR_CONFIGURATION,
          members: [expect.objectContaining({
            address: "/research/reviewer",
            agentDefinitionId: "autobyteus-memory-compactor",
            agentRunId: `${scenario.rootTeamRunId}-reviewer-run`,
            launchConfiguration: NESTED_COORDINATOR_CONFIGURATION,
          })],
          taskExecutions: [expect.objectContaining({
            address: "/research/reviewer",
            agentRunId: scenario.supported.taskAgentRunId,
            startedAt: "2026-08-16T12:03:00.000Z",
            settledAt: "2026-08-16T12:05:00.000Z",
          })],
        }),
      ]),
    },
  });
  // This root waits for the Org conversion (its tree is not in the current shape), so the append-only
  // message log conversion keeps its released JSON log unchanged and writes no append-only file (design gate:
  // WAITING_FOR_PREDECESSOR while a log-writing predecessor is pending).
  const messages = JSON.parse(fs.readFileSync(path.join(scenario.supported.rootDir, "team_communication_messages.json"), "utf8"));
  expect(readMessageLog(scenario.supported.rootDir, "team_communication_messages")).toEqual([]);
  expect(messages).toMatchObject({
    schemaVersion: 1,
    rootTeamRunId: scenario.rootTeamRunId,
    messages: [
      expect.objectContaining({
        senderAgentRunId: `${scenario.rootTeamRunId}-lead-run`,
        receiverAgentRunId: `${scenario.rootTeamRunId}-reviewer-run`,
      }),
      expect.objectContaining({
        senderAgentRunId: `${scenario.rootTeamRunId}-reviewer-run`,
        receiverAgentRunId: `${scenario.rootTeamRunId}-lead-run`,
      }),
    ],
  });
  const tasks = JSON.parse(fs.readFileSync(scenario.supported.taskRecordsPath, "utf8"));
  expect(tasks).toEqual({
    schemaVersion: 1,
    rootTeamRunId: scenario.rootTeamRunId,
    records: [{
      taskId: scenario.supported.taskId,
      delegatorAgentRunId: `${scenario.rootTeamRunId}-lead-run`,
      recipientAddress: "/research/reviewer",
      taskExecution: { agentRunId: scenario.supported.taskAgentRunId },
      description: "Review the preserved migration package.",
      referenceFiles: ["/synthetic/migration-task.md"],
      status: "accepted",
      updates: [
        {
          submissionId: scenario.supported.submissionId,
          message: "The preserved migration package is valid.",
          referenceFiles: ["/synthetic/migration-result.md"],
          createdAt: "2026-08-16T12:04:00.000Z",
        },
        {
          reviewId: `${scenario.supported.taskId}_review_0001`,
          reviewedSubmissionId: scenario.supported.submissionId,
          decision: "accept",
          comment: "Accepted migration evidence.",
          referenceFiles: [],
          createdAt: "2026-08-16T12:05:00.000Z",
        },
      ],
      createdAt: "2026-08-16T12:02:00.000Z",
    }],
  });
  expect(fs.readFileSync(scenario.supported.memorySentinelPath)).toEqual(scenario.supported.memorySentinel);
};

const assertLedgerTransition = (
  databasePath: string,
  beforeRows: Array<Record<string, unknown>>,
  statuses: MigrationStatus[],
): Array<Record<string, unknown>> => {
  const database = new DatabaseSync(databasePath, { readOnly: true });
  try {
    const columns = database.prepare(`PRAGMA table_info('app_data_migration_records')`)
      .all() as unknown as Array<{ name: string }>;
    expect(columns.map(({ name }) => name)).toContain("summary");
    expect(columns.map(({ name }) => name)).not.toContain("summary_json");
    const migration = database.prepare(
      `SELECT COUNT(*) AS count FROM _prisma_migrations WHERE migration_name = ? AND finished_at IS NOT NULL`,
    ).get(SUMMARY_SCHEMA_MIGRATION_ID) as { count: number };
    expect(Number(migration.count)).toBe(1);
  } finally {
    database.close();
  }
  const afterRows = readMigrationLedger(databasePath);
  // One new ledger row per registered migration this startup ran (not only the four Team migrations below):
  // every migration registered after the released cohort adds its own row, so the count follows the registry.
  const beforeIds = new Set(beforeRows.map(({ migration_id }) => migration_id));
  const ranNow = statuses.filter(({ migrationId, status }) => status !== "NOT_RUN" && !beforeIds.has(migrationId)).map(({ migrationId }) => migrationId);
  expect(afterRows.slice(beforeRows.length).map(({ migration_id }) => migration_id).sort()).toEqual([...ranNow].sort());
  const transitionedBeforeRows = beforeRows.map((row) => {
    if (typeof row.summary !== "string") return row;
    const legacy = JSON.parse(row.summary) as ExecutionCounts;
    return { ...row, summary: formatSummary(legacy) };
  });
  expect(afterRows.slice(0, beforeRows.length)).toEqual(transitionedBeforeRows);
  expect(afterRows.slice(beforeRows.length)).toEqual(expect.arrayContaining([
    expect.objectContaining({ migration_id: V1_PROMOTION_MIGRATION_ID, attempts: 1 }),
    expect.objectContaining({
      migration_id: TEAM_AGENT_MEMORY_LAYOUT_MIGRATION_ID,
      status: "SUCCEEDED",
      attempts: 1,
    }),
    expect.objectContaining({
      migration_id: V2_MIGRATION_ID,
      status: "SUCCEEDED",
      attempts: 1,
    }),
    expect.objectContaining({
      migration_id: TOKEN_USAGE_CONSOLIDATION_MIGRATION_ID,
      status: "SUCCEEDED",
      attempts: 1,
    }),
  ]));
  expect(afterRows.filter(({ migration_id }) => migration_id === V1_PROMOTION_MIGRATION_ID)).toHaveLength(1);
  expect(afterRows.filter(({ migration_id }) => migration_id === TEAM_AGENT_MEMORY_LAYOUT_MIGRATION_ID)).toHaveLength(1);
  expect(afterRows.filter(({ migration_id }) => migration_id === V2_MIGRATION_ID)).toHaveLength(1);
  expect(afterRows.filter(({ migration_id }) => migration_id === TOKEN_USAGE_CONSOLIDATION_MIGRATION_ID)).toHaveLength(1);
  expect(afterRows.find(({ migration_id }) => migration_id === REMOVED_CANONICAL_MIGRATION_ID)).toMatchObject({
    status: "FAILED",
    attempts: 6,
  });
  return afterRows;
};

const exerciseHistoryAndNewWork = async (
  serverUrl: string,
  runtimeRoot: string,
  scenario: Awaited<ReturnType<typeof seedScenario>>,
): Promise<void> => {
  const orgRunId = scenario.rootTeamRunId;
  const rootLaunch = {
    runtimeKind: "autobyteus",
    llmModelIdentifier: "gpt-5.6-luna",
    llmConfig: { temperature: 0.15 },
    autoExecuteTools: false,
    workspaceRootPath: "/tmp/autobyteus-team-v1-root-workspace",
  };
  const nestedLaunch = {
    runtimeKind: "autobyteus",
    llmModelIdentifier: "gpt-5.6-luna",
    llmConfig: null,
    autoExecuteTools: true,
    workspaceRootPath: "/tmp/autobyteus-team-v1-nested-workspace",
  };
  const history = await executeGraphql<{
    getAgentOrgRootHistory: Record<string, unknown> | null;
  }>(serverUrl, `
    query MigratedAgentOrgHistory($orgRunId: String!) {
      getAgentOrgRootHistory(orgRunId: $orgRunId) {
        root_subject_kind root_run_id created_at archived_at is_active org
      }
    }
  `, { orgRunId });
  expect(history.getAgentOrgRootHistory).toMatchObject({
    root_subject_kind: "agent_org",
    root_run_id: orgRunId,
    created_at: "2026-08-16T12:00:00.000Z",
    archived_at: null,
    is_active: false,
    org: {
      rootOrg: {
        address: "/",
        orgRunId,
        defaultLaunchConfiguration: rootLaunch,
        members: [
          expect.objectContaining({
            address: "/lead",
            agentDefinitionId: "autobyteus-memory-compactor",
            agentRunId: `${orgRunId}-lead-run`,
            launchConfiguration: rootLaunch,
          }),
          expect.objectContaining({
            address: "/research",
            teamRunId: `${orgRunId}-explicit-child-team-run`,
            coordinatorAddress: "/research/reviewer",
            defaultLaunchConfiguration: nestedLaunch,
            members: [expect.objectContaining({
              address: "/research/reviewer",
              agentDefinitionId: "autobyteus-memory-compactor",
              agentRunId: `${orgRunId}-reviewer-run`,
              launchConfiguration: nestedLaunch,
            })],
            // autobyteus-469 DEC-008: the task reviewer was delegated before Task records existed (this shape keeps
            // `task_delegation_records.json`); a run with no Task record is in no tree. Its folder stays (below). The stored
            // tree keeps no list of delegated runs (461 contract §6).
          }),
        ],
      },
    },
  });
  expect(JSON.stringify(history.getAgentOrgRootHistory), "the run with no Task record is in no tree").not.toContain(scenario.supported.taskAgentRunId);

  const memberReads = await executeGraphql<{
    memberHistory: { frames: unknown[] };
    getAgentOrgMemberTokenUsageSummary: {
      runId: string;
      rootTeamRunId: string | null;
      grossInputTokens: number;
      outputTokens: number;
      totalTokens: number;
    };
  }>(serverUrl, `
    query MigratedAgentOrgLead($orgRunId: String!, $memberAddress: String!, $agentRunId: String!) {
      memberHistory: agentRunHistoryPage(agentRunId: $agentRunId, root: { kind: "agent_org", runId: $orgRunId }) {
        frames
      }
      getAgentOrgMemberTokenUsageSummary(orgRunId: $orgRunId, memberAddress: $memberAddress, agentRunId: $agentRunId) {
        runId rootTeamRunId grossInputTokens outputTokens totalTokens
      }
    }
  `, { orgRunId, memberAddress: "/lead", agentRunId: `${orgRunId}-lead-run` });
  // autobyteus-688 DEC-014: the migrated lead's history reads through its Org (the one history read; the member projection is gone).
  expect(Array.isArray(memberReads.memberHistory.frames), "the migrated Org lead's history reads through its Org").toBe(true);
  // An Org member's tokens keep their exact accounting and claim no Team root.
  expect(memberReads.getAgentOrgMemberTokenUsageSummary).toEqual({
    runId: `${orgRunId}-lead-run`,
    rootTeamRunId: null,
    grossInputTokens: 13,
    outputTokens: 8,
    totalTokens: 21,
  });

  const restored = await restoreOrgRun(serverUrl, orgRunId);
  expect(restored.restoreAgentOrgRun).toMatchObject({ success: true, agentOrgRunId: orgRunId });
  const terminatedRestored = await terminateOrgRun(serverUrl, orgRunId);
  expect(terminatedRestored.terminateAgentOrgRun).toEqual({ success: true, agentOrgRunId: orgRunId });

  const createdAgent = await executeGraphql<{ createAgentDefinition: { id: string; name: string } }>(serverUrl, `
    mutation CreatePostMigrationAgent($input: CreateAgentDefinitionInput!) {
      createAgentDefinition(input: $input) { id name }
    }
  `, {
    input: {
      name: `team-v1-post-migration-agent-${Date.now()}`,
      role: "validation agent",
      description: "Synthetic post-migration Agent",
      instructions: "Accept controlled validation input without external side effects.",
      category: "api-e2e",
    },
  });
  expect(createdAgent.createAgentDefinition.id).toBeTruthy();

  const models = await executeGraphql<{
    providerModelCatalogSnapshots: Array<{ llmModels: Array<{ modelIdentifier: string }> }>;
  }>(serverUrl, `
    query PostMigrationModels($runtimeKind: String) {
      providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } }
    }
  `, { runtimeKind: "autobyteus" });
  const modelIdentifier = models.providerModelCatalogSnapshots
    .flatMap((provider) => provider.llmModels.map((model) => model.modelIdentifier))
    .find((candidate) => candidate.trim());
  expect(modelIdentifier).toBeTruthy();
  const workspaceRootPath = path.join(runtimeRoot, "synthetic-workspace");
  fs.mkdirSync(workspaceRootPath, { recursive: true, mode: 0o700 });

  const createdRun = await executeGraphql<{
    createAgentRun: { success: boolean; runId: string | null; message: string };
  }>(serverUrl, `
    mutation CreatePostMigrationAgentRun($input: CreateAgentRunInput!) {
      createAgentRun(input: $input) { success runId message }
    }
  `, {
    input: {
      agentDefinitionId: createdAgent.createAgentDefinition.id,
      workspaceRootPath,
      llmModelIdentifier: modelIdentifier,
      autoExecuteTools: false,
      runtimeKind: "autobyteus",
    },
  });
  expect(createdRun.createAgentRun).toMatchObject({ success: true, runId: expect.any(String) });
  const terminatedAgent = await executeGraphql<{ terminateAgentRun: { success: boolean } }>(serverUrl, `
    mutation TerminatePostMigrationAgent($runId: String!) {
      terminateAgentRun(agentRunId: $runId) { success }
    }
  `, { runId: createdRun.createAgentRun.runId });
  expect(terminatedAgent.terminateAgentRun.success).toBe(true);

  const createdTeam = await executeGraphql<{ createAgentTeamDefinition: { id: string } }>(serverUrl, `
    mutation CreatePostMigrationTeam($input: CreateAgentTeamDefinitionInput!) {
      createAgentTeamDefinition(input: $input) { id }
    }
  `, {
    input: {
      name: `team-v1-post-migration-team-${Date.now()}`,
      description: "Synthetic post-migration AgentTeam",
      instructions: "Coordinate deterministic validation only.",
      coordinatorMemberName: "worker",
      nodes: [{
        memberName: "worker",
        ref: createdAgent.createAgentDefinition.id,
        refScope: "SHARED",
      }],
    },
  });
  expect(createdTeam.createAgentTeamDefinition.id).toBeTruthy();

  const createdTeamRun = await executeGraphql<{
    createAgentTeamRun: { success: boolean; teamRunId: string | null; message: string };
  }>(serverUrl, `
    mutation CreatePostMigrationTeamRun($input: CreateAgentTeamRunInput!) {
      createAgentTeamRun(input: $input) { success teamRunId message }
    }
  `, {
    input: {
      teamDefinitionId: createdTeam.createAgentTeamDefinition.id,
      teamConfigs: [{
        teamAddress: "/",
        llmModelIdentifier: modelIdentifier,
        autoExecuteTools: false,
        runtimeKind: "autobyteus",
        workspaceRootPath,
      }],
      memberConfigs: [{
        memberAddress: "/worker",
        agentDefinitionId: createdAgent.createAgentDefinition.id,
        llmModelIdentifier: modelIdentifier,
        autoExecuteTools: false,
        runtimeKind: "autobyteus",
        workspaceRootPath,
      }],
    },
  });
  expect(createdTeamRun.createAgentTeamRun).toMatchObject({ success: true, teamRunId: expect.any(String) });
  const terminatedTeam = await executeGraphql<{ terminateAgentTeamRun: { success: boolean } }>(serverUrl, `
    mutation TerminatePostMigrationTeam($teamRunId: String!) {
      terminateAgentTeamRun(teamRunId: $teamRunId) { success }
    }
  `, { teamRunId: createdTeamRun.createAgentTeamRun.teamRunId });
  expect(terminatedTeam.terminateAgentTeamRun.success).toBe(true);

  const workspaceHistory = await executeGraphql<{
    listWorkspaceRunHistory: Array<{
      teamDefinitions: Array<{ runs: Array<{ teamRunId: string }> }>;
      agentDefinitions: Array<{ runs: Array<{ runId: string }> }>;
    }>;
  }>(serverUrl, `
    query PostMigrationHistory {
      listWorkspaceRunHistory(limitPerAgent: 50) {
        agentDefinitions { runs { runId } }
        teamDefinitions { runs { teamRunId } }
      }
    }
  `);
  const teamRunIds = workspaceHistory.listWorkspaceRunHistory.flatMap((workspace) =>
    workspace.teamDefinitions.flatMap((definition) => definition.runs.map((run) => run.teamRunId)));
  const agentRunIds = workspaceHistory.listWorkspaceRunHistory.flatMap((workspace) =>
    workspace.agentDefinitions.flatMap((definition) => definition.runs.map((run) => run.runId)));
  expect(teamRunIds).toContain(createdTeamRun.createAgentTeamRun.teamRunId);
  expect(agentRunIds).toContain(createdRun.createAgentRun.runId);

  // The migrated root is listed with the collaboration roots as an AgentOrg, not as a Team.
  const roots = await executeGraphql<{
    listCollaborationRootHistory: Array<{ root_subject_kind: string; root_run_id: string }>;
  }>(serverUrl, `
    query PostMigrationCollaborationRoots {
      listCollaborationRootHistory {
        ... on AgentOrgRootHistoryObject { root_subject_kind root_run_id }
        ... on AgentTeamRootHistoryObject { root_subject_kind root_run_id }
      }
    }
  `);
  expect(roots.listCollaborationRootHistory).toEqual(expect.arrayContaining([
    { root_subject_kind: "agent_org", root_run_id: orgRunId },
  ]));
  expect(roots.listCollaborationRootHistory).not.toContainEqual(
    { root_subject_kind: "agent_team", root_run_id: orgRunId },
  );
};

const startScenarioServer = async (target: ReturnType<typeof makeTarget>): Promise<RunningTestServer> => {
  const server = await startBuiltTestServer({
    runtimeRoot: target.runtimeRoot,
    databaseUrlOverride: target.database.databaseUrl,
    environment: createSanitizedTestEnvironment({ HOME: target.isolatedHome }),
  });
  ownedServers.add(server);
  return server;
};

afterEach(async () => {
  for (const server of [...ownedServers]) {
    if (server.child.exitCode === null) {
      await server.stop().catch(() => server.child.kill("SIGKILL"));
    }
    ownedServers.delete(server);
  }
  for (const target of ownedTargets.splice(0)) {
    await removeOwnedTestRuntime(target.runtimeRoot, target.database);
  }
});

/**
 * Released TeamRun V1 data started on the current build. The startup chain runs to its end:
 * V1 -> V2 -> 20260901_agent_org_flat_team_families_v1, which turns the Org-like released root
 * (a Team member inside the root) into an AgentOrg V1 package. The suite asserts that end state
 * and reads it through the AgentOrg history, projection, token and restore APIs.
 *
 * The warning case also seeds a team_run_history_index.json whose JSON is not an index. No released
 * build writes that (every released writer replaced the index atomically with an array of rows), so
 * it is synthetic corruption outside the supported upgrade population. Its current contract is fail
 * closed: the flat-families migration stops with RESTART_TO_RETRY before converting anything, the
 * released root stays a byte-identical V2 Team package, and the index bytes are kept for correction.
 */
describe("TeamRun released-shape production upgrade to the current AgentOrg end state through actual startup", () => {
  it("migrates the exact supported cohort, serves history and new work, and remains immutable on relaunch", async () => {
    const productionBefore = productionProfileMetadata();
    const target = makeTarget("team-v1-supported-startup");
    const scenario = await seedScenario(target, false);
    const ledgerBefore = readMigrationLedger(target.database.databasePath);
    const tokensBefore = readSyntheticTokenRows(target.database.databasePath);
    expect(ledgerBefore).toHaveLength(RELEASED_COHORT.length + 1);

    const first = await startScenarioServer(target);
    await expectHealthy(first.serverUrl);
    const status = await promotionStatus(first.serverUrl);
    expect(status).toMatchObject({ status: "SUCCEEDED", attempts: 1, errorMessage: null });
    expect(expectSummaryMatchesAttemptLog(status).counts.failedCount).toBe(0);
    expect(await currentTreeStatus(first.serverUrl)).toMatchObject({
      status: "SUCCEEDED",
      attempts: 1,
      errorMessage: null,
    });
    expect(await flatFamiliesStatus(first.serverUrl)).toMatchObject({
      status: "SUCCEEDED",
      attempts: 1,
      errorMessage: null,
    });
    expect(first.output()).toContain("Server listening on");
    expect(first.output()).not.toContain(EMBEDDED_SERVER_PLATFORM_FATAL_PROTOCOL);
    assertAgentOrgPackage(scenario);
    const ledgerAfterFirst = assertLedgerTransition(target.database.databasePath, ledgerBefore, await migrationStatuses(first.serverUrl));
    expect(readSyntheticTokenRows(target.database.databasePath)).toEqual([]);
    // Org members keep their accounting; the Team-root claim is cleared (an Org is not a Team root).
    expect(readCurrentSyntheticTokenRows(target.database.databasePath)).toEqual([
      expect.objectContaining({
        run_id: `${scenario.rootTeamRunId}-lead-run`,
        root_team_run_id: null,
        root_attribution_status: "unknown",
        usage_report_count: 1,
        accounting_input_tokens: 13,
        accounting_output_tokens: 8,
        accounting_total_tokens: 21,
      }),
    ]);
    expect(tokensBefore).toHaveLength(1);
    await exerciseHistoryAndNewWork(first.serverUrl, target.runtimeRoot, scenario);

    await first.stop();
    ownedServers.delete(first);
    const second = await startScenarioServer(target);
    await expectHealthy(second.serverUrl);
    expect(await promotionStatus(second.serverUrl)).toMatchObject({ status: "SUCCEEDED", attempts: 1 });
    expect(await currentTreeStatus(second.serverUrl)).toMatchObject({ status: "SUCCEEDED", attempts: 1 });
    expect(await flatFamiliesStatus(second.serverUrl)).toMatchObject({ status: "SUCCEEDED", attempts: 1 });
    expect(readMigrationLedger(target.database.databasePath)).toEqual(ledgerAfterFirst);
    expect(readSyntheticTokenRows(target.database.databasePath)).toEqual([]);
    expect(readCurrentSyntheticTokenRows(target.database.databasePath)).toHaveLength(1);
    assertAgentOrgPackage(scenario);
    expect(productionProfileMetadata()).toEqual(productionBefore);
  }, 360_000);

  it("isolates mixed root and token warnings and fails closed on an unreadable history index without changing the released root", async () => {
    const productionBefore = productionProfileMetadata();
    const target = makeTarget("team-v1-warning-startup");
    const scenario = await seedScenario(target, true);
    const ledgerBefore = readMigrationLedger(target.database.databasePath);
    const tokensBefore = readSyntheticTokenRows(target.database.databasePath);

    const first = await startScenarioServer(target);
    await expectHealthy(first.serverUrl);
    const status = await promotionStatus(first.serverUrl);
    expect(status).toMatchObject({ status: "SUCCEEDED_WITH_WARNINGS", attempts: 1 });
    expect(expectSummaryMatchesAttemptLog(status).details).toEqual(expect.arrayContaining([
      expect.objectContaining({
        itemId: "team-root:team-v1-preserved-warning-root",
        status: "FAILED",
        message: expect.stringContaining("Preserved and excluded before mutation"),
      }),
      expect.objectContaining({
        itemId: "team-v1-e2e-warning-unsupported",
        status: "FAILED",
        message: expect.stringContaining("remains unchanged"),
      }),
      expect.objectContaining({
        itemId: "team-history-index",
        status: "FAILED",
        message: expect.stringContaining("history index"),
      }),
    ]));
    expect(await currentTreeStatus(first.serverUrl)).toMatchObject({
      status: "SUCCEEDED",
      attempts: 1,
      errorMessage: null,
    });
    // The Org conversion cannot read the history index and stops before it converts anything.
    const refused = await flatFamiliesStatus(first.serverUrl);
    expect(refused).toMatchObject({
      status: "FAILED",
      attempts: 1,
      recoveryAction: "RESTART_TO_RETRY",
      errorMessage: expect.stringContaining("require correction and restart"),
    });
    expect(readAttemptLog(refused.logPath!).details).toEqual([expect.objectContaining({
      itemId: "FAILED_HISTORY",
      status: "FAILED",
      message: expect.stringContaining("Invalid team run history index format"),
    })]);
    // The task-agent own-run migration (registered last) waits for the Org conversion of this root: the
    // Team tree is not in its input shape and its predecessor can still convert it, so the tree stays
    // untouched and the migration stays non-terminal; it retries each start (contract §5.4, R-8).
    const waiting = await taskAgentOwnRunStatus(first.serverUrl);
    expect(waiting).toMatchObject({ status: "FAILED", attempts: 1 });
    expect(readAttemptLog(waiting.logPath!).details).toEqual([expect.objectContaining({
      itemId: `agent_team:${scenario.rootTeamRunId}`,
      status: "FAILED",
      message: expect.stringContaining("WAITING_FOR_PREDECESSOR"),
    })]);
    // The append-only message log conversion (registered after it) keeps this root's JSON log while its
    // log-writing predecessors are pending, and stays non-terminal so a later start converts it.
    const logsWaiting = await appendOnlyMessageLogsStatus(first.serverUrl);
    expect(logsWaiting).toMatchObject({ status: "FAILED", attempts: 1 });
    expect(readAttemptLog(logsWaiting.logPath!).details).toEqual(expect.arrayContaining([expect.objectContaining({
      itemId: `agent_team:${scenario.rootTeamRunId}`,
      status: "FAILED",
      message: expect.stringContaining("WAITING_FOR_PREDECESSOR"),
    })]));
    // The delegated-copy own-file completion (registered last) waits for the task-agent migration the same way.
    expect(await delegatedCopyOwnFileStatus(first.serverUrl)).toMatchObject({ status: "FAILED", attempts: 1 });
    expect(first.output()).toContain("Server listening on");
    expect(first.output()).not.toContain(EMBEDDED_SERVER_PLATFORM_FATAL_PROTOCOL);
    assertV2TeamPackage(scenario);
    expect(fs.existsSync(scenario.supported.orgDir)).toBe(false);
    const treePath = path.join(scenario.supported.rootDir, "team_run_execution_tree.json");
    const treeBytes = fs.readFileSync(treePath);
    expect(fs.readFileSync(scenario.warningEvidence!.path)).toEqual(scenario.warningEvidence!.bytes);
    expect(fs.readFileSync(scenario.warningEvidence!.historyPath)).toEqual(scenario.warningEvidence!.historyBytes);
    const ledgerAfterFirst = assertLedgerTransition(target.database.databasePath, ledgerBefore, await migrationStatuses(first.serverUrl));
    expect(readSyntheticTokenRows(target.database.databasePath)).toEqual([]);
    expect(readCurrentSyntheticTokenRows(target.database.databasePath)).toHaveLength(tokensBefore.length);
    expect(readCurrentSyntheticTokenRows(target.database.databasePath)).toEqual(expect.arrayContaining([
      expect.objectContaining({
        run_id: `${scenario.rootTeamRunId}-lead-run`,
        root_team_run_id: scenario.rootTeamRunId,
        usage_report_count: 1,
        accounting_total_tokens: 21,
      }),
      expect.objectContaining({
        run_id: "team-v1-warning-unsupported-run",
        usage_report_count: 1,
        accounting_total_tokens: 21,
      }),
    ]));
    // The unconverted root is not served, and new current work is still admitted.
    const notCataloged = (await restoreTeamRun(first.serverUrl, scenario.rootTeamRunId)).restoreAgentTeamRun;
    expect(notCataloged).toMatchObject({
      success: false,
      teamRunId: null,
      message: expect.stringContaining("TEAM_RUN_STATE_PACKAGE_NOT_CATALOGED"),
    });
    // autobyteus-461 CR-461-073: the view's connect answers the admission's own code and base's text; no schema field is named.
    expect(notCataloged.message).toContain(`TeamRun '${scenario.rootTeamRunId}' is not an admitted current package.`);
    expect(notCataloged.message).not.toMatch(/missing required field|rootTeam\.members|TEAM_STREAM_UNAVAILABLE/);
    await terminateAgentRun(first.serverUrl, await createCurrentAgentRun(first.serverUrl, target.runtimeRoot, "warning-current-agent"));

    await first.stop();
    ownedServers.delete(first);
    const second = await startScenarioServer(target);
    await expectHealthy(second.serverUrl);
    expect(await promotionStatus(second.serverUrl)).toMatchObject({ status: "SUCCEEDED_WITH_WARNINGS", attempts: 1 });
    expect(await currentTreeStatus(second.serverUrl)).toMatchObject({ status: "SUCCEEDED", attempts: 1 });
    // Each start retries the conversion; it fails the same way and changes nothing.
    expect(await flatFamiliesStatus(second.serverUrl)).toMatchObject({
      status: "FAILED",
      attempts: 2,
      recoveryAction: "RESTART_TO_RETRY",
    });
    // The waiting task-agent migration retries with its predecessor and still changes nothing.
    expect(await taskAgentOwnRunStatus(second.serverUrl)).toMatchObject({ status: "FAILED", attempts: 2 });
    expect(await appendOnlyMessageLogsStatus(second.serverUrl)).toMatchObject({ status: "FAILED", attempts: 2 });
    expect(await delegatedCopyOwnFileStatus(second.serverUrl)).toMatchObject({ status: "FAILED", attempts: 2 });
    const ledgerAfterSecond = readMigrationLedger(target.database.databasePath);
    const retried = new Set([FLAT_FAMILIES_MIGRATION_ID, TASK_AGENT_OWN_RUN_MIGRATION_ID, APPEND_ONLY_MESSAGE_LOGS_MIGRATION_ID,
      DELEGATED_COPY_OWN_FILE_MIGRATION_ID]);
    const withoutRetriedRow = (rows: Array<Record<string, unknown>>) =>
      rows.filter(({ migration_id }) => !retried.has(migration_id as string));
    expect(withoutRetriedRow(ledgerAfterSecond)).toEqual(withoutRetriedRow(ledgerAfterFirst));
    expect(fs.readFileSync(treePath)).toEqual(treeBytes);
    assertV2TeamPackage(scenario);
    expect(fs.existsSync(scenario.supported.orgDir)).toBe(false);
    expect(readSyntheticTokenRows(target.database.databasePath)).toEqual([]);
    expect(readCurrentSyntheticTokenRows(target.database.databasePath)).toHaveLength(tokensBefore.length);
    expect(fs.readFileSync(scenario.warningEvidence!.path)).toEqual(scenario.warningEvidence!.bytes);
    expect(fs.readFileSync(scenario.warningEvidence!.historyPath)).toEqual(scenario.warningEvidence!.historyBytes);
    expect(productionProfileMetadata()).toEqual(productionBefore);
  }, 360_000);

  it("keeps the server healthy after failed consolidation, admits a new current run, and imports disjoint legacy rows on restart retry", async () => {
    const target = makeTarget("token-consolidation-retry-startup");
    const scenario = await seedScenario(target, false);
    insertTokenRow(target.database.databasePath, {
      usageEventId: "team-v1-e2e-blank-run",
      runId: " ",
      rootTeamRunId: null,
      executionAddressJson: null,
      memberAgentRunId: null,
      memberRouteKey: null,
    });

    const first = await startScenarioServer(target);
    await expectHealthy(first.serverUrl);
    expect(await tokenConsolidationStatus(first.serverUrl)).toMatchObject({
      status: "FAILED",
      recoveryAction: "RESTART_TO_RETRY",
      canRetry: false,
      attempts: 1,
      errorMessage: expect.stringContaining("blank canonical run ID"),
    });
    expectSummaryMatchesAttemptLog(await tokenConsolidationStatus(first.serverUrl));
    await expectHistoricalAuditTransitioned(first.serverUrl, target.database.databasePath, scenario);
    await expectTokenHistoryUnavailable(first.serverUrl);
    // The Org conversion needs the token consolidation and waits for the retry restart.
    expect(await flatFamiliesStatus(first.serverUrl)).toMatchObject({
      status: "NOT_RUN",
      recoveryAction: "RESTART_TO_RETRY",
      attempts: 0,
    });
    const blockedRestore = await restoreTeamRun(first.serverUrl, scenario.rootTeamRunId);
    expect(blockedRestore.restoreAgentTeamRun).toMatchObject({
      success: false,
      teamRunId: null,
      message: expect.stringContaining("TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED"),
    });
    // autobyteus-461 CR-461-073: the admission's own code at the view's connect; no schema field is named.
    expect(blockedRestore.restoreAgentTeamRun.message).not.toMatch(/missing required field|rootTeam\.members|TEAM_STREAM_UNAVAILABLE/);

    const currentRunId = await createCurrentAgentRun(first.serverUrl, target.runtimeRoot, "degraded-current-agent");
    const currentPrisma = new PrismaClient({ datasources: { db: { url: target.database.databaseUrl } } });
    try {
      const { store } = createCurrentTokenUsageTestHarness(currentPrisma);
      await store.recordObservation(buildCurrentTokenUsagePayload({
        runId: currentRunId,
        eventId: "degraded-current-observation",
        inputTokens: 17,
        outputTokens: 5,
        totalCost: null,
      }));
    } finally {
      await currentPrisma.$disconnect();
    }
    expect(countTokenRows(target.database.databasePath)).toEqual({ legacy: 2, current: 1 });
    await terminateAgentRun(first.serverUrl, currentRunId);
    await first.stop();
    ownedServers.delete(first);
    // autobyteus-461 (API-REV-010): optionally keep this still-blocked data root (synthesized, never user data) for the web
    // probe of the connect's rendered answer (`autobyteus-web/tests/e2e/blocked-team-root-reason-probe.mjs`).
    const keep = process.env["TEAM_RUN_V1_KEEP_BLOCKED"];
    if (keep) {
      fs.mkdirSync(keep, { recursive: true });
      fs.cpSync(target.runtimeRoot, path.join(keep, "root"), { recursive: true });
      fs.copyFileSync(target.database.databasePath, path.join(keep, "production.db"));
      fs.writeFileSync(path.join(keep, "kept.json"), `${JSON.stringify({ rootTeamRunId: scenario.rootTeamRunId,
        expectedCode: "TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED", serverAnswer: blockedRestore.restoreAgentTeamRun.message })}\n`);
    }

    const database = new DatabaseSync(target.database.databasePath);
    try {
      const updated = database.prepare(`
        UPDATE token_usage_ledger_events SET run_id = ? WHERE trim(run_id) = ''
      `).run("legacy-repaired-after-failure");
      expect(updated.changes).toBe(1);
    } finally {
      database.close();
    }

    const second = await startScenarioServer(target);
    await expectHealthy(second.serverUrl);
    expect(await tokenConsolidationStatus(second.serverUrl)).toMatchObject({
      status: "SUCCEEDED",
      recoveryAction: "NONE",
      canRetry: false,
      attempts: 2,
      errorMessage: null,
    });
    expectSummaryMatchesAttemptLog(await tokenConsolidationStatus(second.serverUrl));
    await expectHistoricalAuditTransitioned(second.serverUrl, target.database.databasePath, scenario);
    expect(countTokenRows(target.database.databasePath)).toEqual({ legacy: 0, current: 3 });
    expect(await flatFamiliesStatus(second.serverUrl)).toMatchObject({
      status: "SUCCEEDED",
      recoveryAction: "NONE",
      attempts: 1,
    });
    assertAgentOrgPackage(scenario);
    const restored = await restoreOrgRun(second.serverUrl, scenario.rootTeamRunId);
    expect(restored.restoreAgentOrgRun).toMatchObject({
      success: true,
      agentOrgRunId: scenario.rootTeamRunId,
    });
    const terminated = await terminateOrgRun(second.serverUrl, scenario.rootTeamRunId);
    expect(terminated.terminateAgentOrgRun.success).toBe(true);
  }, 360_000);

  it("rejects a legacy/current run-ID overlap before source cleanup while preserving both stores", async () => {
    const target = makeTarget("token-consolidation-overlap-startup");
    const scenario = await seedScenario(target, false);
    const overlappingRunId = `${scenario.rootTeamRunId}-lead-run`;
    const prisma = new PrismaClient({ datasources: { db: { url: target.database.databaseUrl } } });
    try {
      const { store } = createCurrentTokenUsageTestHarness(prisma);
      await store.recordObservation(buildCurrentTokenUsagePayload({
        runId: overlappingRunId,
        eventId: "overlapping-current-observation",
        inputTokens: 3,
        outputTokens: 2,
        totalCost: null,
      }));
    } finally {
      await prisma.$disconnect();
    }

    const server = await startScenarioServer(target);
    await expectHealthy(server.serverUrl);
    expect(await tokenConsolidationStatus(server.serverUrl)).toMatchObject({
      status: "FAILED",
      attempts: 1,
      errorMessage: expect.stringContaining("TOKEN_USAGE_RUN_ID_INTERSECTION"),
    });
    expect(countTokenRows(target.database.databasePath)).toEqual({ legacy: 1, current: 1 });
    await expectTokenHistoryUnavailable(server.serverUrl);
  }, 360_000);
});
