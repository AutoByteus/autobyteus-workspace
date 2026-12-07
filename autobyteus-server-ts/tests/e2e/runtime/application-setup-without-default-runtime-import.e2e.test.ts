/**
 * An application imported or reloaded while the server runs and its bundled default runtime cannot run on this node stays
 * available, so its setup can be read and saved (autobyteus-55, AC-002, REQ-001 for a deleted saved team, AC-028; only definition errors quarantine).
 *
 * Real studio server over HTTP, started without the package, with Codex signed out before the import. The Brief Studio
 * sample application (its importable package, built by `pnpm -C autobyteus-server-ts test:integration:prepare`) is imported
 * and then reloaded through GraphQL. Before the fix both transitions quarantined it (503 `QUARANTINED`). The runtime CLIs are
 * the scripted `tests/fixtures/agent-runtimes-fake-cli.mjs`; no model, no account, no network.
 *
 * Command (resolved temp HOME, TESTING.md):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/application-setup-without-default-runtime-import.e2e.test.ts --no-watch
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
import { CLAUDE, CLAUDE_MODEL, createSetupChecks, type SetupRest } from "../helpers/application-setup-without-default-runtime-checks.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../helpers/agent-runtimes-e2e-harness.js");
  return prepareFakeRuntimes({ label: "application-setup-import-e2e", grokInstalled: true });
});

const MODEL = "gpt-5.6-luna";

describe("Application imported and reloaded with a signed-out Codex default (real studio server, Brief Studio, scripted CLIs)", () => {
  const states = fakeRuntimeState(fake.stateDir);
  let fastify: FastifyInstance;
  let url: URL;
  let sources: ReturnType<typeof installVendorSourceStub>;
  let client: ReturnType<typeof createGraphqlClient>;
  let packageId = "";
  let applicationId = "";

  const gql = async (query: string, variables?: Record<string, unknown>) => {
    const result = await client.post(query, variables);
    if (result.errors?.length) throw new Error(JSON.stringify(result.errors));
    return result.data;
  };
  const rest: SetupRest = async (method, route, body) => {
    const response = await sources.realFetch(new URL(`/rest${route}`, url), {
      method, headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const checks = () => createSetupChecks({
    rest,
    applicationId,
    setAccount: (runtime, state) => states.set(`${runtime}-account`, state),
  });

  beforeAll(async () => {
    assertBriefStudioPackageBuilt();
    states.set("codex-account", "signedOut");
    states.set("codex-models", MODEL);
    states.set("claude-account", "signedIn");
    // No AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: the application is imported while the server runs.
    fs.writeFileSync(path.join(fake.dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
    sources = installVendorSourceStub();
    const started = await startStudioE2eRuntimeServer();
    fastify = started.fastify;
    url = started.mainUrl;
    client = createGraphqlClient(url, sources.realFetch);
  }, 120_000);

  afterAll(async () => {
    await fastify?.close();
    sources?.restore();
    await fake.dispose();
  }, 120_000);

  it("SI-01 imported while Codex is signed out, Brief Studio is available: its setup reads with the sign-in cause (AC-002)", async () => {
    const imported = await gql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source: BRIEF_STUDIO_PACKAGE } });
    packageId = imported.importApplicationPackage.find((entry: any) => entry.applicationCount > 0).packageId as string;
    const apps = await gql(`{ listApplications { id localApplicationId } }`);
    applicationId = apps.listApplications.find((app: any) => app.localApplicationId === "brief-studio").id as string;
    await checks().expectSignedOutCodexView("after import");
  }, 120_000);

  it("SI-02 a package reload while Codex is still signed out keeps it available (AC-002)", async () => {
    await gql(`mutation($packageId: String!) { reloadApplicationPackage(packageId: $packageId) { packageId } }`, { packageId });
    await checks().expectSignedOutCodexView("after reload");
  }, 120_000);

  it("SI-03 another runtime saves and runs, a reset returns to the default, and signing in needs no restart (AC-003, AC-007)", async () => {
    await checks().expectSetupServedWithoutDefaultRuntime();
  }, 120_000);

  it("SI-04 a saved team of the user's own that is deleted later never quarantines: the setup is served, launches are refused, Reset works (REQ-001, AC-028)", async () => {
    states.set("claude-account", "signedIn");
    const lead = (await gql(`mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }`,
      { input: { name: "Own lead", description: "own", instructions: "own", category: "e2e", toolNames: [] } })).createAgentDefinition.id as string;
    const teamId = (await gql(`mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }`,
      { input: { name: "Own drafting team", description: "own", instructions: "own", coordinatorMemberName: "lead",
        nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }] } })).createAgentTeamDefinition.id as string;
    const route = `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations`;
    const saved = await rest("PUT", `${route}/draftingTeam`, {
      executionResourceRef: { source: "shared", kind: "AGENT_TEAM", definitionId: teamId },
      launchOverride: { kind: "AGENT_TEAM", defaults: { runtimeKind: CLAUDE, llmModelIdentifier: CLAUDE_MODEL },
        memberProfiles: [{ memberAddress: "/lead", displayName: "lead", agentDefinitionId: lead, runtimeKind: CLAUDE, llmModelIdentifier: CLAUDE_MODEL }] },
    });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    expect(saved.body.readiness, JSON.stringify(saved.body.readiness)).toEqual({ status: "RUNNABLE", issues: [] });

    expect((await gql(`mutation($id: String!) { deleteAgentTeamDefinition(id: $id) { success } }`, { id: teamId })).deleteAgentTeamDefinition.success).toBe(true);
    const expectGoneChoiceServed = async (label: string) => {
      const current = await rest("GET", route);
      expect(current.status, `${label}: ${JSON.stringify(current.body).slice(0, 600)}`).toBe(200);
      expect(current.body.readiness.status, label).toBe("HOST_REQUIREMENT_MISSING");
      expect(current.body.readiness.issues.map((entry: any) => [entry.scope, entry.code]), label)
        .toEqual([["HOST_OVERRIDE", "SAVED_RESOURCE_UNAVAILABLE"]]);
    };
    await expectGoneChoiceServed("after the deletion");
    await gql(`mutation($packageId: String!) { reloadApplicationPackage(packageId: $packageId) { packageId } }`, { packageId });
    await expectGoneChoiceServed("after a package reload");

    const refused = await checks().launchDraft("Refused brief");
    expect(refused?.result?.data?.launchDraftRun ?? null, JSON.stringify(refused)).toBeNull();

    const reset = await rest("DELETE", `${route}/draftingTeam`);
    expect(reset.status, JSON.stringify(reset.body)).toBe(200);
    await checks().expectSignedOutCodexView("after the reset: the application's own team again");
  }, 180_000);
});
