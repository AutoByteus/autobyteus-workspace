/**
 * "Sign in" on a node that has not checked any runtime, through the real GraphQL API (ticket autobyteus-55, AC-006).
 *
 * Purpose: an application's setup page offers Sign in before anything has checked the runtimes (a node that has just
 * started, or one with update checks off whose Settings → Agent Runtimes was never opened). The mutation must start
 * the runtime's own login there. Only that runtime's installed version is read first: no check, no latest-version
 * source, no other row. A login that ends without signing in says so and can be started again; a runtime that is not
 * installed is still refused. `agent-runtimes-graphql.e2e.test.ts` checks before every sign-in, so it cannot reach
 * this state; this file never calls `checkAgentRuntimes`.
 *
 * Prerequisites: none. The runtime CLIs are `tests/fixtures/agent-runtimes-fake-cli.mjs`; update checks are off, so
 * the node's own background check never runs. The cases share one server and run in order: the first needs it unchecked.
 *
 * Command (resolved temp HOME, TESTING.md):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/runtime-availability/agent-runtimes-sign-in-before-check.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import {
  createGraphqlClient, fakeRuntimeState, installVendorSourceStub, isProcessAlive, type AgentRuntimeRow,
} from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { openFixtureKeyrings } from "../../helpers/test-keyrings.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";

// The fakes and the overrides exist before any server module loads (the Antigravity command is read at load).
const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  const prepared = prepareFakeRuntimes({ label: "agent-runtimes-unchecked-sign-in", grokInstalled: false });
  const previousDsh = process.env.DEEPSEEK_HARNESS_COMMAND;
  process.env.DEEPSEEK_HARNESS_COMMAND = `${prepared.root}/not-installed/dsh`;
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
const GROK = "grok_build";

describe("Sign in before any runtime check (real studio server, scripted runtime CLIs)", () => {
  const states = fakeRuntimeState(fake.stateDir);
  let fastify: FastifyInstance;
  let closeKeys: (() => Promise<void>) | undefined;
  let sources: ReturnType<typeof installVendorSourceStub>;
  let client: ReturnType<typeof createGraphqlClient>;

  const row = async (kind: string): Promise<AgentRuntimeRow> => (await client.rows())[kind]!;
  const waitRow = async (kind: string, label: string, predicate: (row: AgentRuntimeRow) => boolean) => {
    let last: AgentRuntimeRow | undefined;
    try {
      await until(async () => predicate(last = await row(kind)), `${kind} ${label}`, 20_000);
    } catch (error) {
      throw new Error(`${(error as Error).message} (last: ${JSON.stringify(last)})`);
    }
    return last!;
  };
  /** `<runtime> <args>` of every CLI call the server has made (`cli-calls.log`: `<ms> <pid> <runtime> <args>`). */
  const cliCalls = (): string[] => (states.read("cli-calls.log") ?? "").split("\n").filter(Boolean)
    .map((line) => line.split(" ").slice(2).join(" "));

  beforeAll(async () => {
    fs.writeFileSync(path.join(fake.dataDir, ".env"),
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\nENABLE_UPDATE_CHECKS=false\n");
    appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
    if (!appConfigProvider.config.isInitialized()) appConfigProvider.config.initialize();
    // Even a version-only row reads the node's auth choice. Open this fixture's empty vault as startup would.
    closeKeys = await openFixtureKeyrings();
    sources = installVendorSourceStub();
    const started = await startStudioE2eRuntimeServer("127.0.0.1");
    fastify = started.fastify;
    client = createGraphqlClient(started.mainUrl, sources.realFetch);
  }, 120_000);

  afterAll(async () => {
    await fastify?.close();
    await closeKeys?.();
    sources?.restore();
    await fake.dispose();
  }, 60_000);

  it("SB-01 starts the login on a runtime no check has read, reading only its installed version", async () => {
    const before = await client.rows();
    expect(Object.values(before).map((entry) => [entry.installed, entry.checkedAt, entry.operation]), "nothing is checked")
      .toEqual(Object.values(before).map(() => [false, null, null]));
    const callsBefore = cliCalls().length;

    expect(await client.mutate("startAgentRuntimeSignIn", CODEX)).toEqual({ data: { startAgentRuntimeSignIn: { code: null, accountId: null } } });
    await until(() => isProcessAlive(states.pid("codex", "login")), "codex login started");

    expect(cliCalls().slice(callsBefore), "one version read, then the login").toEqual(["codex --version", "codex login"]);
    const after = await client.rows();
    expect(after[CODEX]).toMatchObject({
      installed: true, installedVersion: "0.150.0", checkedAt: null, updates: { state: "NOT_CHECKED", latestVersion: null },
      operation: { kind: "SIGN_IN", state: "RUNNING" },
    });
    expect(after[CODEX]!.accounts, "no sign-in reading before the login").toEqual([{ ...before[CODEX]!.accounts[0], state: "CHECKING" }]);
    expect(after[CODEX]!.checkInProgress).toBe(false);
    const others = (rows: Record<string, AgentRuntimeRow>) => Object.values(rows).filter((entry) => entry.runtimeKind !== CODEX);
    expect(others(after), "no other runtime is touched").toEqual(others(before));
    expect(sources.requests, "no latest-version source is asked").toEqual([]);
  }, 60_000);

  it("SB-02 a login that ends without signing in says so, and the next one starts and signs in", async () => {
    const first = states.pid("codex", "login")!;
    process.kill(first, "SIGKILL");
    const failed = await waitRow(CODEX, "did not finish", (r) => r.operation?.state === "DID_NOT_FINISH");
    expect(failed).toMatchObject({ operation: { kind: "SIGN_IN" }, accounts: [{ state: "SIGNED_OUT" }], checkedAt: null });

    states.clearPid("codex", "login");
    expect(await client.mutate("startAgentRuntimeSignIn", CODEX)).toEqual({ data: { startAgentRuntimeSignIn: { code: null, accountId: null } } });
    await until(() => isProcessAlive(states.pid("codex", "login")), "second codex login started");
    expect((await row(CODEX)).operation).toMatchObject({ kind: "SIGN_IN", state: "RUNNING" });
    states.set("codex-login", "complete");
    const signedIn = await waitRow(CODEX, "signed in", (r) => r.accounts[0]!.state === "SIGNED_IN");
    expect(signedIn.operation).toMatchObject({ state: "FINISHED", outcome: "signedIn", outcomeAccountId: "default" });
    expect(signedIn.accounts[0]).toMatchObject({ active: true, email: "codex-own@example.invalid" });
  }, 60_000);

  it("SB-03 still refuses a runtime that is not installed, and starts no login", async () => {
    const refused = await client.mutate("startAgentRuntimeSignIn", GROK);
    expect(refused).toEqual({ data: { startAgentRuntimeSignIn: { code: "AGENT_RUNTIME_NOT_INSTALLED", accountId: null } } });
    expect(await row(GROK)).toMatchObject({ installed: false, installedVersion: null, checkedAt: null, operation: null });
    expect(cliCalls().filter((call) => call.startsWith("grok "))).toEqual([]);
  }, 60_000);
});
