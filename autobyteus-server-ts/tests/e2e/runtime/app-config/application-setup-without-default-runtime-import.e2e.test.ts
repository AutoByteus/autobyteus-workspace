/**
 * An application imported or reloaded while the server runs and its bundled default runtime cannot run on this node stays
 * available, so its setup can be read and saved (autobyteus-55, AC-002; only definition errors quarantine). Importing,
 * reloading, reading, saving and resetting ask no runtime (autobyteus-68). A save that still names another team keeps the
 * application's own team (autobyteus-774, REQ-014).
 *
 * Real studio server over HTTP, started without the package, with Codex signed out before the import. The Brief Studio
 * sample application (its importable package, built by `pnpm -C autobyteus-server-ts test:integration:prepare`) is imported
 * and then reloaded through GraphQL. Before the fix both transitions quarantined it (503 `QUARANTINED`). The runtime CLIs are
 * the scripted `tests/fixtures/agent-runtimes-fake-cli.mjs`; no model, no account, no network.
 *
 * Command (resolved temp HOME, TESTING.md):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/app-config/application-setup-without-default-runtime-import.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { assertBriefStudioPackageBuilt, BRIEF_STUDIO_PACKAGE } from "../../helpers/brief-studio-package.js";
import { createGraphqlClient, fakeRuntimeState, installVendorSourceStub } from "../../helpers/agent-runtimes-e2e-harness.js";
import { CLAUDE, CLAUDE_MODEL, createSetupChecks, runtimeAsks, type SetupRest } from "../../helpers/application-setup-without-default-runtime-checks.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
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
  const asked = () => runtimeAsks(states.read("cli-calls.log"));
  const checks = () => createSetupChecks({
    rest,
    applicationId,
    setAccount: (runtime, state) => states.set(`${runtime}-account`, state),
    asked,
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

  it("SI-01 imported while Codex is signed out, Brief Studio is available: its setup reads runnable and no runtime is asked (AC-002)", async () => {
    const before = asked();
    const imported = await gql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source: BRIEF_STUDIO_PACKAGE } });
    packageId = imported.importApplicationPackage.find((entry: any) => entry.applicationCount > 0).packageId as string;
    const apps = await gql(`{ listApplications { id localApplicationId } }`);
    applicationId = apps.listApplications.find((app: any) => app.localApplicationId === "brief-studio").id as string;
    await checks().expectRunnableDefaultView("after import");
    await checks().expectRunnableDefaultView("read again");
    expect(asked(), "no runtime is asked").toEqual(before);
  }, 120_000);

  it("SI-02 a package reload while Codex is still signed out keeps it available and asks no runtime (AC-002)", async () => {
    const before = asked();
    await gql(`mutation($packageId: String!) { reloadApplicationPackage(packageId: $packageId) { packageId } }`, { packageId });
    await checks().expectRunnableDefaultView("after reload");
    expect(asked(), "no runtime is asked").toEqual(before);
  }, 120_000);

  it("SI-03 another runtime saves and a reset returns to the default, with no restart and no runtime asked (AC-003, AC-007)", async () => {
    await checks().expectSetupServedWithoutDefaultRuntime();
  }, 120_000);

  it("SI-04 a save that still names another team keeps the application's own team: the settings save, Reset works (REQ-014, AC-016)", async () => {
    states.set("claude-account", "signedIn");
    const lead = (await gql(`mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }`,
      { input: { name: "Own lead", description: "own", instructions: "own", category: "e2e", toolNames: [] } })).createAgentDefinition.id as string;
    const teamId = (await gql(`mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }`,
      { input: { name: "Own drafting team", description: "own", instructions: "own", coordinatorMemberName: "lead",
        nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }] } })).createAgentTeamDefinition.id as string;
    const route = `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations`;
    const before = await checks().view();
    const ownTeam = before.slots[0]!;
    // An older client may still send a team of the user's own: only the run settings are read from the body.
    const saved = await rest("PUT", `${route}/draftingTeam`, {
      executionResourceRef: { source: "shared", kind: "AGENT_TEAM", definitionId: teamId },
      launchOverride: { kind: "AGENT_TEAM", defaults: { runtimeKind: CLAUDE, llmModelIdentifier: CLAUDE_MODEL },
        memberProfiles: ownTeam.effectiveConfiguration.leaves.map((leaf) => ({ memberAddress: leaf.memberAddress,
          displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId, runtimeKind: CLAUDE, llmModelIdentifier: CLAUDE_MODEL })) },
    });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    expect(saved.body.readiness, JSON.stringify(saved.body.readiness)).toEqual({ status: "RUNNABLE", issues: [] });
    const after = (await rest("GET", route)).body;
    expect(after.slots[0].slot.defaultExecutionResourceRef).toEqual(ownTeam.slot.defaultExecutionResourceRef);
    expect(after.slots[0].resourceName).toBe(ownTeam.resourceName);
    expect(after.slots[0].effectiveConfiguration.leaves.map((leaf: any) => leaf.memberAddress))
      .toEqual(ownTeam.effectiveConfiguration.leaves.map((leaf) => leaf.memberAddress));
    expect(after.slots[0].savedOverride).not.toHaveProperty("executionResourceRef");

    const reset = await rest("DELETE", `${route}/draftingTeam`);
    expect(reset.status, JSON.stringify(reset.body)).toBe(200);
    await checks().expectRunnableDefaultView("after the reset: the application's own team's defaults again");
  }, 180_000);
});
