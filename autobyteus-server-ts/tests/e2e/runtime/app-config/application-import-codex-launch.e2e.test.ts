/**
 * An application imported while the server runs, with Codex as its launch runtime, is launchable without a restart
 * (autobyteus-238): the catalog transition prepares the application's runtime folder before launch readiness, as
 * startup does, so readiness reads Codex's real sign-in there instead of failing to spawn Codex (ENOENT).
 *
 * Real studio server over HTTP, started without the package (no AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS). The Brief Studio
 * sample application (its importable package, built by `pnpm -C autobyteus-server-ts test:integration:prepare`) is
 * imported through GraphQL, its launch settings are read through REST, and its Codex drafting team is launched through
 * its own backend GraphQL, as its UI does. The runtime CLIs are the scripted `tests/fixtures/agent-runtimes-fake-cli.mjs`;
 * no model, no account, no network.
 *
 * Command (resolved temp HOME, TESTING.md):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/app-config/application-import-codex-launch.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { configureApplicationMemoryCapability } from "../../../../src/agent-memory/application-memory-capability.js";
import { bindMemoryHomeRule } from "../../../../src/agent-memory/services/memory-home-rule.js";
import { bindApplicationMemory } from "../../../../src/compositions/application-memory-composition.js";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { assertBriefStudioPackageBuilt, BRIEF_STUDIO_PACKAGE } from "../../helpers/brief-studio-package.js";
import { createGraphqlClient, fakeRuntimeState, installVendorSourceStub } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  return prepareFakeRuntimes({ label: "imported-app-codex-e2e", grokInstalled: true });
});

const MODEL = "gpt-5.6-luna";

/**
 * An agent definition's folder name under `semantic/` and `episodic/`, written here from DEC-016 (autobyteus-554), not
 * from the layout's code: `encodeURIComponent(id)` when it is at most 255 bytes (autobyteus-576 DEC-001); otherwise its first 120 bytes cut
 * between characters, then `#`, then the first 16 hex characters of the id's SHA-256.
 */
const definitionFolderNameByDecision = (id: string): string => {
  const encoded = encodeURIComponent(id);
  if (Buffer.byteLength(encoded) <= 255) return encoded;
  let prefix = "";
  for (const character of id) {
    const piece = encodeURIComponent(character);
    if (Buffer.byteLength(prefix + piece) > 120) break;
    prefix += piece;
  }
  return `${prefix}#${createHash("sha256").update(id).digest("hex").slice(0, 16)}`;
};

describe("Codex-default application imported while the server runs (real studio server, Brief Studio, scripted CLIs)", () => {
  const states = fakeRuntimeState(fake.stateDir);
  let fastify: FastifyInstance;
  let url: URL;
  let sources: ReturnType<typeof installVendorSourceStub>;
  let client: ReturnType<typeof createGraphqlClient>;
  let applicationId = "";

  const gql = async (query: string, variables?: Record<string, unknown>) => {
    const result = await client.post(query, variables);
    if (result.errors?.length) throw new Error(JSON.stringify(result.errors));
    return result.data;
  };
  const rest = async (method: "GET" | "POST", route: string, body?: unknown) => {
    const response = await sources.realFetch(new URL(`/rest${route}`, url), {
      method, headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const encodedId = () => encodeURIComponent(applicationId);
  /** Brief Studio's own GraphQL, through the host's application backend route (as its UI calls it). */
  const appGraphql = async (query: string, variables: Record<string, unknown>) => {
    const { pagePath } = (await rest("GET", `/applications/${encodedId()}/page`)).body as { pagePath: string };
    return rest("POST", `${pagePath}/backend/graphql`, { requestContext: { applicationId }, request: { query, variables } });
  };
  const view = async () => {
    const response = await rest("GET", `/applications/${encodedId()}/execution-resource-configurations`);
    expect(response.status, JSON.stringify(response.body).slice(0, 2000)).toBe(200);
    return response.body as { readiness: { status: string; issues: Array<{ code: string; memberAddress?: string; message: string }> } };
  };
  const threadStarts = () => (states.read("app-server-requests.log") ?? "").split("\n").filter((method) => method === "thread/start").length;

  beforeAll(async () => {
    assertBriefStudioPackageBuilt();
    states.set("codex-account", "signedIn");
    states.set("codex-models", MODEL);
    // Each Codex turn ends, as a real one does, so the drafting run's journal is written and the episodic catalog
    // follows it (IC-03); the studio cannot end an application's run (RA-04).
    states.set("codex-turn", "complete");
    // No AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: the application is not present at startup.
    fs.writeFileSync(path.join(fake.dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
    sources = installVendorSourceStub();
    // A started node with no application memory left to move has the capability ready and places runs (autobyteus-978);
    // this in-process server runs no startup steps, so the test does both.
    configureApplicationMemoryCapability(true);
    bindApplicationMemory(appConfigProvider.config);
    const started = await startStudioE2eRuntimeServer();
    fastify = started.fastify;
    url = started.mainUrl;
    client = createGraphqlClient(url, sources.realFetch);
  }, 120_000);

  afterAll(async () => {
    // The Application's drafting run is still live: closing the server stops it.
    await fastify?.close();
    sources?.restore();
    // Clients that were still starting are stopped and awaited before their commands are removed (autobyteus-579 I-5).
    await fake.dispose();
    configureApplicationMemoryCapability(false);
    bindMemoryHomeRule(null);
  }, 120_000);

  it("IC-01 imports Brief Studio, reads it as runnable and launches its Codex drafting team without a restart (AC-001)", async () => {
    const imported = await gql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source: BRIEF_STUDIO_PACKAGE } });
    expect(imported.importApplicationPackage.some((pkg: any) => pkg.applicationCount > 0)).toBe(true);
    const apps = await gql(`{ listApplications { id localApplicationId } }`);
    applicationId = apps.listApplications.find((app: any) => app.localApplicationId === "brief-studio").id as string;

    expect((await view()).readiness).toEqual({ status: "RUNNABLE", issues: [] });

    const ensured = await rest("POST", `/applications/${encodedId()}/backend/ensure-ready`);
    expect(ensured.status, JSON.stringify(ensured.body)).toBe(200);
    const brief = await appGraphql(`mutation($input: CreateBriefInput!) { createBrief(input: $input) { briefId } }`, { input: { title: "Imported app brief" } });
    expect(brief.status, JSON.stringify(brief.body)).toBe(200);
    const before = threadStarts();
    const launched = await appGraphql(`mutation($input: LaunchDraftRunInput!) { launchDraftRun(input: $input) { runId status } }`,
      { input: { briefId: brief.body.result.data.createBrief.briefId } });
    expect(launched.status, JSON.stringify(launched.body)).toBe(200);
    expect(launched.body.result.errors).toBeUndefined();
    expect(launched.body.result.data.launchDraftRun.status).toBe("ATTACHED");
    await until(() => threadStarts() === before + 1, "the coordinator's Codex thread started");
  }, 180_000);

  it("IC-02 a signed-out Codex blocks the imported application with today's reason, not a spawn failure (AC-002)", async () => {
    states.set("codex-account", "signedOut");
    const signedOut = await view();
    expect(signedOut.readiness.status).toBe("HOST_REQUIREMENT_MISSING");
    expect(signedOut.readiness.issues.map((entry) => [entry.code, entry.memberAddress, entry.message])).toEqual(["/", "/researcher", "/writer"].map((address) =>
      ["RUNTIME_AUTHENTICATION_UNAVAILABLE", address, "Codex App Server authentication is unavailable: no logged-in account."]));

    states.set("codex-account", "signedIn");
    expect((await view()).readiness).toEqual({ status: "RUNNABLE", issues: [] });
  }, 120_000);

  it("IC-03 the launched bundled agent has its semantic memory, its episodic catalog and its Memory page folder under one shortened name, and its run is told both folders (autobyteus-554 AC-013)", async () => {
    // A bundled agent is the application's, so its memory and what its runs share are in the application's memory
    // (autobyteus-978), and the node's own memory gets no folder of it.
    const nodeMemoryDir = appConfigProvider.config.getMemoryDir();
    const memoryDir = path.join(appConfigProvider.config.getAppDataDir(), "applications", "brief-studio", "memory");
    const globalFolder = path.join(memoryDir, "semantic-global");
    // The Memory page's way to a team member's Semantic tab: the team card, its members, the member's folder state.
    const teams = (await gql(`{ listAgentTeamsWithMemory(page: 1, pageSize: 100) { entries { teamDefinitionId teamDefinitionName } } }`))
      .listAgentTeamsWithMemory.entries as Array<{ teamDefinitionId: string; teamDefinitionName: string }>;
    const members: Array<{ kind: string; id: string; name: string }> = [];
    for (const team of teams) {
      const listed = (await gql(`query($id: String!) { listMemoryGroupMembers(kind: TEAM, definitionId: $id) { kind id name } }`, { id: team.teamDefinitionId }))
        .listMemoryGroupMembers as Array<{ kind: string; id: string; name: string }>;
      members.push(...listed.filter((member) => member.kind === "AGENT" && member.id.includes("bundle-team__")));
    }
    expect(members.length, JSON.stringify(teams)).toBeGreaterThan(0);

    const startPrompts = (states.read("codex-thread-start-instructions.jsonl") ?? "").split("\n").filter(Boolean).map((line) => JSON.parse(line) as string | null);
    const started: string[] = [];
    for (const member of members) {
      // A bundled member's id holds the package path in hex: over the 200 bytes a full name may have (439 in API-10).
      expect(Buffer.byteLength(encodeURIComponent(member.id)), member.id).toBeGreaterThan(200);
      const name = definitionFolderNameByDecision(member.id);
      expect(Buffer.byteLength(name)).toBeLessThanOrEqual(255);
      const folder = path.join(memoryDir, "semantic", name);
      expect(fs.existsSync(path.join(nodeMemoryDir, "semantic", name)), member.name).toBe(false);
      const state = (await gql(`query($id: String!) { agentSemanticMemoryFolder(agentDefinitionId: $id) { folderPath exists } }`, { id: member.id }))
        .agentSemanticMemoryFolder as { folderPath: string; exists: boolean };
      expect(state.folderPath, member.name).toBe(folder);
      const prompt = startPrompts.find((entry) => entry?.includes(folder));
      if (!prompt) continue;
      // This member's Codex thread started: its folder was made and its prompt holds both sections, each naming its
      // folder once. (This run is not `workspace-write`, so Codex gets no writable roots; the live suite proves them.)
      started.push(member.name);
      expect(state.exists).toBe(true);
      expect(prompt!.split("\n## Semantic Memory\n").length).toBe(2);
      expect(prompt!.split("\n## Global Semantic Memory\n").length).toBe(2);
      expect(prompt!.split(folder).length).toBe(2);
      expect(prompt!).toContain(globalFolder);
    }
    expect(started.length, `members ${members.map((member) => member.name).join(", ")}`).toBeGreaterThan(0);

    // The started member's turn ended (`codex-turn`), its journal was written and the catalog followed it: its episodic
    // catalog folder has the same shortened name as its semantic folder.
    for (const member of members.filter((entry) => started.includes(entry.name))) {
      const name = definitionFolderNameByDecision(member.id);
      await until(() => fs.existsSync(path.join(memoryDir, "episodic", name, "catalog.md")), `episodic catalog of ${member.name}`, 30_000);
    }
    const episodicNames = fs.readdirSync(path.join(memoryDir, "episodic"));
    for (const entry of [...fs.readdirSync(path.join(memoryDir, "semantic")), ...episodicNames]) expect(Buffer.byteLength(entry)).toBeLessThanOrEqual(255);
  }, 120_000);
});
