/**
 * Settings → Agent Runtimes through the real GraphQL API (ticket runtime-lifecycle-review).
 *
 * Purpose: the page's server contract on a test-owned studio server reached over HTTP — the five rows, independent
 * per-runtime checks (one vendor source failing, one slow), Update (success with progress and the kept re-check,
 * exit 0 without a newer version, failure with Try again), Sign in (success, Cancel, time-out with a CLI that
 * ignores SIGTERM), refusals with their codes, Codex with no OpenAI sign-in required (DEC-008), a runtime installed
 * later, no secret in any response, log or data file (AC-011), and every vendor process ending on server close.
 * Ticket remote-node-runtime-sign-in: the node's `agentRuntimeSignInBrowserAvailable` in the web's `AgentRuntimes`
 * document (AR-13). The test server gets `BROWSER` set, as a Docker node's server has it, so the answer is the same
 * on every platform.
 *
 * Prerequisites: none. The four runtime CLIs are `tests/fixtures/agent-runtimes-fake-cli.mjs`, linked as
 * codex/claude/agy/grok in a temp folder and selected through the existing overrides (`CODEX_APP_SERVER_COMMAND`,
 * `CLAUDE_CODE_EXECUTABLE_PATH`, `ANTIGRAVITY_CLI_COMMAND`, `GROK_BUILD_COMMAND`). Their signed-out answers are the
 * real CLIs' own. The four vendor web sources are stubbed inside the test process; no network, no account.
 * The 10-minute operation time-out is shortened to 6 s for this file (the real value is asserted).
 *
 * Command (resolved temp HOME, TESTING.md):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/runtime-availability/agent-runtimes-graphql.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { initializeRuntimeLoggerBootstrap } from "../../../../src/logging/runtime-logger-bootstrap.js";
import type { LoggingConfig } from "../../../../src/config/logging-config.js";
import {
  createGraphqlClient, fakeRuntimeState, installVendorSourceStub, isProcessAlive, CLAUDE_RELEASES_URL, CODEX_RELEASES_URL, GROK_UNIFIED_URL,
  type AgentRuntimeRow,
} from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { openFixtureKeyrings } from "../../helpers/test-keyrings.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";

const SHORT_OPERATION_TIMEOUT_MS = 6_000;
const realTimeout = vi.hoisted(() => ({ value: 0 }));
vi.mock("../../../../src/runtime-management/agent-runtimes/runtime-process-operation.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../../src/runtime-management/agent-runtimes/runtime-process-operation.js")>();
  realTimeout.value = actual.OPERATION_TIMEOUT_MS;
  return { ...actual, OPERATION_TIMEOUT_MS: 6_000 };
});

// The fakes and the overrides exist before any server module loads (the Antigravity command is read at load).
const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  // Grok starts "not installed": its command points at a file that does not exist yet.
  const prepared = prepareFakeRuntimes({ label: "agent-runtimes-e2e", grokInstalled: false });
  // DeepSeek Harness (the fifth row) is not installed here, whatever `dsh` this machine has: its own suites cover it.
  const previousDsh = process.env.DEEPSEEK_HARNESS_COMMAND;
  process.env.DEEPSEEK_HARNESS_COMMAND = `${prepared.root}/not-installed/dsh`;
  // The server reads its sign-in browser fact once from its environment: give it a browser, as a Docker node has.
  const previousBrowser = process.env.BROWSER;
  process.env.BROWSER = "/usr/local/bin/open-vnc-browser-url.sh";
  return {
    ...prepared,
    dispose: async () => {
      if (previousBrowser === undefined) delete process.env.BROWSER; else process.env.BROWSER = previousBrowser;
      if (previousDsh === undefined) delete process.env.DEEPSEEK_HARNESS_COMMAND; else process.env.DEEPSEEK_HARNESS_COMMAND = previousDsh;
      await prepared.dispose();
    },
  };
});

const CODEX = "codex_app_server";
const CLAUDE = "claude_agent_sdk";
const AGY = "antigravity_cli";
const GROK = "grok_build";
const DSH = "deepseek_harness";
const LOGGING: LoggingConfig = {
  pinoLogLevel: "trace", httpAccessLogMode: "all", includeNoisyHttpAccessRoutes: true, scopedLogLevelOverrides: [],
} as LoggingConfig;

describe("Settings → Agent Runtimes GraphQL e2e (real studio server, scripted runtime CLIs)", () => {
  const states = fakeRuntimeState(fake.stateDir);
  const captured: string[] = [];
  let fastify: FastifyInstance;
  let closeKeys: (() => Promise<void>) | undefined;
  let sources: ReturnType<typeof installVendorSourceStub>;
  let client: ReturnType<typeof createGraphqlClient>;
  let restoreStreams: () => void;
  let closed = false;

  const row = async (kind: string): Promise<AgentRuntimeRow> => (await client.rows())[kind]!;
  const waitRow = async (kind: string, label: string, predicate: (row: AgentRuntimeRow) => boolean, ms = 20_000) => {
    let last: AgentRuntimeRow | undefined;
    try {
      await until(async () => predicate(last = await row(kind)), `${kind} ${label}`, ms);
    } catch (error) {
      // The label names the last row read, so it is built after the wait has failed.
      throw new Error(`${(error as Error).message} (last: ${JSON.stringify(last)})`);
    }
    return last!;
  };
  const expectCode = async (promise: ReturnType<typeof client.mutate>, code: string) => {
    const result = await promise;
    expect(result.errors?.[0]?.extensions?.code, JSON.stringify(result)).toBe(code);
    return result.errors![0]!.message;
  };

  beforeAll(async () => {
    // Everything the server writes to stdout/stderr is kept for the secret scan, besides its log file.
    const stdoutWrite = process.stdout.write.bind(process.stdout);
    const stderrWrite = process.stderr.write.bind(process.stderr);
    process.stdout.write = ((chunk: unknown, ...rest: unknown[]) => { captured.push(String(chunk)); return (stdoutWrite as any)(chunk, ...rest); }) as typeof process.stdout.write;
    process.stderr.write = ((chunk: unknown, ...rest: unknown[]) => { captured.push(String(chunk)); return (stderrWrite as any)(chunk, ...rest); }) as typeof process.stderr.write;
    restoreStreams = () => { process.stdout.write = stdoutWrite; process.stderr.write = stderrWrite; };

    // Beta residue must not switch either status discovery or launch to a local key.
    const residue = ["CODEX", "CLAUDE", "ANTIGRAVITY", "GROK"].map(name => `AUTOBYTEUS_${name}_AUTH=api-key`);
    fs.writeFileSync(path.join(fake.dataDir, ".env"), ["AUTOBYTEUS_SERVER_HOST=http://localhost:8000", "APP_ENV=test", ...residue, ""].join("\n"));
    appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
    if (!appConfigProvider.config.isInitialized()) appConfigProvider.config.initialize();
    initializeRuntimeLoggerBootstrap({ logsDir: path.join(fake.dataDir, "logs"), loggingConfig: LOGGING });
    // DeepSeek still needs the vault.
    closeKeys = await openFixtureKeyrings();
    sources = installVendorSourceStub();
    sources.answers.claude = { status: 503, body: "Service Unavailable" };
    const started = await startStudioE2eRuntimeServer("127.0.0.1", { loggingConfig: LOGGING });
    fastify = started.fastify;
    for (const runtime of [CODEX, CLAUDE, AGY, GROK] as const) {
      expect(started.credentialProxyHost.providerRelayAccess.routeFor(runtime)).toEqual({ kind: "direct" });
    }
    client = createGraphqlClient(started.mainUrl, sources.realFetch);
  }, 120_000);

  afterAll(async () => {
    if (!closed) await fastify?.close();
    await closeKeys?.();
    sources?.restore();
    restoreStreams?.();
    await fake.dispose();
  }, 60_000);

  it("AR-01 lists the five runtimes and checks each on its own: one source failing, one slow, one not installed (AC-001, AC-002, AC-005, AC-006, AC-009, QR-002)", async () => {
    expect(realTimeout.value, "the production operation time-out is 10 minutes (DEC-007)").toBe(10 * 60_000);
    expect(await client.order(), "page order").toEqual([CODEX, CLAUDE, AGY, GROK, DSH]);
    const before = await client.rows();
    expect(before[CODEX]!.updates.state, "nothing is checked before the page asks").toBe("NOT_CHECKED");
    expect(before[CODEX]!.checkedAt).toBeNull();

    sources.holdAntigravity();
    const check = await client.mutate("checkAgentRuntimes");
    expect(check).toEqual({ data: { checkAgentRuntimes: true } });
    // The mutation settles once installed versions are read: every installed version is already known.
    const settled = await client.rows();
    expect(settled[CODEX]!.installedVersion).toBe("0.150.0");
    expect(settled[CLAUDE]!.installedVersion).toBe("2.1.200");
    expect(settled[AGY]!.installedVersion).toBe("1.4.3");
    expect(settled[GROK]).toMatchObject({ installed: false, installedVersion: null });
    expect(settled[DSH]).toMatchObject({ installed: false, installedVersion: null, updates: { state: "NOT_CHECKED", latestVersion: null } });

    // Codex and Claude finish while the Antigravity source is still held back.
    const codex = await waitRow(CODEX, "checked", (r) => r.updates.state !== "CHECKING" && r.accounts[0]!.state !== "CHECKING");
    expect(codex).toMatchObject({
      installed: true, installedVersion: "0.150.0", updates: { state: "UPDATE_AVAILABLE", latestVersion: "0.163.0" },
      accounts: [{ state: "SIGNED_OUT" }], signInRoute: "BROWSER", installInstructionsUrl: "https://learn.chatgpt.com/docs/codex/cli",
      runningAgentCount: 0, operation: null,
    });
    expect(codex.checkedAt).not.toBeNull();
    const claude = await waitRow(CLAUDE, "checked", (r) => r.updates.state !== "CHECKING" && r.accounts[0]!.state !== "CHECKING");
    // Unreachable source: Check failed, installed version kept. Signed out = real Claude JSON with exit 1 (CR-001).
    expect(claude).toMatchObject({
      installed: true, installedVersion: "2.1.200", updates: { state: "CHECK_FAILED", latestVersion: null },
      accounts: [{ state: "SIGNED_OUT" }], signInRoute: "COMMAND_LINE", installInstructionsUrl: "https://code.claude.com/docs/en/setup",
    });
    const agyWhileHeld = await row(AGY);
    expect(agyWhileHeld.updates.state, "the slow source holds only its own row").toBe("CHECKING");
    expect(agyWhileHeld.checkedAt).toBeNull();
    expect(await row(GROK)).toMatchObject({
      installed: false, updates: { state: "NOT_CHECKED", latestVersion: null }, accounts: [{ state: "NOT_APPLICABLE" }],
      signInRoute: "BROWSER", installInstructionsUrl: "https://docs.x.ai/build/overview", operation: null,
    });

    sources.releaseAntigravity();
    const agy = await waitRow(AGY, "checked", (r) => r.updates.state !== "CHECKING" && r.accounts[0]!.state !== "CHECKING");
    expect(agy).toMatchObject({
      installed: true, installedVersion: "1.4.3", updates: { state: "UP_TO_DATE", latestVersion: "1.4.3" },
      accounts: [{ state: "SIGNED_OUT" }], signInRoute: "COMMAND_LINE",
      installInstructionsUrl: "https://antigravity.google/docs/getting-started?tab=cli",
    });
    expect(sources.requests).toEqual(expect.arrayContaining([CODEX_RELEASES_URL, CLAUDE_RELEASES_URL]));
    expect(sources.requests.some((url) => /manifests\/(darwin|linux|windows)_(amd64|arm64)\.json$/.test(url))).toBe(true);
  }, 60_000);

  it("AR-02 Check again re-reads every row; the source that failed recovers (AC-002, SCN-A1)", async () => {
    const firstChecked = (await row(CODEX)).checkedAt!;
    sources.answers.claude = { status: 200, body: "2.1.304\n" };
    expect(await client.mutate("checkAgentRuntimes")).toEqual({ data: { checkAgentRuntimes: true } });
    const claude = await waitRow(CLAUDE, "re-checked", (r) => r.updates.state === "UPDATE_AVAILABLE");
    expect(claude.updates.latestVersion).toBe("2.1.304");
    expect(claude.installedVersion).toBe("2.1.200");
    const codex = await waitRow(CODEX, "re-checked", (r) => r.updates.state !== "CHECKING" && r.checkedAt !== firstChecked);
    expect(Date.parse(codex.checkedAt!)).toBeGreaterThan(Date.parse(firstChecked));
  }, 60_000);

  it("AR-03 Update runs the vendor's updater with progress, then 'Updated from X to Y.' that the automatic re-check keeps (AC-003, AR-006)", async () => {
    expect(await client.mutate("updateAgentRuntime", CODEX)).toEqual({ data: { updateAgentRuntime: true } });
    const running = await row(CODEX);
    expect(running.operation).toMatchObject({ kind: "UPDATE", state: "RUNNING", command: "codex update", fromVersion: "0.150.0", toVersion: null, error: null });
    const withStep = await waitRow(CODEX, "progress line", (r) => !!r.operation?.step);
    expect(["Checking for updates…", "Downloading codex 0.163.0…", "Installing…"]).toContain(withStep.operation!.step);
    const done = await waitRow(CODEX, "updated", (r) => r.operation?.state === "SUCCEEDED");
    expect(done.operation).toMatchObject({ kind: "UPDATE", command: "codex update", fromVersion: "0.150.0", toVersion: "0.163.0", step: null, error: null });
    expect(done.installedVersion).toBe("0.163.0");
    const rechecked = await waitRow(CODEX, "re-checked after update", (r) => r.updates.state === "UP_TO_DATE");
    expect(rechecked.operation?.state, "the automatic re-check keeps the result").toBe("SUCCEEDED");
    expect(isProcessAlive(states.pid("codex", "update")), "updater exited").toBe(false);

    // A user-started check clears the finished result.
    await client.mutate("checkAgentRuntimes");
    const cleared = await waitRow(CODEX, "cleared", (r) => r.updates.state === "UP_TO_DATE");
    expect(cleared.operation).toBeNull();
  }, 60_000);

  it("AR-04 Update that exits 0 without a newer version is a failure with the vendor's text, version unchanged (AC-003)", async () => {
    states.set("claude-update", "upToDate");
    expect(await client.mutate("updateAgentRuntime", CLAUDE)).toEqual({ data: { updateAgentRuntime: true } });
    // runChange publishes the failure before its automatic version recheck finishes.
    const failed = await waitRow(CLAUDE, "failed update re-checked",
      (r) => r.operation?.state === "FAILED" && r.updates.state !== "CHECKING");
    expect(failed.operation).toMatchObject({ kind: "UPDATE", command: "claude update", fromVersion: "2.1.200", toVersion: null, step: null });
    expect(failed.operation!.error).toContain("Claude is up to date!");
    expect(failed.installedVersion).toBe("2.1.200");
    expect(failed.updates).toEqual({ state: "UPDATE_AVAILABLE", latestVersion: "2.1.304", channel: null, newerChannel: null });
  }, 60_000);

  it("AR-05 Update failure shows the vendor's message without terminal codes; Try again runs it again; busy is refused (AC-003)", async () => {
    expect(await client.mutate("updateAgentRuntime", AGY)).toEqual({ data: { updateAgentRuntime: true } });
    const busy = await expectCode(client.mutate("updateAgentRuntime", AGY), "AGENT_RUNTIME_BUSY");
    expect(busy).toBe("This runtime is already updating or signing in.");
    const failed = await waitRow(AGY, "update failed", (r) => r.operation?.state === "FAILED");
    expect(failed.operation!.error).toContain("Error: update failed: permission denied writing /fake/agy/bin/agy");
    expect(failed.operation!.error).not.toMatch(/\u001b/);
    expect(failed.installedVersion).toBe("1.4.3");

    // Try again: the same mutation starts a new update after a failure.
    expect(await client.mutate("updateAgentRuntime", AGY)).toEqual({ data: { updateAgentRuntime: true } });
    expect((await row(AGY)).operation?.state).toBe("RUNNING");
    await waitRow(AGY, "second update failed", (r) => r.operation?.state === "FAILED");
  }, 60_000);

  it("AR-06 refuses what the page never offers, with codes and safe messages", async () => {
    expect(await expectCode(client.mutate("updateAgentRuntime", GROK), "AGENT_RUNTIME_NOT_INSTALLED")).toBe("This runtime is not installed.");
    expect(await client.mutate("startAgentRuntimeSignIn", GROK)).toEqual({ data: { startAgentRuntimeSignIn: { code: "AGENT_RUNTIME_NOT_INSTALLED", accountId: null } } });
    for (const kind of ["autobyteus", "no_such_runtime"]) {
      expect(await expectCode(client.mutate("updateAgentRuntime", kind), "AGENT_RUNTIME_UNKNOWN")).toBe(`Unknown agent runtime '${kind}'.`);
    }
  }, 30_000);

  it("AR-07 Sign in starts the runtime's own login, keeps terminal output out of GraphQL, and ends Signed in (AC-007, AC-011)", async () => {
    expect(await client.mutate("startAgentRuntimeSignIn", CODEX)).toEqual({ data: { startAgentRuntimeSignIn: { code: null, accountId: null } } });
    await until(() => isProcessAlive(states.pid("codex", "login")), "codex login started");
    const running = await row(CODEX);
    expect(running.operation).toEqual({ outcome: null, outcomeAccountId: null, accountId: "default", kind: "SIGN_IN", state: "RUNNING", command: null, step: null, fromVersion: null, toVersion: null, error: null });
    expect(running.accounts[0]!.state).toBe("SIGNED_OUT");
    expect(await expectCode(client.mutate("updateAgentRuntime", CODEX), "AGENT_RUNTIME_BUSY")).toBe("This runtime is already updating or signing in.");

    states.set("codex-login", "complete");
    const signedIn = await waitRow(CODEX, "signed in", (r) => r.accounts[0]!.state === "SIGNED_IN");
    expect(signedIn.operation).toMatchObject({ state: "FINISHED", outcome: "signedIn", outcomeAccountId: "default" });
    expect(signedIn.accounts[0]).toMatchObject({ active: true, email: "codex-own@example.invalid" });
    await until(() => !isProcessAlive(states.pid("codex", "login")), "codex login exited");
  }, 60_000);

  it("AR-08 Cancel stops the login process and returns the row to Sign in (AC-007 cancel, QR-003)", async () => {
    states.set("codex-account", "signedOut");
    states.clearPid("codex", "login");
    await client.mutate("checkAgentRuntimes");
    await waitRow(CODEX, "signed out again", (r) => r.accounts[0]!.state === "SIGNED_OUT");
    expect(await client.mutate("startAgentRuntimeSignIn", CODEX)).toEqual({ data: { startAgentRuntimeSignIn: { code: null, accountId: null } } });
    await until(() => isProcessAlive(states.pid("codex", "login")), "codex login started");
    const pid = states.pid("codex", "login");
    expect(await client.mutate("endAgentRuntimeSignIn", CODEX)).toEqual({ data: { endAgentRuntimeSignIn: { code: null, accountId: null } } });
    const cancelled = await waitRow(CODEX, "cancelled", (r) => r.operation === null);
    expect(cancelled.accounts[0]!.state).toBe("SIGNED_OUT");
    await until(() => !isProcessAlive(pid), "codex login stopped", 10_000);
    // Cancel with nothing running is harmless.
    expect(await client.mutate("endAgentRuntimeSignIn", CODEX)).toEqual({ data: { endAgentRuntimeSignIn: { code: null, accountId: null } } });
  }, 60_000);

  it("AR-09 a runtime installed later appears on the next check; a login that never finishes times out, even ignoring SIGTERM (AC-005, AC-007 time-out, QR-003)", async () => {
    process.env.GROK_BUILD_COMMAND = path.join(fake.binDir, "grok");
    await client.mutate("checkAgentRuntimes");
    const grok = await waitRow(GROK, "installed", (r) => r.installed && r.updates.state !== "CHECKING" && r.accounts[0]!.state !== "CHECKING");
    expect(grok).toMatchObject({ installedVersion: "1.0.62", updates: { state: "UP_TO_DATE", latestVersion: "1.0.62" }, accounts: [{ state: "SIGNED_OUT" }], signInRoute: "BROWSER" });

    const started = Date.now();
    expect(await client.mutate("startAgentRuntimeSignIn", GROK)).toEqual({ data: { startAgentRuntimeSignIn: { code: null, accountId: null } } });
    await until(() => isProcessAlive(states.pid("grok", "login")), "grok login started");
    const pid = states.pid("grok", "login");
    const timedOut = await waitRow(GROK, "did not finish", (r) => r.operation?.state === "DID_NOT_FINISH", 30_000);
    const elapsed = Date.now() - started;
    expect(timedOut.operation).toMatchObject({ kind: "SIGN_IN", command: null, step: null, error: null });
    expect(timedOut.accounts[0]!.state).toBe("SIGNED_OUT");
    expect(isProcessAlive(pid), "SIGKILL after the ignored SIGTERM").toBe(false);
    expect(states.read("grok-login-signals.log")).toContain("SIGTERM ignored");
    expect(elapsed, "time-out, then the 3 s SIGKILL grace").toBeGreaterThanOrEqual(SHORT_OPERATION_TIMEOUT_MS + 3_000 - 500);

    // Try again starts a new login; it can be cancelled.
    expect(await client.mutate("startAgentRuntimeSignIn", GROK)).toEqual({ data: { startAgentRuntimeSignIn: { code: null, accountId: null } } });
    expect((await row(GROK)).operation?.state).toBe("RUNNING");
    await client.mutate("endAgentRuntimeSignIn", GROK);
    await waitRow(GROK, "cancelled", (r) => r.operation === null, 15_000);
  }, 90_000);

  it("AR-10 Codex with no OpenAI sign-in required shows no account state (DEC-008); a signed-in Grok reads Signed in", async () => {
    states.set("codex-account", "notRequired");
    states.set("grok-account", "signedIn");
    await client.mutate("checkAgentRuntimes");
    expect((await waitRow(CODEX, "not applicable", (r) => r.accounts[0]!.state === "NOT_APPLICABLE")).installed).toBe(true);
    await waitRow(GROK, "signed in", (r) => r.accounts[0]!.state === "SIGNED_IN");
    states.set("codex-account", "signedOut");
  }, 60_000);

  it("AR-11 only Settings and the private account file carry emails; no URL or code in responses, logs or files (AC-011, REQ-008)", async () => {
    // Make the signed-in answers (with account e-mails) pass through the server once more.
    states.set("claude-account", "signedIn");
    states.set("codex-account", "signedIn");
    await client.mutate("checkAgentRuntimes");
    await waitRow(CLAUDE, "claude signed in", (r) => r.accounts[0]!.state === "SIGNED_IN");
    await waitRow(CODEX, "codex signed in", (r) => r.accounts[0]!.state === "SIGNED_IN");

    const secrets = states.emittedSecrets();
    expect(secrets.length, "the fakes printed secrets for the scan to look for").toBeGreaterThanOrEqual(5);
    const markers = [...secrets, "FAKE-SECRET"];
    const dataFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full); else if (entry.isFile()) dataFiles.push(full); // not the node-access control socket
      }
    };
    walk(fake.dataDir);
    const logFile = path.join(fake.dataDir, "logs", "server.log");
    expect(fs.existsSync(logFile), "server log file exists").toBe(true);
    expect(fs.statSync(logFile).size, "trace-level server log was written").toBeGreaterThan(0);
    const corpora: Record<string, string> = {
      apiResponses: client.responses.map(body => {
        const response = JSON.parse(body);
        for (const row of response.data?.agentRuntimes ?? []) {
          for (const account of row.accounts) delete account.email;
        }
        return JSON.stringify(response);
      }).join("\n"),
      stdoutAndStderr: captured.join(""),
      ...Object.fromEntries(dataFiles.map((file) => [path.relative(fake.dataDir, file), fs.readFileSync(file, "latin1")])),
    };
    expect(client.responses.length).toBeGreaterThan(50);
    const metadata = path.join("agent-runtime-accounts", "accounts.json");
    expect(corpora[metadata]).toContain("codex-own@example.invalid");
    const hits = Object.entries(corpora).flatMap(([where, text]) =>
      markers.filter(marker => !(where === metadata && marker.endsWith("@example.invalid")) && text.includes(marker))
        .map(marker => `${where}: ${marker}`));
    console.info(`[AR-11] scanned ${client.responses.length} API responses, ${captured.length} stdout/stderr writes, ${dataFiles.length} data files; markers ${markers.length}; hits ${hits.length}`);
    expect(hits).toEqual([]);
  }, 60_000);

  it("AR-13 the web's AgentRuntimes document reads the rows and the node's sign-in browser fact, which polls and sign-ins never change (remote-node-runtime-sign-in REQ-002, QR-002)", async () => {
    // The web page's exact document (autobyteus-web/graphql/queries/agentRuntimesQueries.ts).
    const document = `query AgentRuntimes {
      agentRuntimes {
        runtimeKind installed installedVersion
        updates { state latestVersion }
        accounts { state }
        signInRoute installInstructionsUrl runningAgentCount
        operation { accountId kind state command step fromVersion toVersion error }
        checkedAt
      }
      agentRuntimeSignInBrowserAvailable
    }`;
    const read = async () => {
      const result = await client.post(document);
      expect(result.errors, JSON.stringify(result.errors)).toBeUndefined();
      return result.data as { agentRuntimes: AgentRuntimeRow[]; agentRuntimeSignInBrowserAvailable: unknown };
    };
    const first = await read();
    expect(first.agentRuntimeSignInBrowserAvailable).toBe(true);
    expect(first.agentRuntimes.map((r) => r.runtimeKind)).toEqual([CODEX, CLAUDE, AGY, GROK, DSH]);
    // A node-level field: no row carries it.
    expect(first.agentRuntimes.every((r) => !("agentRuntimeSignInBrowserAvailable" in r))).toBe(true);
    // The fact is fixed for the server's lifetime: a running sign-in and later reads give the same answer.
    states.set("codex-account", "signedOut");
    states.clearPid("codex", "login");
    await client.mutate("checkAgentRuntimes");
    await waitRow(CODEX, "signed out", (r) => r.accounts[0]!.state === "SIGNED_OUT");
    expect(await client.mutate("startAgentRuntimeSignIn", CODEX)).toEqual({ data: { startAgentRuntimeSignIn: { code: null, accountId: null } } });
    const whileSigningIn = await read();
    expect(whileSigningIn.agentRuntimeSignInBrowserAvailable).toBe(true);
    expect(whileSigningIn.agentRuntimes.find((r) => r.runtimeKind === CODEX)!.operation).toMatchObject({ accountId: "default", kind: "SIGN_IN", state: "RUNNING", command: null, step: null, error: null });
    expect(await client.mutate("endAgentRuntimeSignIn", CODEX)).toEqual({ data: { endAgentRuntimeSignIn: { code: null, accountId: null } } });
    await waitRow(CODEX, "cancelled", (r) => r.operation === null, 15_000);
    expect((await read()).agentRuntimeSignInBrowserAvailable).toBe(true);
  }, 60_000);

  it("AR-14 shows a prerelease as it is and orders it by SemVer precedence: update available, updated to the release, newer than the latest (autobyteus-393 AC-001, AC-002, AC-005)", async () => {
    // A preview build of Codex is installed and the latest release is its stable version.
    states.set("codex-version", "0.170.0-alpha.2");
    sources.answers.codex = { status: 302, body: "rust-v0.170.0" };
    await client.mutate("checkAgentRuntimes");
    const behind = await waitRow(CODEX, "prerelease checked", (r) => r.updates.state !== "CHECKING" && r.installedVersion === "0.170.0-alpha.2");
    expect(behind).toMatchObject({ installedVersion: "0.170.0-alpha.2", updates: { state: "UPDATE_AVAILABLE", latestVersion: "0.170.0" } });

    // Update installs the release: an update from the prerelease to its release succeeded.
    states.set("codex-update-to", "0.170.0");
    expect(await client.mutate("updateAgentRuntime", CODEX)).toEqual({ data: { updateAgentRuntime: true } });
    const updated = await waitRow(CODEX, "updated", (r) => r.operation?.kind === "UPDATE" && r.operation.state !== "RUNNING");
    expect(updated.operation).toMatchObject({ kind: "UPDATE", state: "SUCCEEDED", fromVersion: "0.170.0-alpha.2", toVersion: "0.170.0", error: null });
    expect(updated.installedVersion).toBe("0.170.0");
    // The automatic re-check after the update shows "Up to date" as soon as the latest version is read, but it ends
    // (checkedAt moves) only when the sign-in read ends too; a check started before that is skipped for this row.
    const reChecked = await waitRow(CODEX, "re-checked", (r) => r.updates.state === "UP_TO_DATE" && r.checkedAt !== updated.checkedAt);
    expect(reChecked.updates.latestVersion).toBe("0.170.0");

    // A preview of the next version is newer than the latest release: no update is offered.
    states.set("codex-version", "0.171.0-rc.1");
    await client.mutate("checkAgentRuntimes");
    const ahead = await waitRow(CODEX, "newer prerelease checked", (r) => r.updates.state !== "CHECKING" && r.installedVersion === "0.171.0-rc.1");
    expect(ahead.updates).toEqual({ state: "UP_TO_DATE", latestVersion: "0.170.0", channel: null, newerChannel: null });
  }, 60_000);

  it("AR-882 separates Grok's own check and Update from the optional unified version (autobyteus-882 AC-001…005)", async () => {
    const executable = path.join(fake.binDir, "grok");
    process.env.GROK_BUILD_COMMAND = executable;
    const checks = () => sources.requests.filter((url) => url === GROK_UNIFIED_URL).length;
    const recheck = async (label: string, expectedRequests: number) => {
      const before = (await row(GROK)).checkedAt;
      const count = checks();
      expect(await client.mutate("checkAgentRuntimes")).toEqual({ data: { checkAgentRuntimes: true } });
      const result = await waitRow(GROK, label, (r) => r.checkedAt !== null && r.checkedAt !== before
        && r.updates.state !== "CHECKING" && r.accounts[0]!.state !== "CHECKING");
      expect(checks() - count, label).toBe(expectedRequests);
      return result.updates;
    };
    const hint = {
      channel: "unified", version: "2.0.25", switchCommand: executable + " update --channel unified",
    };
    const current = { state: "UP_TO_DATE", latestVersion: "1.0.62", channel: "stable", newerChannel: hint };
    states.set("grok-channel", "stable");
    expect(await recheck("stable", 1)).toEqual(current);
    states.set("grok-latest", "unavailable");
    expect(await recheck("own check failed", 0)).toEqual({
      state: "CHECK_FAILED", latestVersion: null, channel: null, newerChannel: null,
    });
    states.set("grok-latest", "1.0.62");
    expect(await recheck("recovered", 1)).toEqual(current);

    const unified = sources.answers.grok;
    for (const answer of [{ status: 503, body: "Service Unavailable" }, { status: 200, body: "no version" }]) {
      sources.answers.grok = answer;
      expect(await recheck(answer.body, 1)).toEqual({ ...current, newerChannel: null });
    }
    sources.answers.grok = unified;
    states.set("grok-channel", "none");
    expect(await recheck("unnamed", 0)).toEqual({ ...current, channel: null, newerChannel: null });

    states.set("grok-channel", "alpha");
    states.set("grok-latest", "1.0.63");
    expect(await recheck("alpha update", 1)).toEqual({
      state: "UPDATE_AVAILABLE", latestVersion: "1.0.63", channel: "alpha", newerChannel: hint,
    });
    // The version can settle while the previous account read is still in flight.
    const beforeUpdate = (await row(GROK)).checkedAt;
    expect(await client.mutate("updateAgentRuntime", GROK)).toEqual({ data: { updateAgentRuntime: true } });
    const updated = await waitRow(GROK, "alpha installed", (r) => r.operation?.state === "SUCCEEDED"
      && r.checkedAt !== beforeUpdate && r.installedVersion === "1.0.63" && r.updates.state === "UP_TO_DATE");
    expect(updated.updates).toEqual({ ...current, channel: "alpha", latestVersion: "1.0.63" });
    const updates = (states.read("cli-calls.log") ?? "").split("\n").filter((line) => line.includes(" grok update")
      && !line.endsWith(" grok update --check --json"));
    expect(updates).toEqual([expect.stringMatching(/ grok update$/)]);

    const switchNow = () => client.mutate("switchAgentRuntimeChannel", GROK);
    const command = "grok update --channel unified";
    const switches = () => (states.read("cli-calls.log") ?? "").split("\n").filter((line) => line.endsWith(" " + command));
    expect(switches()).toHaveLength(0);
    const before = (await row(GROK)).checkedAt;
    expect(await switchNow()).toEqual({ data: { switchAgentRuntimeChannel: true } });
    const refused = await waitRow(GROK, "refused and rechecked", (r) => r.operation?.state === "FAILED"
      && r.checkedAt !== before && r.updates.state !== "CHECKING" && !!r.updates.newerChannel);
    expect(refused.operation).toMatchObject({
      kind: "SWITCH_CHANNEL", command, fromVersion: "1.0.63", error: expect.stringContaining("unknown channel"),
    });
    expect(refused.installedVersion).toBe("1.0.63");
    expect(refused.updates).toEqual(updated.updates);
    expect(switches()).toHaveLength(1);

    states.set("grok-switch", "succeed");
    states.set("grok-switch-finish", "wait");
    expect(await switchNow()).toEqual({ data: { switchAgentRuntimeChannel: true } });
    try {
      const busy = await waitRow(GROK, "switching", (r) => r.operation?.step === "Installing Grok 2.0.25");
      expect(busy.operation).toMatchObject({ kind: "SWITCH_CHANNEL", state: "RUNNING", command });
      await expectCode(switchNow(), "AGENT_RUNTIME_BUSY");
      await expectCode(client.mutate("updateAgentRuntime", GROK), "AGENT_RUNTIME_BUSY");
    } finally {
      states.set("grok-switch-finish", "complete");
    }
    const switched = await waitRow(GROK, "switched and rechecked", (r) => r.operation?.state === "SUCCEEDED"
      && r.checkedAt !== refused.checkedAt && r.updates.state === "UP_TO_DATE");
    expect(switched.operation).toMatchObject({ kind: "SWITCH_CHANNEL", command, fromVersion: "1.0.63", toVersion: "2.0.25" });
    expect(switched.installedVersion).toBe("2.0.25");
    expect(switched.updates).toEqual({ state: "UP_TO_DATE", latestVersion: "2.0.25", channel: null, newerChannel: null });
    await expectCode(switchNow(), "AGENT_RUNTIME_NO_NEWER_CHANNEL");
    expect(switches()).toHaveLength(2);
  });

  it("AR-12 closing the server stops a running vendor process (QR-003, SCN-A4)", async () => {
    states.set("codex-account", "signedOut");
    states.clearPid("codex", "login");
    await client.mutate("checkAgentRuntimes");
    await waitRow(CODEX, "signed out", (r) => r.accounts[0]!.state === "SIGNED_OUT");
    expect(await client.mutate("startAgentRuntimeSignIn", CODEX)).toEqual({ data: { startAgentRuntimeSignIn: { code: null, accountId: null } } });
    await until(() => isProcessAlive(states.pid("codex", "login")), "codex login started");
    const pid = states.pid("codex", "login");
    closed = true;
    await fastify.close();
    await until(() => !isProcessAlive(pid), "login stopped by server close", 10_000);
  }, 60_000);
});
