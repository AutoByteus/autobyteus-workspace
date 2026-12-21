import { testClaudeEnv } from "../../helpers/test-owned-claude.js";
import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY } from "../../../../src/config/task-execution-idle-shutdown-setting.js";
import { resolveClaudeCliExecutableCandidates } from "../../../helpers/claude-cli-executable-candidates.js";
import { capturedTestVaultSetting } from "../../../../../test-support/test-vault/test-vault-selection.js";
import { closeLiveServerVault, initializeLiveServerVault, requireLiveCapability } from "../../../../../test-support/test-vault/live-server-vault.js";
import { useStandaloneClaudeCli } from "../../helpers/claude-live-agent-harness.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { AGY_LIVE_MODEL, requireOfferedAgyModel } from "../../helpers/agy-live-model.js";
import { startDelegatedCopy, type DelegatedCopy } from "../../helpers/delegated-copy-live-gate.js";

// A delegated AGY copy starts a background daemon step and ends its turn (idle-shutdown-background-tasks SR-003: BEH-002,
// BEH-003, AC-002, AC-004; autobyteus-701 UC-001). A standalone Claude delegator delegates once to a catalog worker whose
// default launch is AGY (a delegation to a member of one's own Team is refused since autobyteus-461), and the copy is read as
// its own run: found in the delegator's run tree, its frames on its own stream, its statuses on `/ws/run-status`
// (`../../helpers/delegated-copy-live-gate.ts`). The grace period is set to 60 s. The daemon (`sleep 180; echo … >
// daemon-exit.txt`) outlives two grace periods. While it runs the copy is not idle-shut-down: it never goes `offline`,
// keeps its AGY process, and a later message is answered by that same process. When the daemon exits on its own, AGY's exit
// message finishes the background task and, with no following turn, the copy is shut down one grace period later. (A daemon
// killed from outside gets no exit message from AGY 1.3.1, so this test lets it exit by itself, as
// agy-background-task-updates-live.e2e.test.ts does.)
// Opt-in; about 7 minutes; a few short Claude turns (test vault, loopback) and a few AGY turns.
// Credentials: the Claude delegator runs via loopback on the test vault's `provider.anthropic.api-key` with a throwaway
// CLAUDE_CONFIG_DIR (nothing of the user's ~/.claude is read or written). AGY runs on the host login with the real HOME: the
// installed `agy` keeps no `antigravity-oauth-token` file to copy into a throwaway home, so each run adds its conversations to
// the user's `agy` history.
// The AGY model is the shared live one (`../../helpers/agy-live-model.ts`: AGY_E2E_MODEL, default gemini-4-hydrogen-medium): the
// suite fails before any run when the installed agy does not offer it. Optional CLAUDE_E2E_TOOL_MODEL (default haiku) and
// DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR (keeps a JSON receipt).
// Run (one heavy run at a time, TESTING.md; started at a 1-minute load of 40 or less: autobyteus-701 DEC-005's bound for
// these suites, not TESTING.md's general 20):
//   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" \
//     AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:29780 RUN_AGY_BACKGROUND_E2E=1 RUN_CLAUDE_E2E=1 \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/antigravity-runtime/agy-delegated-background-task.e2e.test.ts --no-watch
const cliCandidates = resolveClaudeCliExecutableCandidates();
const agyReady = spawnSync("agy", ["--version"], { stdio: "ignore" }).status === 0;
const suite = process.env.RUN_AGY_BACKGROUND_E2E === "1" && process.env.RUN_CLAUDE_E2E === "1" && agyReady
  && cliCandidates.length > 0 && (capturedTestVaultSetting() ?? "") !== "" ? describe : describe.skip;
const CLAUDE_MODEL = process.env.CLAUDE_E2E_TOOL_MODEL?.trim() || "haiku";
const GRACE_MS = 60_000;
/** Longer than the grace period: earlier releases stopped AGY and its daemon by then. */
const QUIET_MS = 75_000;
const DAEMON_SECONDS = 180;
/** A shutdown one grace period after its trigger, allowing for the monitor's 2 s poll and the serialized queue. */
const SHUTDOWN_WINDOW = { min: GRACE_MS - 2_000, max: GRACE_MS + 15_000 };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** pids of live processes named `agy` whose working directory belongs to the agent run. */
const agyPidsOf = (agentRunId: string): string[] => spawnSync("pgrep", ["-x", "agy"], { encoding: "utf8" }).stdout.trim().split("\n")
  .filter(Boolean).filter((pid) => spawnSync("lsof", ["-a", "-d", "cwd", "-p", pid, "-Fn"], { encoding: "utf8" }).stdout.includes(agentRunId));

const WORKER_INSTRUCTIONS = "You are a delegated worker in a live delegation test. Follow the steps you are given exactly with your run_command tool. Keep text replies to one word.";

suite("Delegated AGY copy with a background daemon under idle shutdown (live E2E)", () => {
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
    appDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "agy-delegated-background-live-"));
    // The Claude delegator: the vault's key via loopback, its own config folder (never the user's ~/.claude).
    // Other runtimes use their own login in HOME; isolate Claude via CLAUDE_CONFIG_DIR.
    for (const [name, value] of Object.entries(await testClaudeEnv(path.join(appDataDir, "claude-home")))) {
      if (name !== "HOME") vi.stubEnv(name, value);
    }
    await fs.writeFile(path.join(appDataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(appDataDir);
    await initializeLiveServerVault();
    const started = await startStudioE2eRuntimeServer();
    app = started.fastify;
    url = started.mainUrl;
    await requireOfferedAgyModel(graphql);
  });
  afterAll(async () => {
    if (live) await live.close();
    if (app) await app.close();
    await closeLiveServerVault();
    if (appDataDir) await fs.rm(appDataDir, { recursive: true, force: true });
    vi.unstubAllEnvs();
  });

  it("AC-002/AC-004: the copy outlives the grace period while its daemon runs, then is shut down one grace period after the daemon exits", async (context) => {
    await requireLiveCapability(context, "provider.anthropic.api-key");
    const workspaceRootPath = await fs.mkdtemp(path.join(appDataDir, "workspace-"));
    live = await startDelegatedCopy({ url, graphql, workspaceRootPath,
      delegator: { runtimeKind: "claude_agent_sdk", model: CLAUDE_MODEL },
      worker: { runtimeKind: "antigravity_cli", model: AGY_LIVE_MODEL, llmConfig: {}, instructions: WORKER_INSTRUCTIONS },
      delegation: { description: "Using your run_command tool, start exactly this command as a long-running background daemon (IsDaemon true) "
        + `in the project directory: \`sleep ${DAEMON_SECONDS}; echo DAEMON_EXITED > daemon-exit.txt\`. `
        + "Do not wait for it and do not check it. Immediately reply STARTED and end your turn." } });
    const copy = live;
    const childRunId = copy.copyRunId;
    const running = await copy.until(async () => {
      const found = copy.copyTasks().find((task) => task.status === "running");
      if (!found) await copy.readTaskView();
      return found;
    }, "the delegated AGY copy's running background task");
    const taskId = running.taskId;
    // The daemon's launch: the start of its run_command step on the copy's own stream (invocation `agy-tool-<turn>-<step>`,
    // task `<conversation>/task-<step>`). AGY reports the step as a background task only when its turn ends, so the task's
    // `started_at` and the copy's idle both come after any further steps the model takes in that turn.
    const stepIndex = taskId.slice(taskId.lastIndexOf("/task-") + "/task-".length);
    const launch = copy.copyFrames.find((frame) => frame.type === "TOOL_EXECUTION_STARTED" && frame.payload.tool_name === "run_command"
      && String(frame.payload.invocation_id ?? "").endsWith(`-${stepIndex}`));
    if (!launch) throw new Error(`the daemon's run_command start (step ${stepIndex}) is not on the copy's stream`);
    const idle = await copy.until(() => copy.copyStatuses().find((entry) => entry.receivedAt >= running.receivedAt && entry.status === "idle"),
      "the delegated AGY copy idle after ending its turn");
    const pidsBefore = agyPidsOf(childRunId);
    expect(pidsBefore, "the copy's live AGY process").toHaveLength(1);

    // The grace period elapses while the daemon runs: earlier releases stopped AGY and the daemon here.
    await wait(Math.max(0, idle.receivedAt + QUIET_MS - Date.now()));
    const taskRunningAfterQuiet = !copy.copyTasks().some((task) => task.taskId === taskId && task.status !== "running");
    const pidsAfterQuiet = agyPidsOf(childRunId);
    // `/ws/run-status` answers a copy `offline` until its run is observed (its subscription can precede that): only the
    // statuses from the task's start on count.
    const sinceTaskStart = () => copy.copyStatuses().filter((entry) => entry.receivedAt >= running.receivedAt);
    const offlineWhileRunning = sinceTaskStart().filter((entry) => entry.status === "offline");
    const stoppedWhileRunning = copy.copyTasks().filter((task) => task.status !== "running");

    // A later message reaches the same live AGY run (its turn ends idle again; the daemon still runs).
    const followUpSentAt = Date.now();
    const followUpFrom = copy.sendToCopy("Reply with only the word ALIVE. Do not use any tool.");
    const followUpIdle = await copy.until(() => copy.copyStatuses().find((entry) => entry.receivedAt > followUpSentAt && entry.status === "idle"
      && copy.copyStatuses().some((busy) => busy.receivedAt > followUpSentAt && busy.receivedAt <= entry.receivedAt && busy.status === "running")),
      "the follow-up turn finished", 180_000);
    const replyText = copy.copyTextFrom(followUpFrom);
    const pidsAfterFollowUp = agyPidsOf(childRunId);
    // The daemon exits by itself; AGY records the exit, the task ends with no following turn, and the copy is
    // released one grace period later. The follow-up's own grace period elapses before that exit.
    const ended = await copy.until(() => copy.copyTasks().find((task) => task.taskId === taskId && task.status !== "running"),
      "the background task ended after the daemon exited", DAEMON_SECONDS * 1_000 + 60_000);
    const offlineBeforeTaskEnd = sinceTaskStart().filter((entry) => entry.status === "offline" && entry.receivedAt < ended.receivedAt);
    const offline = await copy.until(() => sinceTaskStart().find((entry) => entry.status === "offline"), "the copy shut down after its task ended",
      GRACE_MS + 60_000);
    await copy.until(() => agyPidsOf(childRunId).length === 0 ? true : undefined, "the copy's AGY process gone", 15_000);

    const evidence: Record<string, unknown> = {
      delegatorRunId: copy.delegatorRunId, childRunId, copyRuntimeKind: copy.copyRuntimeKind, taskId, agyModel: AGY_LIVE_MODEL,
      claudeModel: CLAUDE_MODEL, graceMs: GRACE_MS, daemonSeconds: DAEMON_SECONDS,
      statuses: copy.copyStatuses().map((entry) => `${entry.status}@${entry.receivedAt - idle.receivedAt}`),
      backgroundTask: copy.copyTasks().map((task) => `${task.status}${task.polled ? "(view)" : ""}@${task.receivedAt - idle.receivedAt}`),
      taskRunningAfterQuiet, pidsBefore, pidsAfterQuiet, pidsAfterFollowUp, replyText: replyText.slice(0, 200),
      followUpIdleToTaskEndMs: ended.receivedAt - followUpIdle.receivedAt,
      taskEndStatus: ended.status, taskEndSummary: ended.summary,
      taskEndToOfflineMs: offline.receivedAt - ended.receivedAt, launchToTaskEndMs: ended.receivedAt - launch.receivedAt,
      idleToTaskEndMs: ended.receivedAt - idle.receivedAt,
    };
    console.log("[AC-002/AC-004 delegated AGY background daemon]", JSON.stringify(evidence));
    if (process.env.DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR) {
      await fs.mkdir(process.env.DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(process.env.DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR, `ac-002-agy-${childRunId}.json`), JSON.stringify(evidence, null, 2));
    }

    expect(taskRunningAfterQuiet, JSON.stringify(evidence)).toBe(true);
    expect(pidsAfterQuiet).toEqual(pidsBefore);
    expect(offlineWhileRunning, JSON.stringify(evidence)).toEqual([]);
    expect(stoppedWhileRunning, JSON.stringify(evidence)).toEqual([]);
    expect(replyText).toContain("ALIVE");
    expect(pidsAfterFollowUp).toEqual(pidsBefore);
    expect(offlineBeforeTaskEnd, JSON.stringify(evidence)).toEqual([]);
    expect(evidence.followUpIdleToTaskEndMs as number, "the follow-up's grace period elapsed while the daemon ran").toBeGreaterThan(GRACE_MS);
    expect(ended.status).toBe("completed");
    expect(ended.summary ?? "").toMatch(/exited with code 0/u);
    // The daemon ran its full time from its launch (AGY reports its own exit, not an early stop).
    expect(evidence.launchToTaskEndMs as number, JSON.stringify(evidence)).toBeGreaterThanOrEqual(DAEMON_SECONDS * 1_000 - 15_000);
    expect(evidence.taskEndToOfflineMs as number).toBeGreaterThanOrEqual(SHUTDOWN_WINDOW.min);
    expect(evidence.taskEndToOfflineMs as number).toBeLessThanOrEqual(SHUTDOWN_WINDOW.max);
  }, 900_000);
});
