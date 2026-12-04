/**
 * An application whose bundled default runtime cannot run on this node stays available, so its setup can be read and saved
 * (autobyteus-55, AC-001, AC-003, AC-004, AC-007, AC-011-related rule: only definition errors quarantine).
 *
 * Real studio server over HTTP, started with Codex signed out and the Brief Studio sample application (its importable
 * package, built by `pnpm -C autobyteus-server-ts test:integration:prepare`) in the package roots, so the application is
 * present at startup. Before the fix: startup quarantined it (503 `QUARANTINED`) and its setup could not be read or saved.
 * The runtime CLIs are the scripted `tests/fixtures/agent-runtimes-fake-cli.mjs`; no model, no account, no network.
 *
 * Command (resolved temp HOME, TESTING.md):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/application-setup-without-default-runtime-startup.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../helpers/studio-runtime-test-server.js";
import { assertBriefStudioPackageBuilt, BRIEF_STUDIO_PACKAGE } from "../helpers/brief-studio-package.js";
import { createGraphqlClient, fakeRuntimeState, installVendorSourceStub } from "../helpers/agent-runtimes-e2e-harness.js";
import { createSetupChecks, type SetupRest } from "../helpers/application-setup-without-default-runtime-checks.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../helpers/agent-runtimes-e2e-harness.js");
  return prepareFakeRuntimes({ label: "application-setup-startup-e2e", grokInstalled: true });
});

const MODEL = "gpt-5.6-luna";

describe("Application with a signed-out Codex default at startup (real studio server, Brief Studio, scripted CLIs)", () => {
  const states = fakeRuntimeState(fake.stateDir);
  let fastify: FastifyInstance;
  let url: URL;
  let sources: ReturnType<typeof installVendorSourceStub>;
  let client: ReturnType<typeof createGraphqlClient>;
  let applicationId = "";

  const rest: SetupRest = async (method, route, body) => {
    const response = await sources.realFetch(new URL(`/rest${route}`, url), {
      method, headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const threadStarts = () => (states.read("app-server-requests.log") ?? "").split("\n").filter((method) => method === "thread/start").length;

  beforeAll(async () => {
    assertBriefStudioPackageBuilt();
    // Codex is signed out BEFORE the server starts: startup readiness reads it.
    states.set("codex-account", "signedOut");
    states.set("codex-models", MODEL);
    states.set("claude-account", "signedIn");
    fs.writeFileSync(path.join(fake.dataDir, ".env"),
      `AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\nAUTOBYTEUS_APPLICATION_PACKAGE_ROOTS=${BRIEF_STUDIO_PACKAGE}\n`);
    appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
    sources = installVendorSourceStub();
    const started = await startStudioE2eRuntimeServer();
    fastify = started.fastify;
    url = started.mainUrl;
    client = createGraphqlClient(url, sources.realFetch);
    const apps = await client.post(`{ listApplications { id localApplicationId } }`);
    applicationId = apps.data.listApplications.find((app: any) => app.localApplicationId === "brief-studio").id as string;
  }, 120_000);

  afterAll(async () => {
    await fastify?.close();
    sources?.restore();
    await fake.dispose();
  }, 120_000);

  const checks = () => createSetupChecks({
    rest,
    applicationId,
    setAccount: (runtime, state) => states.set(`${runtime}-account`, state),
  });

  it("SU-01 started with Codex signed out, Brief Studio is available: its setup reads with the sign-in cause on each member (AC-001)", async () => {
    await checks().expectSignedOutCodexView("at startup");
  }, 120_000);

  it("SU-02 its launches are refused while no slot can run, and no run is created (AC-004)", async () => {
    const encoded = encodeURIComponent(applicationId);
    expect((await rest("POST", `/applications/${encoded}/backend/ensure-ready`)).status).toBe(200);
    const { pagePath } = (await rest("GET", `/applications/${encoded}/page`)).body as { pagePath: string };
    const appGraphql = (query: string, variables: Record<string, unknown>) =>
      rest("POST", `${pagePath}/backend/graphql`, { requestContext: { applicationId }, request: { query, variables } });
    const brief = await appGraphql(`mutation($input: CreateBriefInput!) { createBrief(input: $input) { briefId } }`, { input: { title: "Refused brief" } });
    expect(brief.status, JSON.stringify(brief.body)).toBe(200);
    const before = threadStarts();
    const launched = await appGraphql(`mutation($input: LaunchDraftRunInput!) { launchDraftRun(input: $input) { runId status } }`,
      { input: { briefId: brief.body.result.data.createBrief.briefId } });
    expect(JSON.stringify(launched.body), "the launch is refused with the sign-in reason").toContain("Codex App Server authentication is unavailable");
    expect(launched.body?.result?.data?.launchDraftRun ?? null).toBeNull();
    expect(threadStarts(), "no Codex thread started").toBe(before);
  }, 120_000);

  it("SU-03 another runtime saves and runs, a reset returns to the default, and signing in needs no restart (AC-003, AC-007)", async () => {
    await checks().expectSetupServedWithoutDefaultRuntime();
  }, 120_000);
});
