/**
 * An application on a node without Codex (autobyteus-68, AC-006). Nothing checks the runtime before a start, so the start
 * itself says it: with no `codex` program, and with the node's own "not installed" program that ends at once with 127, 20
 * starts of an agent and of a team each fail with one plain sentence that names no folder, and the server keeps serving.
 * After Codex is installed, the same application starts both and they answer, with no restart.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, the configuration fixture's package (one agent
 * and a team) with its backend starting each, and in place of `codex`: nothing, then the text the product writes for a
 * runtime that is not installed (`runtime-shim.ts`), then the scripted Codex
 * (`tests/fixtures/agent-runtimes-fake-cli.mjs`). No model, no account, no network.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-runtime/application-codex-not-installed-built-server.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { shimText } from "../../../../src/runtime-management/agent-runtime-installs/runtime-shim.js";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../../fixtures/application-configuration/build-package.mjs";

type Json = Record<string, any>;

const FAKE_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agent-runtimes-fake-cli.mjs");
const SENTENCE = "Codex App Server isn't installed on this node. Install it in Settings → Agent Runtimes.";
const QUERIES = ["launchProbeAgentRun", "launchProbeRun"] as const;

describe("an application on a node without Codex (built Studio server)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-no-codex-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "anc-")));
  const fakeBin = path.join(folder, "bin");
  const fakeState = path.join(folder, "state");
  const codex = path.join(fakeBin, "codex");
  const notInstalledRuns = path.join(fakeState, "not-installed-runs.log");
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
  let pagePath = "";

  const setState = (name: string, value: string) => fs.writeFileSync(path.join(fakeState, name), value);
  const ran = (): number => (fs.existsSync(notInstalledRuns)
    ? fs.readFileSync(notInstalledRuns, "utf8").split("\n").filter(Boolean).length : 0);
  const rest = async (method: "GET" | "POST", route: string, body?: unknown) => {
    const response = await fetch(`${server!.serverUrl}/rest${route}`, {
      method,
      headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) as Json : null };
  };
  const graphql = async (query: string, variables: Json = {}): Promise<Json> => {
    const response = await fetch(`${server!.serverUrl}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  };
  /** One start from the application's backend, as pressing its button does. */
  const start = (query: (typeof QUERIES)[number]) => rest("POST", `${pagePath}/backend/queries/${query}`,
    { input: { launchRequestId: `anc-${randomBytes(4).toString("hex")}`, text: "hello" } });
  const expectNotInstalled = async (label: string, query: (typeof QUERIES)[number]) => {
    const started = await start(query);
    const reply = JSON.stringify(started.body);
    expect(started.status, `${label}: ${reply}`).not.toBe(200);
    expect(reply, label).toContain(SENTENCE);
    for (const technical of [folder, "ENOENT", "EPIPE", "exit code", "spawn "]) {
      expect(reply, `${label} shows no technical text`).not.toContain(technical);
    }
  };
  const expectServerServes = async () => {
    expect(server!.child.exitCode, "the server still runs").toBeNull();
    expect((await graphql("{ listApplications { localApplicationId } }")).listApplications
      .map((entry: Json) => entry.localApplicationId)).toContain(CONFIGURATION_PROBE_APPLICATION_ID);
  };

  beforeAll(async () => {
    fs.mkdirSync(fakeBin, { recursive: true });
    fs.mkdirSync(fakeState, { recursive: true });
    fs.mkdirSync(path.join(folder, "home"));
    server = await startBuiltTestServer({
      runtimeRoot,
      port: await reserveLoopbackPort(),
      timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(folder, "home"),
        OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        CODEX_APP_SERVER_COMMAND: codex,
        FAKE_RUNTIME_STATE_DIR: fakeState,
      }),
    });
    const built = buildConfigurationProbePackage({ destination: path.join(folder, "package"), agent: true,
      runtimeKind: "codex_app_server", model: "gpt-5.6-luna" });
    await graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    const application = (await graphql("{ listApplications { id localApplicationId } }")).listApplications
      .find((entry: Json) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID) as Json;
    const endpoint = `/applications/${encodeURIComponent(application.id as string)}`;
    const ensured = await rest("POST", `${endpoint}/backend/ensure-ready`);
    expect(ensured.status, JSON.stringify(ensured.body)).toBe(200);
    pagePath = (await rest("GET", `${endpoint}/page`)).body!.pagePath as string;
  }, 300_000);

  afterAll(async () => {
    if (server?.child.exitCode === null) await server.stop().catch(() => server!.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(folder, { recursive: true, force: true });
  }, 60_000);

  it("with no codex program, the agent's and the team's start fail with the sentence and the server keeps serving (AC-006)", async () => {
    for (const query of QUERIES) await expectNotInstalled(query, query);
    await expectServerServes();
  }, 180_000);

  it("with a codex that ends at once with 127, 20 starts each fail with the sentence and the server keeps serving (AC-006)", async () => {
    // The product's own "not installed" program, plus one line that counts how often it ran.
    const [shebang, ...shim] = shimText({ command: "codex" } as Parameters<typeof shimText>[0], null).split("\n");
    fs.writeFileSync(codex, [shebang, `echo run >> '${notInstalledRuns}'`, ...shim].join("\n"), { mode: 0o755 });

    for (let attempt = 1; attempt <= 20; attempt += 1) {
      await expectNotInstalled(`start ${attempt}`, QUERIES[attempt % 2]!);
      await expectServerServes();
    }
    expect(ran(), "every start really ran the program").toBeGreaterThanOrEqual(20);
  }, 300_000);

  it("once Codex is installed, the same application starts its agent and its team and they answer, with no restart", async () => {
    fs.rmSync(codex);
    fs.symlinkSync(FAKE_CLI, codex);
    setState("codex-account", "signedIn");
    setState("codex-turn", "complete");
    setState("codex-reply", "Codex is installed and answering.");

    for (const [query, member] of [["launchProbeAgentRun", ""], ["launchProbeRun", "&member=%2Fprobe"]] as const) {
      const started = await start(query);
      expect(started.status, JSON.stringify(started.body)).toBe(200);
      const conversation = `${pagePath}/agent-conversations/${encodeURIComponent(started.body!.result.bindingId as string)}?version=2${member}`;
      await expect.poll(async () => JSON.stringify((await rest("GET", conversation)).body), { timeout: 60_000 })
        .toContain("Codex is installed and answering.");
    }
  }, 180_000);
});
