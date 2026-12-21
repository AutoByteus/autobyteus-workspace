import { testClaudeEnv } from "./test-owned-claude.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { vi } from "vitest";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY } from "../../../src/config/task-execution-idle-shutdown-setting.js";
import { getCodexAppServerClientManager } from "../../../src/runtime-management/codex/client/codex-app-server-client-manager.js";
import { resolveClaudeCliExecutableCandidates } from "../../helpers/claude-cli-executable-candidates.js";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";
import { closeLiveServerVault, initializeLiveServerVault } from "../../../../test-support/test-vault/live-server-vault.js";
import { useStandaloneClaudeCli } from "./claude-live-agent-harness.js";
import { startStudioE2eRuntimeServer } from "./studio-runtime-test-server.js";
import type { DelegatedCopy, LaunchConfig, LiveFrame, LiveStatus } from "./delegated-copy-live-gate.js";

/**
 * The live mixed-runtime delegation suites (autobyteus-702): one server per file, a Claude delegator on the test vault, and a
 * copy runtime per gate. Each runtime is gated on its own, so a partial environment runs what it can and names what it skips:
 * - `claude`: RUN_CLAUDE_E2E=1 (copy on `claude_agent_sdk`, CLAUDE_E2E_TOOL_MODEL, default haiku);
 * - `codex`: RUN_CODEX_E2E=1, the `codex` CLI, and CODEX_HOME set to a throwaway folder (never the user's ~/.codex) that links
 *   the login's auth.json (copy on `codex_app_server`, CODEX_E2E_MODEL, default gpt-6.1-terra at medium);
 * - `autobyteus`: RUN_DEEPSEEK_E2E=1 (copy on the AutoByteus runtime over DeepSeek from the test vault, DEEPSEEK_E2E_MODEL,
 *   default the catalog's first deepseek-v4-flash, else deepseek model).
 * Every case needs the Claude CLI and the test vault (the delegator is Claude via loopback with a throwaway
 * CLAUDE_CONFIG_DIR). LM Studio is not a runtime here: a run would load a local model into the user's LM Studio.
 */

type Rec = Record<string, any>;
export type RuntimeId = "claude" | "codex" | "autobyteus";

export const GRACE_MS = 60_000;
/** Allowance for status-event delivery latency when checking "not before the grace period". */
export const GRACE_TOLERANCE_MS = 2_000;
/** Latest accepted shutdown after the quiet streak began: the grace period plus the shutdown's own work on a busy machine. */
export const SHUTDOWN_WINDOW_MAX_MS = GRACE_MS + 30_000;
const CODEX_SEND_MESSAGE_TOOL = "mcp__autobyteus_agent_tools__send_message_to";

const cliCandidates = resolveClaudeCliExecutableCandidates();
const codexHome = process.env.CODEX_HOME?.trim() ?? "";
const codexHomeIsThrowaway = codexHome !== "" && path.resolve(codexHome) !== path.join(os.homedir(), ".codex");

/** Why a runtime does not run here, or null when it does. */
export const skipReason = (runtime: RuntimeId): string | null => {
  if (runtime === "claude") return process.env.RUN_CLAUDE_E2E === "1" ? null : "RUN_CLAUDE_E2E is not 1";
  if (runtime === "codex") {
    if (process.env.RUN_CODEX_E2E !== "1") return "RUN_CODEX_E2E is not 1";
    if (spawnSync("codex", ["--version"], { stdio: "ignore" }).status !== 0) return "the codex CLI is not installed";
    return codexHomeIsThrowaway ? null : "CODEX_HOME is not a throwaway folder (it must not be the user's ~/.codex)";
  }
  return process.env.RUN_DEEPSEEK_E2E === "1" ? null : "RUN_DEEPSEEK_E2E is not 1";
};
export const RUNTIME_IDS: readonly RuntimeId[] = ["claude", "codex", "autobyteus"];
/** The delegator (Claude CLI on the vault) and at least one copy runtime. */
export const suiteEnabled = cliCandidates.length > 0 && (capturedTestVaultSetting() ?? "") !== ""
  && RUNTIME_IDS.some((runtime) => skipReason(runtime) === null);

export const CLAUDE_MODEL = process.env.CLAUDE_E2E_TOOL_MODEL?.trim() || "haiku";
export const DELEGATOR: LaunchConfig = { runtimeKind: "claude_agent_sdk", model: CLAUDE_MODEL };
/** The vault capability each runtime's case needs besides the delegator's `provider.anthropic.api-key`. */
export const CAPABILITY: Partial<Record<RuntimeId, string>> = { autobyteus: "provider.deepseek.api-key" };

export const workerInstructions = (runtime: RuntimeId, extraRule = "") => [
  "You are a delegated worker in a live delegation lifecycle test.",
  "1. Follow the instructions in each message you receive exactly and immediately.",
  "2. When a message asks you to call a tool with exact JSON arguments or exact values, call that tool exactly once with them.",
  runtime === "codex"
    ? `3. For you, send_message_to means the Agent Tools MCP tool ${CODEX_SEND_MESSAGE_TOOL}; never use Codex's native collaboration tools.`
    : "3. send_message_to is your collaboration tool.",
  `4. Do not explore the environment or run diagnostics.${extraRule}`,
  "5. Keep text replies to one word.",
].join("\n");

/** A message one agent sent another, as the receiver's own stream shows it (`INTER_AGENT_MESSAGE`), from frame time `after` on. */
export const inboundMessage = (frames: readonly LiveFrame[], sender: string, contains: string, after = 0): LiveFrame | undefined =>
  frames.find((frame) => frame.type === "INTER_AGENT_MESSAGE" && frame.receivedAt >= after
    && frame.payload.sender_agent_id === sender && String(frame.payload.content ?? "").includes(contains));

/** The last tool result of `tool` on a stream (succeeded or failed), from frame time `after` on. */
export const toolOutcome = (frames: readonly LiveFrame[], tool: string, after = 0): LiveFrame | undefined =>
  frames.find((frame) => (frame.type === "TOOL_EXECUTION_SUCCEEDED" || frame.type === "TOOL_EXECUTION_FAILED") && frame.receivedAt >= after
    && String(frame.payload.tool_name ?? "").toLowerCase().split("__").at(-1) === tool);

/**
 * When the quiet streak that ended in `offline` began: the first quiet status after the last busy one. Each later quiet status
 * only re-arms the timer, so a shutdown can never rightly come before this moment plus the grace period.
 */
export const quietStreakStart = (statuses: readonly LiveStatus[], offline: LiveStatus): number | null => {
  const before = statuses.filter((entry) => entry.receivedAt <= offline.receivedAt && entry !== offline);
  const busy = before.flatMap((entry, index) => entry.status === "running" || entry.status === "initializing" ? [index] : []);
  const lastBusy = busy.length > 0 ? busy[busy.length - 1]! : -1;
  return before.slice(lastBusy + 1).find((entry) => entry.status === "idle" || entry.status === "error")?.receivedAt ?? null;
};

/** A JSON receipt per case in MIXED_DELEGATION_E2E_EVIDENCE_DIR, when set. */
export const writeReceipt = async (name: string, receipt: Rec): Promise<void> => {
  const dir = process.env.MIXED_DELEGATION_E2E_EVIDENCE_DIR;
  console.log(`[${name}]`, JSON.stringify(receipt));
  if (!dir) return;
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `${name}.json`), `${JSON.stringify(receipt, null, 2)}\n`);
};

/** One server for a file: the vault, the Claude CLI via loopback with its own config folder, the 60 s grace period. */
export const startMixedDelegationServer = async (label: string) => {
  useStandaloneClaudeCli(cliCandidates[0]!);
  vi.stubEnv(TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY, String(GRACE_MS));
  const appDataDir = await fs.mkdtemp(path.join(os.tmpdir(), `${label}-`));
  // Other runtimes use their own login in HOME; isolate Claude via CLAUDE_CONFIG_DIR.
  for (const [name, value] of Object.entries(await testClaudeEnv(path.join(appDataDir, "claude-home")))) {
    if (name !== "HOME") vi.stubEnv(name, value);
  }
  await fs.writeFile(path.join(appDataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
  appConfigProvider.config.setCustomAppDataDir(appDataDir);
  await initializeLiveServerVault();
  const started = await startStudioE2eRuntimeServer();
  const url = started.mainUrl;
  const graphql = async <T = Rec>(query: string, variables?: Rec): Promise<T> => {
    const response = await fetch(new URL("/graphql", url), { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: Array<{ message: string }> };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  /** The copy's launch on a runtime (its catalog default). */
  const launchOf = async (runtime: RuntimeId): Promise<LaunchConfig> => {
    if (runtime === "claude") return { runtimeKind: "claude_agent_sdk", model: CLAUDE_MODEL };
    if (runtime === "codex") {
      return { runtimeKind: "codex_app_server", model: process.env.CODEX_E2E_MODEL?.trim() || "gpt-6.1-terra", llmConfig: { reasoning_effort: "medium" } };
    }
    const catalog = (await graphql<Rec>(`mutation($p:String!,$r:String){ensureProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}`,
      { p: "DEEPSEEK", r: "autobyteus" })).ensureProviderModelCatalog.llmModels.map((entry: Rec) => String(entry.modelIdentifier));
    const wanted = process.env.DEEPSEEK_E2E_MODEL?.trim();
    const model = (wanted && catalog.includes(wanted) ? wanted : null)
      ?? catalog.find((id: string) => /^deepseek-v4-flash/.test(id)) ?? catalog.find((id: string) => /^deepseek/.test(id));
    if (!model) throw new Error(`no DeepSeek model in the AutoByteus catalog: ${JSON.stringify(catalog)}`);
    return { runtimeKind: "autobyteus", model, llmConfig: null };
  };
  const copies: DelegatedCopy[] = [];
  return {
    url,
    graphql,
    launchOf,
    /** A fresh workspace folder under the file's data folder. */
    workspace: () => fs.mkdtemp(path.join(appDataDir, "workspace-")),
    /** Keeps a copy to close at the end (also after a failure). */
    track: <T extends DelegatedCopy>(copy: T): T => { copies.push(copy); return copy; },
    close: async () => {
      for (const copy of copies.splice(0)) await copy.close();
      await getCodexAppServerClientManager().close().catch(() => undefined);
      await started.fastify.close();
      await closeLiveServerVault();
      await fs.rm(appDataDir, { recursive: true, force: true });
      vi.unstubAllEnvs();
    },
  };
};
export type MixedDelegationServer = Awaited<ReturnType<typeof startMixedDelegationServer>>;
