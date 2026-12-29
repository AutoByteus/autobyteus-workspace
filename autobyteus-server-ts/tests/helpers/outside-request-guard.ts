import { isLoopbackHost } from "../../../test-support/node-access/owner-credential-attachment.mjs";

/**
 * Gates of E2E suites whose models and providers are all scripted on this computer. Add a new such gate here: an
 * unlisted `RUN_*` gate counts as live and turns the guard off for the whole run.
 */
const SCRIPTED_GATES = new Set([
  "RUN_AGY_ERROR_BROWSER",
  "RUN_AGY_FAILURE_E2E",
  "RUN_BACKGROUND_TASK_STATUS_E2E",
  "RUN_BUSY_STOP_NOW_E2E",
  "RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK",
  "RUN_CLAUDE_RESTORE_LOOPBACK",
  "RUN_CODEX_PEER_BUDGET_E2E",
  "RUN_CONTEXT_FILE_PROCESS_E2E",
  "RUN_DEEPSEEK_HARNESS_SCRIPTED_E2E",
  "RUN_DEEPSEEK_HARNESS_STANDALONE_E2E",
  "RUN_DISK_FULL_CONTEXT_FILE_E2E",
  "RUN_GROK_SCRIPTED_E2E",
  "RUN_HISTORY_LIST_TIMING",
  "RUN_LARGE_CONTEXT_FILE_E2E",
  "RUN_LARGE_RUN_ACTIVATION_TIMING",
  "RUN_NATIVE_APP_TOOL_SEARCH_E2E",
  "RUN_NATIVE_BACKGROUND_TASK_E2E",
  "RUN_NATIVE_BUSY_MESSAGE_E2E",
  "RUN_NATIVE_STANDALONE_SHUTDOWN_E2E",
  "RUN_ORG_CONVERSION_COST_E2E",
  "RUN_PEER_BACKGROUND_STATUS_E2E",
  "RUN_PLATFORM_NOTICE_IDENTITY_E2E",
  "RUN_READ_FILE_E2E",
  "RUN_RESTART_REMINDER_E2E",
  "RUN_ROUTING_WINDOW_E2E",
  "RUN_RUNNING_RUNS_DOCKER_E2E",
  "RUN_RUNNING_RUNS_E2E",
  "RUN_STORED_ROUTER_E2E",
  "RUN_TOKEN_TPS_E2E",
  "RUN_TURN_FAILURE_CONTINUE_E2E",
  "RUN_TURN_FAILURE_CONTINUE_LARGE_TEAM",
  "RUN_USAGE_LIMIT_PEER_E2E",
  "RUN_USAGE_LIMIT_SWITCH_E2E",
]);
/** Gates that do not start with `RUN_`. */
const OTHER_LIVE_GATES = new Set(["SEARCH_MEMORY_LIVE_E2E"]);

/** Whether a gate of this run asks for a real provider, tool or service. */
export const isLiveRun = (environment: Readonly<Record<string, string | undefined>>): boolean =>
  // `loopback` is the scripted form of `RUN_CODEX_PROVIDER_RESTORE`.
  Object.entries(environment).some(([name, value]) => Boolean(value) && value !== "0" && value !== "loopback"
    && (OTHER_LIVE_GATES.has(name) || (name.startsWith("RUN_") && !SCRIPTED_GATES.has(name))));

/** Lets `fetch` reach this computer only: a request to any other host fails, names the host and is remembered. */
export const createOutsideRequestGuard = () => {
  const refused = new Set<string>();
  const allowed = new Set<string>();
  return {
    guard: (realFetch: typeof fetch): typeof fetch => async (input, init) => {
      const request = input instanceof Request ? input : null;
      const url = new URL(request?.url ?? String(input));
      if (!url.protocol.startsWith("http") || isLoopbackHost(url.hostname) || allowed.has(url.hostname)) return realFetch(input, init);
      // Without the query, which can carry a key.
      const refusal = `${init?.method ?? request?.method ?? "GET"} ${url.origin}${url.pathname}`;
      refused.add(refusal);
      throw new TypeError(`fetch failed: this test does not answer ${url.hostname} (${refusal})`);
    },
    /** A host name the suite reaches on purpose; the suite says why. */
    allow: (hostname: string): void => { allowed.add(hostname); },
    /** Product code may catch the failed request, so the test file fails at its end too. */
    assertNothingRefused: (): void => {
      if (refused.size) throw new Error(`Requests to hosts this test file does not answer: ${[...refused].join(", ")}`);
    },
  };
};

/** The guard of this test file's process, installed by `tests/setup/outside-requests.ts`. */
export const outsideRequests = createOutsideRequestGuard();
