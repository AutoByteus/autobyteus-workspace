/**
 * What an application gets when the model its saved setup names is not offered any more (autobyteus-68, AC-007).
 *
 * No runtime is asked before an agent starts, so the setup still reads runnable and each start says it itself: a single
 * agent's first start goes through and its first message fails with the provider's own words; a team member is refused at
 * the start with `RUN_MODEL_NOT_OFFERED`. No turn is sent with another model.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, the configuration fixture's package (one agent
 * and a team) with its backend starting each, and the scripted Codex (`tests/fixtures/agent-runtimes-fake-cli.mjs`, which
 * here refuses a turn with a model its list doesn't hold). No model, no account, no network.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-runtime/application-model-no-longer-offered-built-server.e2e.test.ts --no-watch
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
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_AGENT_SLOT,
  CONFIGURATION_PROBE_APPLICATION_ID,
  CONFIGURATION_PROBE_TEAM_SLOT,
} from "../../../fixtures/application-configuration/build-package.mjs";

type Json = Record<string, any>;

const FAKE_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agent-runtimes-fake-cli.mjs");
const CODEX = "codex_app_server";
/** The model the setup is saved with, then withdrawn; and the one still offered. */
const SAVED_MODEL = "gpt-68-saved";
const OTHER_MODEL = "gpt-5.6-luna";

describe("an application whose saved model is not offered any more (built Studio server, scripted Codex)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-model-gone-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "amg-")));
  const fakeBin = path.join(folder, "bin");
  const fakeState = path.join(folder, "state");
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
  let endpoint = "";
  let pagePath = "";

  const setState = (name: string, value: string) => fs.writeFileSync(path.join(fakeState, name), value);
  const turnModels = (): string[] => {
    const file = path.join(fakeState, "codex-turn-models.log");
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean) : [];
  };
  const rest = async (method: "GET" | "PUT" | "POST", route: string, body?: unknown) => {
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
  const startFromBackend = (query: "launchProbeAgentRun" | "launchProbeRun") => rest("POST", `${pagePath}/backend/queries/${query}`,
    { input: { launchRequestId: `amg-${randomBytes(4).toString("hex")}`, text: "hello" } });

  beforeAll(async () => {
    fs.mkdirSync(fakeBin, { recursive: true });
    fs.mkdirSync(fakeState, { recursive: true });
    fs.mkdirSync(path.join(folder, "home"));
    fs.symlinkSync(FAKE_CLI, path.join(fakeBin, "codex"));
    setState("codex-account", "signedIn");
    setState("codex-models", `${SAVED_MODEL},${OTHER_MODEL}`);
    setState("codex-turn", "complete");
    setState("codex-unlisted-model", "refuse");
    const port = await reserveLoopbackPort();
    server = await startBuiltTestServer({
      runtimeRoot,
      port,
      timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(folder, "home"),
        OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        CODEX_APP_SERVER_COMMAND: path.join(fakeBin, "codex"),
        FAKE_RUNTIME_STATE_DIR: fakeState,
      }),
    });
    const built = buildConfigurationProbePackage({ destination: path.join(folder, "package"), agent: true, runtimeKind: CODEX, model: SAVED_MODEL });
    await graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    const application = (await graphql("{ listApplications { id localApplicationId } }")).listApplications
      .find((entry: Json) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID) as Json;
    endpoint = `/applications/${encodeURIComponent(application.id as string)}`;
    const ensured = await rest("POST", `${endpoint}/backend/ensure-ready`);
    expect(ensured.status, JSON.stringify(ensured.body)).toBe(200);
    pagePath = (await rest("GET", `${endpoint}/page`)).body!.pagePath as string;

    // Saved while it is offered, then withdrawn by the provider.
    for (const slotKey of [CONFIGURATION_PROBE_AGENT_SLOT, CONFIGURATION_PROBE_TEAM_SLOT]) {
      const kind = slotKey === CONFIGURATION_PROBE_AGENT_SLOT ? "AGENT" : "AGENT_TEAM";
      const override = kind === "AGENT"
        ? { kind, runtimeKind: CODEX, llmModelIdentifier: SAVED_MODEL }
        : { kind, defaults: { runtimeKind: CODEX, llmModelIdentifier: SAVED_MODEL }, memberProfiles: [] };
      const saved = await rest("PUT", `${endpoint}/execution-resource-configurations/${slotKey}`, { launchOverride: override });
      expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    }
    setState("codex-models", OTHER_MODEL);
  }, 300_000);

  afterAll(async () => {
    if (server?.child.exitCode === null) await server.stop().catch(() => server!.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(folder, { recursive: true, force: true });
  }, 60_000);

  it("a single agent's first start goes through, and its first message fails with the provider's words naming the model (AC-007)", async () => {
    expect((await rest("GET", `${endpoint}/execution-resource-configurations`)).body!.readiness).toEqual({ status: "RUNNABLE", issues: [] });

    const started = await startFromBackend("launchProbeAgentRun");
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    const conversation = `${pagePath}/agent-conversations/${encodeURIComponent(started.body!.result.bindingId as string)}?version=2`;
    const deadline = Date.now() + 60_000;
    let shown = "";
    while (!shown.includes(SAVED_MODEL) && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      shown = JSON.stringify((await rest("GET", conversation)).body);
    }
    expect(shown, "the application's conversation says which model was refused").toContain(`The '${SAVED_MODEL}' model is not supported`);
    expect(turnModels()).toEqual([SAVED_MODEL]);
  }, 180_000);

  it("a team member's start is refused with RUN_MODEL_NOT_OFFERED naming the saved model, and no turn is sent (AC-007)", async () => {
    const before = turnModels();

    const started = await startFromBackend("launchProbeRun");

    expect(started.status, JSON.stringify(started.body)).not.toBe(200);
    const reply = JSON.stringify(started.body);
    expect(reply).toContain("RUN_MODEL_NOT_OFFERED");
    expect(reply).toContain(`its saved model '${SAVED_MODEL}' is not offered by Codex App Server now`);
    expect(turnModels(), "no agent works on another model").toEqual(before);
  }, 180_000);
});
