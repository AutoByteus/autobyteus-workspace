import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TeamRunService } from "../../../src/agent-team-execution/services/team-run-service.js";
import type { ApplicationBundleService } from "../../../src/application-bundles/services/application-bundle-service.js";
import {
  BUILT_IN_APPLICATION_PACKAGE_ID,
  FileApplicationBundleProvider,
} from "../../../src/application-bundles/providers/file-application-bundle-provider.js";
import type { ApplicationOwnedDefinitionSource } from "../../../src/application-bundles/domain/models.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { createDiskDefinitionServices } from "../../helpers/agent-package-definitions-test-support.js";
import { NO_ROUTED_RUNS, NO_TURN_FAILURE_STOPS } from "../../helpers/run-routing-fakes.js";

/** The real Brief Studio package in this repository: its manifest and its application-owned team. */
const BRIEF_STUDIO_SOURCE = path.resolve(process.cwd(), "..", "applications", "brief-studio");

const write = async (filePath: string, content: string): Promise<void> => {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, "utf-8");
};

/**
 * Installs Brief Studio into the managed built-in root: its real `application.json` and
 * `agent-teams/`, with the built UI and backend bundle (not in the source tree) as minimal stand-ins.
 */
const installBriefStudio = async (builtInRoot: string): Promise<string> => {
  const appRoot = path.join(builtInRoot, "applications", "brief-studio");
  await fs.mkdir(appRoot, { recursive: true });
  await fs.copyFile(path.join(BRIEF_STUDIO_SOURCE, "application.json"), path.join(appRoot, "application.json"));
  await fs.cp(path.join(BRIEF_STUDIO_SOURCE, "agent-teams"), path.join(appRoot, "agent-teams"), { recursive: true });
  await write(path.join(appRoot, "ui", "index.html"), "<!doctype html><html><body>ok</body></html>\n");
  await write(path.join(appRoot, "ui", "icon.svg"), "<svg xmlns=\"http://www.w3.org/2000/svg\"/>\n");
  await write(path.join(appRoot, "backend", "bundle.json"), JSON.stringify({
    contractVersion: "1", entryModule: "backend/dist/entry.mjs", moduleFormat: "esm", distribution: "self-contained",
    targetRuntime: { engine: "node", semver: ">=22 <23" },
    sdkCompatibility: { backendDefinitionContractVersion: "7", frontendSdkContractVersion: "7" },
    supportedExposures: { queries: true, commands: true, routes: true, graphql: true, notifications: true, eventHandlers: true, webSockets: false },
    migrationsDir: "backend/migrations", assetsDir: "backend/assets",
  }));
  await write(path.join(appRoot, "backend", "dist", "entry.mjs"), "export default { definitionContractVersion: '7' }\n");
  await fs.mkdir(path.join(appRoot, "backend", "migrations"), { recursive: true });
  await fs.mkdir(path.join(appRoot, "backend", "assets"), { recursive: true });
  return appRoot;
};

const discoverTeamSources = async (builtInRoot: string): Promise<ApplicationOwnedDefinitionSource[]> => {
  const provider = new FileApplicationBundleProvider();
  const { applications: [bundle] } = await provider.getCatalogSnapshot({
    packages: [{
      packageId: BUILT_IN_APPLICATION_PACKAGE_ID, displayName: "Platform Applications", packageRootPath: builtInRoot,
      sourceKind: "BUILT_IN", source: builtInRoot, applicationCount: 0, isPlatformOwned: true, isRemovable: false,
      managedInstallPath: builtInRoot, bundledSourceRootPath: builtInRoot,
    }],
    diagnostics: [], refreshedAt: new Date().toISOString(),
  });
  expect(bundle).toBeDefined();
  return provider.buildApplicationOwnedTeamSources(bundle!);
};

describe("app team start through definition admission (autobyteus-80 UC-001, UC-002; ARCH-REV-003 residual)", () => {
  let tempRoot: string;
  let builtInRoot: string;
  let dataRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "app-team-admission-"));
    builtInRoot = path.join(tempRoot, "application-packages", "platform");
    dataRoot = path.join(tempRoot, "data");
  });
  afterEach(async () => { await fs.rm(tempRoot, { recursive: true, force: true }); });

  const startTeam = async (teamSources: ApplicationOwnedDefinitionSource[]) => {
    const bundleSources: Partial<ApplicationBundleService> = {
      listApplicationOwnedTeamSources: async () => teamSources,
      getApplicationOwnedTeamSourceById: async (id: string) => teamSources.find((s) => s.definitionId === id) ?? null,
    };
    const services = createDiskDefinitionServices({
      getAgentsDir: () => path.join(dataRoot, "agents"),
      getAgentTeamsDir: () => path.join(dataRoot, "agent-teams"),
      getAgentOrgsDir: () => path.join(dataRoot, "agent-orgs"),
    }, bundleSources);
    const createTeamRun = vi.fn(async () => ({ teamRunId: "team-run-1", getExecutionTreeSnapshot: () => ({}) }));
    const recordTeamRunCreated = vi.fn(async () => undefined);
    let next = 0;
    const runs = new TeamRunService({
      ...NO_ROUTED_RUNS, turnFailureStops: NO_TURN_FAILURE_STOPS,
      definitionAdmissionService: services.admission,
      teamDefinitionService: services.teams,
      agentTeamRunManager: { createTeamRun, terminateTeamRun: vi.fn() } as never,
      teamRunHistoryCatalogService: { recordTeamRunCreated } as never,
      workspaceManager: { ensureWorkspaceByRootPath: async (p: string) => ({ getBasePath: () => p }) } as never,
      tokenUsageReadiness: { assertCurrentSchemaReady() {}, assertExistingRunRestoreReady() {} },
      agentRunIdentityAllocator: { allocateForAgentDefinition: async () => `agent-run-${++next}` },
      teamRunIdentityAllocator: { allocateForTeamDefinitionName: () => `team-run-${++next}` },
    });
    const start = () => runs.createTeamRunFromRootConfig({
      teamDefinitionId: teamSources[0]!.definitionId,
      applicationBinding: { applicationId: teamSources[0]!.applicationId, bindingId: "binding-1" },
      rootConfig: {
        workspaceRootPath: path.join(tempRoot, "workspace"), llmModelIdentifier: "gpt-5.6-luna",
        autoExecuteTools: false, runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmConfig: null,
      },
    });
    return { start, createTeamRun, close: () => services.close() };
  };

  it("admits the installed app's valid team and starts it bound to the application", async () => {
    await installBriefStudio(builtInRoot);
    const teamSources = await discoverTeamSources(builtInRoot);
    expect(teamSources.map((s) => s.definitionId)).toHaveLength(1);
    const { start, createTeamRun, close } = await startTeam(teamSources);
    try {
      await expect(start()).resolves.toMatchObject({ teamRunId: "team-run-1" });
      expect(createTeamRun).toHaveBeenCalledTimes(1);
      const [launch] = createTeamRun.mock.calls[0] as unknown as [{ config: { applicationBinding?: unknown } }];
      expect(JSON.stringify(launch)).toContain("binding-1");
    } finally { close(); }
  });

  it("refuses an installed app team whose definition is invalid with the coded admission error, before any run is made", async () => {
    const appRoot = await installBriefStudio(builtInRoot);
    const teamSources = await discoverTeamSources(builtInRoot);
    // The team folder still exists (the old exists-only check would pass), but its member points at no agent.
    const teamFile = path.join(appRoot, "agent-teams", "brief-studio-team", "team-config.json");
    const config = JSON.parse(await fs.readFile(teamFile, "utf-8"));
    config.members[1].ref = "no-such-agent";
    await fs.writeFile(teamFile, JSON.stringify(config));
    const { start, createTeamRun, close } = await startTeam(teamSources);
    try {
      const refusal = await start().then(() => null, (error: unknown) => error as Error & { code?: string });
      expect(refusal).not.toBeNull();
      expect(refusal).toMatchObject({
        code: "DEFINITION_REFERENCE_UNRESOLVED",
        message: expect.stringContaining("references missing agent 'no-such-agent'"),
      });
      expect(createTeamRun).not.toHaveBeenCalled();
    } finally { close(); }
  });
});
