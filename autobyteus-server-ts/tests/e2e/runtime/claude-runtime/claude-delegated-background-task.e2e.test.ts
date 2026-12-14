import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY } from "../../../../src/config/task-execution-idle-shutdown-setting.js";
import { resolveClaudeCliExecutableCandidates } from "../../../helpers/claude-cli-executable-candidates.js";
import { capturedTestVaultSetting } from "../../../../../test-support/test-vault/test-vault-selection.js";
import { closeLiveServerVault, initializeLiveServerVault, requireLiveCapability } from "../../../../../test-support/test-vault/live-server-vault.js";
import { useStandaloneClaudeCli } from "../../helpers/claude-live-agent-harness.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { startDelegatedCopy, type DelegatedCopy } from "../../helpers/delegated-copy-live-gate.js";

// Hybrid idle shutdown with the grace period set to its 60 s minimum (idle-shutdown-background-tasks SR-003: AC-001, AC-005;
// autobyteus-701 UC-002): a delegated Claude copy starts a background Bash task that outlives its turn by more than the grace
// period, ends its turn, and is not shut down while the task runs. The CLI starts a turn with the completion, the copy reports
// to its delegator, and once it is quiet again it is shut down one grace period later. A standalone Claude delegator
// delegates once to a catalog worker whose default launch is Claude (a delegation to a member of one's own Team is refused
// since autobyteus-461); the copy is read as its own run (`../../helpers/delegated-copy-live-gate.ts`), and its report is the
// inter-agent message it sends on the delegator's own stream.
// Opt-in; about 5 minutes; a few short Claude turns. Credentials: both runs are Claude in `api-key` mode on the test vault's
// `provider.anthropic.api-key`, with a throwaway CLAUDE_CONFIG_DIR (nothing of the user's ~/.claude is read or written).
// Optional CLAUDE_E2E_TOOL_MODEL (default haiku) and DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR (keeps a JSON receipt).
// Run (one heavy run at a time, TESTING.md; started at a 1-minute load of 40 or less: autobyteus-701 DEC-005's bound for
// these suites, not TESTING.md's general 20):
//   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" \
//     AUTOBYTEUS_TEST_VAULT="$HOME/.autobyteus-test/vault" RUN_CLAUDE_E2E=1 \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/claude-runtime/claude-delegated-background-task.e2e.test.ts --no-watch
const cliCandidates = resolveClaudeCliExecutableCandidates();
const suite = process.env.RUN_CLAUDE_E2E === "1" && cliCandidates.length > 0 && (capturedTestVaultSetting() ?? "") !== ""
  ? describe : describe.skip;
const MODEL = process.env.CLAUDE_E2E_TOOL_MODEL?.trim() || "haiku";
/** The shortest supported idle-shutdown grace period. */
const GRACE_MS = 60_000;
/** Allowance for status-event delivery latency when checking "not before the grace period". */
const GRACE_TOLERANCE_MS = 2_000;
/** Longer than the grace period. */
const BACKGROUND_SLEEP_SECONDS = 90;

const WORKER_INSTRUCTIONS = [
  "You are a delegated worker in a live delegation test.",
  "Follow the instructions of your delegated task exactly. send_message_to is your collaboration tool.",
  "Do not explore the environment or run diagnostics. Keep text replies to one word.",
].join("\n");

suite("Delegated Claude copy's background task outlives the idle-shutdown grace period (live E2E)", () => {
  let appDataDir = "";
  let app: FastifyInstance;
  let url: URL;
  let live: DelegatedCopy | null = null;
  const graphql = async <T>(query: string, variables?: Record<string, unknown>): Promise<T> => {
    const response = await fetch(new URL("/graphql", url), { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: Array<{ message: string }> };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };

  beforeAll(async () => {
    useStandaloneClaudeCli(cliCandidates[0]!);
    vi.stubEnv(TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY, String(GRACE_MS));
    appDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "claude-delegated-background-live-"));
    // Both Claude runs: the vault's key in api-key mode, their own config folder (never the user's ~/.claude).
    vi.stubEnv("CLAUDE_AGENT_SDK_AUTH_MODE", "api-key");
    vi.stubEnv("CLAUDE_CONFIG_DIR", await fs.mkdtemp(path.join(appDataDir, "claude-config-")));
    await fs.writeFile(path.join(appDataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(appDataDir);
    await initializeLiveServerVault();
    const started = await startStudioE2eRuntimeServer();
    app = started.fastify;
    url = started.mainUrl;
  });
  afterAll(async () => {
    if (live) await live.close();
    if (app) await app.close();
    await closeLiveServerVault();
    if (appDataDir) await fs.rm(appDataDir, { recursive: true, force: true });
    vi.unstubAllEnvs();
  });

  it("AC-001/AC-005: the copy stays live while its task runs, reports to its delegator, then is shut down one grace period after it is quiet", async (context) => {
    await requireLiveCapability(context, "provider.anthropic.api-key");
    const workspaceRootPath = await fs.mkdtemp(path.join(appDataDir, "workspace-"));
    const unique = path.basename(workspaceRootPath).replace(/^workspace-/u, "");
    const markerPath = path.join(workspaceRootPath, `background-marker-${unique}.txt`);
    const reportToken = `BACKGROUND_DONE_${unique}`;
    // The copy reports to its delegator by run ID, which the helper gives once it has started the delegator.
    live = await startDelegatedCopy({ url, graphql, workspaceRootPath,
      delegator: { runtimeKind: "claude_agent_sdk", model: MODEL },
      worker: { runtimeKind: "claude_agent_sdk", model: MODEL, instructions: WORKER_INSTRUCTIONS, toolNames: ["send_message_to"] },
      delegation: { description: (delegatorRunId) => [
        `Step 1: use the Bash tool with run_in_background set to true to run exactly: sleep ${BACKGROUND_SLEEP_SECONDS} && echo done > ${markerPath}`,
        "Do not wait for it and do not check on it. Reply only STARTED and end your turn.",
        "Step 2: later you will be notified that the background task completed. Only then call send_message_to exactly once with these exact JSON arguments: "
          + `${JSON.stringify({ target_agent_run_id: delegatorRunId, content: reportToken })}. Then reply with the single word DONE.`,
      ].join("\n") } });
    const copy = live;
    const childRunId = copy.copyRunId;
    const running = await copy.until(async () => {
      const found = copy.copyTasks().find((task) => task.status === "running");
      if (!found) await copy.readTaskView();
      return found;
    }, "the delegated copy's running background task", 240_000);
    const taskId = running.taskId;
    const idle = await copy.until(() => copy.copyStatuses().find((entry) => entry.receivedAt >= running.receivedAt && entry.status === "idle"),
      "the delegated copy idle after ending its turn", 240_000);

    // Either the copy's report reaches the delegator (expected) or the copy is shut down / its task stopped. The report is the
    // copy's inter-agent message on the delegator's own stream; the delegator's conversation also holds the token in its
    // delegate_task arguments, so it cannot tell that the report arrived.
    const outcome = await copy.until(() => {
      const offline = copy.copyStatuses().find((entry) => entry.receivedAt >= idle.receivedAt && entry.status === "offline");
      if (offline) return { kind: "offline" as const, receivedAt: offline.receivedAt };
      const stopped = copy.copyTasks().find((task) => task.taskId === taskId && task.status === "stopped");
      if (stopped) return { kind: "stopped" as const, receivedAt: stopped.receivedAt };
      const report = copy.delegatorFrames.find((frame) => frame.type === "INTER_AGENT_MESSAGE"
        && frame.payload.sender_agent_id === childRunId && String(frame.payload.content ?? "").includes(reportToken));
      return report ? { kind: "report" as const, receivedAt: report.receivedAt } : undefined;
    }, "the copy's report to its delegator, a shutdown or a stopped task", (BACKGROUND_SLEEP_SECONDS + 150) * 1_000);

    const markerContent = await fs.readFile(markerPath, "utf8").catch(() => null);
    // `/ws/run-status` answers a copy `offline` until its run is observed (its subscription can precede that): only the
    // statuses from the task's start on count.
    const reportedOffline = copy.copyStatuses().filter((entry) => entry.status === "offline"
      && entry.receivedAt >= running.receivedAt && entry.receivedAt <= outcome.receivedAt);
    const reportedStopped = copy.copyTasks().some((task) => task.status === "stopped");

    // AC-005: after the report turn the copy is quiet; it is shut down, and not before one grace period.
    let quietToOfflineMs: number | null = null;
    if (outcome.kind === "report") {
      const offline = await copy.until(() => copy.copyStatuses().find((entry) => entry.receivedAt > outcome.receivedAt && entry.status === "offline"),
        "the copy shut down after it is quiet again", GRACE_MS + 180_000);
      const beforeOffline = copy.copyStatuses().filter((entry) => entry.receivedAt <= offline.receivedAt && entry !== offline);
      const busyIndexes = beforeOffline.flatMap((entry, index) => entry.status === "running" || entry.status === "initializing" ? [index] : []);
      const lastBusy = busyIndexes.length > 0 ? busyIndexes[busyIndexes.length - 1]! : -1;
      const quietStart = beforeOffline.slice(lastBusy + 1).find((entry) => entry.status === "idle");
      quietToOfflineMs = quietStart ? offline.receivedAt - quietStart.receivedAt : null;
    }
    const evidence = {
      delegatorRunId: copy.delegatorRunId, childRunId, copyRuntimeKind: copy.copyRuntimeKind, taskId, model: MODEL, graceMs: GRACE_MS,
      outcome: outcome.kind, idleToOutcomeMs: outcome.receivedAt - idle.receivedAt, quietToOfflineMs,
      statuses: copy.copyStatuses().map((entry) => `${entry.status}@${entry.receivedAt - idle.receivedAt}`),
      backgroundTask: copy.copyTasks().map((task) => `${task.status}${task.polled ? "(view)" : ""}@${task.receivedAt - idle.receivedAt}`),
      markerContent,
    };
    console.log("[AC-001/AC-005 delegated Claude background task]", JSON.stringify(evidence));
    if (process.env.DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR) {
      await fs.mkdir(process.env.DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(process.env.DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR, `ac-001-claude-${childRunId}.json`), JSON.stringify(evidence, null, 2));
    }

    expect(outcome.kind, `copy was shut down or its task stopped: ${JSON.stringify(evidence)}`).toBe("report");
    expect(evidence.idleToOutcomeMs).toBeGreaterThanOrEqual(GRACE_MS);
    expect(reportedOffline).toEqual([]);
    expect(copy.copyTasks().some((task) => task.taskId === taskId && task.status === "completed")).toBe(true);
    expect(reportedStopped).toBe(false);
    expect(markerContent?.trim()).toBe("done");
    expect(quietToOfflineMs, JSON.stringify(evidence)).not.toBeNull();
    expect(quietToOfflineMs!).toBeGreaterThanOrEqual(GRACE_MS - GRACE_TOLERANCE_MS);
  }, 900_000);
});
