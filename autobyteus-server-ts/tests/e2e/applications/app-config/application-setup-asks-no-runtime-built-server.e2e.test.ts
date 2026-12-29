/**
 * Setting an application up asks no agent runtime (autobyteus-68, AC-005): with two applications, each a team of three on
 * Codex, a server start, an import, a package reload, two reads of each setup, a Save and a Reset start no program of the
 * runtime and ask it for no model list. A start from the application's backend afterwards does reach the runtime, so the
 * counts are read from a runtime that records its calls.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, two packages of the configuration fixture (one
 * present at start, one imported), and the scripted Codex (`tests/fixtures/agent-runtimes-fake-cli.mjs`), which records
 * every call of it and every app-server request. No model, no account, no network.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-config/application-setup-asks-no-runtime-built-server.e2e.test.ts --no-watch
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
  CONFIGURATION_PROBE_TEAM_SLOT,
} from "../../../fixtures/application-configuration/build-package.mjs";

type Json = Record<string, any>;

const FAKE_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agent-runtimes-fake-cli.mjs");
const CODEX = "codex_app_server";
const MODEL = "gpt-5.6-luna";
const APPLICATIONS = ["setup-first", "setup-second"] as const;

/** The fixture's team has one member; this one has three, each an agent of its own. */
const withThreeMembers = (applicationRoot: string): void => {
  const team = path.join(applicationRoot, "agent-teams", "probe-team");
  const config = JSON.parse(fs.readFileSync(path.join(team, "team-config.json"), "utf8")) as Json;
  for (const name of ["second", "third"]) {
    fs.cpSync(path.join(team, "agents", "probe"), path.join(team, "agents", name), { recursive: true });
    config.members.push({ memberName: name, ref: name, refScope: "team_local" });
  }
  fs.writeFileSync(path.join(team, "team-config.json"), `${JSON.stringify(config, null, 2)}\n`);
};

describe("setting an application up asks no agent runtime (built Studio server, scripted Codex)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-setup-asks-none-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "asn-")));
  const fakeBin = path.join(folder, "bin");
  const fakeState = path.join(folder, "state");
  const packageRoots: string[] = [];
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;

  const log = (name: string): string[] => {
    const file = path.join(fakeState, name);
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean) : [];
  };
  /** Every program of the runtime that was started, without its time and process id. */
  const programs = (): string[] => log("cli-calls.log").map((line) => line.split(" ").slice(2).join(" "));
  const modelLists = (): number => log("app-server-requests.log").filter((method) => method === "model/list").length;
  const askedNothing = (step: string): void => {
    expect({ step, programs: programs(), modelLists: modelLists() }).toEqual({ step, programs: [], modelLists: 0 });
  };
  const rest = async (method: "GET" | "PUT" | "POST" | "DELETE", route: string, body?: unknown) => {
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
  const endpoints = async (): Promise<string[]> => {
    const listed = (await graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[];
    return APPLICATIONS.map((localId) => {
      const found = listed.find((entry) => entry.localApplicationId === localId);
      expect(found, `${localId} is listed`).toBeTruthy();
      return `/applications/${encodeURIComponent(found!.id as string)}`;
    });
  };
  const readSetup = async (endpoint: string): Promise<Json> => {
    const view = await rest("GET", `${endpoint}/execution-resource-configurations`);
    expect(view.status, JSON.stringify(view.body)).toBe(200);
    return view.body!;
  };

  beforeAll(async () => {
    fs.mkdirSync(fakeBin, { recursive: true });
    fs.mkdirSync(fakeState, { recursive: true });
    fs.mkdirSync(path.join(folder, "home"));
    fs.symlinkSync(FAKE_CLI, path.join(fakeBin, "codex"));
    fs.writeFileSync(path.join(fakeState, "codex-account"), "signedIn");
    fs.writeFileSync(path.join(fakeState, "codex-turn"), "complete");
    for (const applicationId of APPLICATIONS) {
      const built = buildConfigurationProbePackage({ destination: path.join(folder, applicationId), applicationId, runtimeKind: CODEX, model: MODEL });
      withThreeMembers(built.applicationRoot);
      packageRoots.push(built.packageRoot);
    }
    server = await startBuiltTestServer({
      runtimeRoot,
      port: await reserveLoopbackPort(),
      timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(folder, "home"),
        OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        CODEX_APP_SERVER_COMMAND: path.join(fakeBin, "codex"),
        FAKE_RUNTIME_STATE_DIR: fakeState,
        AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: packageRoots[0],
      }),
    });
  }, 300_000);

  afterAll(async () => {
    if (server?.child.exitCode === null) await server.stop().catch(() => server!.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(folder, { recursive: true, force: true });
  }, 60_000);

  it("a start, an import, a reload, two setup reads, Save and Reset start no program of the runtime and ask no model list (AC-005)", async () => {
    askedNothing("after the server start");

    const packages = (await graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId sourceSummary } }",
      { input: { sourceKind: "LOCAL_PATH", source: packageRoots[1] } })).importApplicationPackage as Json[];
    const imported = packages.find((entry) => String(entry.sourceSummary).includes(packageRoots[1]!));
    expect(imported, JSON.stringify(packages)).toBeTruthy();
    const applications = await endpoints();
    askedNothing("after the import");

    await graphql("mutation($packageId: String!) { reloadApplicationPackage(packageId: $packageId) { packageId } }",
      { packageId: imported!.packageId });
    askedNothing("after the reload");

    for (const read of ["first", "second"]) {
      for (const endpoint of applications) {
        const view = await readSetup(endpoint);
        expect(view.readiness).toEqual({ status: "RUNNABLE", issues: [] });
        expect(view.slots[0].effectiveConfiguration.leaves.map((leaf: Json) => leaf.runtimeKind), `${read} read`)
          .toEqual([CODEX, CODEX, CODEX]);
      }
    }
    askedNothing("after two reads of each setup");

    for (const endpoint of applications) {
      const saved = await rest("PUT", `${endpoint}/execution-resource-configurations/${CONFIGURATION_PROBE_TEAM_SLOT}`,
        { launchOverride: { kind: "AGENT_TEAM", defaults: { runtimeKind: CODEX, llmModelIdentifier: "gpt-68-picked" }, memberProfiles: [] } });
      expect(saved.status, JSON.stringify(saved.body)).toBe(200);
      expect(saved.body!.readiness).toEqual({ status: "RUNNABLE", issues: [] });
      const reset = await rest("DELETE", `${endpoint}/execution-resource-configurations/${CONFIGURATION_PROBE_TEAM_SLOT}`);
      expect(reset.status, JSON.stringify(reset.body)).toBe(200);
      expect((await readSetup(endpoint)).slots[0].effectiveConfiguration.leaves[0].llmModelIdentifier).toBe(MODEL);
    }
    askedNothing("after Save and Reset");

    // The counts are live: a start from the application's backend reaches the runtime.
    const ensured = await rest("POST", `${applications[0]}/backend/ensure-ready`);
    expect(ensured.status, JSON.stringify(ensured.body)).toBe(200);
    const page = (await rest("GET", `${applications[0]}/page`)).body!.pagePath as string;
    const started = await rest("POST", `${page}/backend/queries/launchProbeRun`,
      { input: { launchRequestId: `asn-${randomBytes(4).toString("hex")}`, text: "hello" } });
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    await expect.poll(() => programs().filter((call) => call.startsWith("codex app-server")).length, { timeout: 30_000 }).toBeGreaterThan(0);
  }, 300_000);
});
