/** autobyteus-87 AC-006 (REQ-002, REQ-006, UC-011): a running application is stopped before it is replaced. A package
 * that is refused stops nothing; a run that cannot be stopped refuses the change with nothing replaced; an install that
 * fails after the stop puts the old version back and leaves the application stopped. Real package commands, catalog
 * transition, run control, worker and storage on an isolated in-process node; the two failures are injected. The open
 * conversation is a stored binding whose run is not loaded. */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { initializePrisma, shutdownPrisma } from "repository_prisma";
import { create } from "tar";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import {
  getStudioApplicationBundleService, getStudioApplicationPackageCommands, getStudioApplicationPackageQueries,
} from "../../../src/api/graphql/studio-application-api-services.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { ApplicationPackageRegistryService } from "../../../src/application-packages/services/application-package-registry-service.js";
import { getSecretVaultRuntime } from "../../../src/secret-management/secret-vault-runtime.js";
import { startStudioE2eRuntimeServer, type StartedStudioE2eRuntimeServer } from "../../e2e/helpers/studio-runtime-test-server.js";
import { buildConfigurationProbePackage } from "../../fixtures/application-configuration/build-package.mjs";
import { TestListingWeb } from "../../helpers/application-listing-publisher.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const web = new TestListingWeb();
const config = appConfigProvider.config;
let root: string;
let node: StartedStudioE2eRuntimeServer;

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "replacement-stop-"));
  await fs.writeFile(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
  config.setCustomAppDataDir(root);
  config.initialize();
  const location = config.getOperationalDatabaseLocation();
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: location.databaseUrl }, stdio: "pipe",
  });
  await initializePrisma({ datasourceUrl: location.databaseUrl });
  await getSecretVaultRuntime().initialize({ kind: "application", location });
  vi.stubEnv("AUTOBYTEUS_APPLICATIONS_LISTING_URL", web.source.url);
  vi.stubEnv("AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY", web.source.publicKeyPem);
  vi.stubGlobal("fetch", web.fetch);
  node = await startStudioE2eRuntimeServer();
});

afterAll(async () => {
  await node?.fastify.close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await getSecretVaultRuntime().close();
  await shutdownPrisma();
  if (root) await fs.rm(root, { recursive: true, force: true });
});

/** A package file of the probe application whose `ui/version.txt` names it. */
const packageFile = async (version: string, damage?: (applicationRoot: string) => Promise<void>): Promise<string> => {
  const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, `fixture-${version}`), applicationId: "probe" });
  const applicationRoot = path.join(packageRoot, "applications", "probe");
  await fs.writeFile(path.join(applicationRoot, "ui", "version.txt"), version);
  await damage?.(applicationRoot);
  const file = path.join(root, `probe-${version}.tar.gz`);
  await create({ file, gzip: true, cwd: packageRoot, portable: true }, ["applications"]);
  return file;
};
const install = (file: string, replace: boolean) => getStudioApplicationPackageCommands()
  .importApplicationPackage({ sourceKind: "LOCAL_PATH", source: file, acceptUncheckedFile: true, replace });
/** The applications the node says the user stopped (what the windows close their pages by). */
const stoppedApplicationIds = (): readonly string[] => {
  let ids: readonly string[] = [];
  node.applicationRuntime.realtime.runningApplications.subscribe((message) => { ids = message.payload.stoppedApplicationIds; })();
  return ids;
};

it("stops a running application before replacing it, and replaces nothing when the stop or the install fails", async () => {
  const first = await packageFile("1");
  const second = await packageFile("2");
  const broken = await packageFile("3", (applicationRoot) => fs.rm(path.join(applicationRoot, "backend"), { recursive: true }));
  const catalog = getStudioApplicationBundleService();
  await install(first, false);
  const packageId = "application-file:probe";
  const record = (await getStudioApplicationPackageQueries().findPackageRecord(packageId))!;
  const app = (await catalog.listApplications()).find((candidate) => candidate.packageId === packageId)!;
  const installedVersion = () => fs.readFile(path.join(record.rootPath, "applications", "probe", "ui", "version.txt"), "utf8");
  const backend = node.applicationRuntime.rest.backend;
  const stateOfApp = async () => (await backend.getApplicationEngineStatus(app.id)).state;

  await backend.enterApplication(app.id);
  expect(await stateOfApp()).toBe("ready");
  const storage = createTestApplicationStorage({ appConfig: config, applicationBundleService: catalog });
  const bindings = new ApplicationRunBindingStore({ platformStateStore: storage.platformStateStore });
  const at = new Date().toISOString();
  await bindings.persistBinding({
    bindingId: "binding-open", applicationId: app.id, launchRequestId: "open-conversation", status: "ATTACHED",
    executionResourceRef: { source: "bundle", kind: "AGENT", localId: "probe-agent" },
    runtime: { subject: "AGENT_RUN", agentRunId: "probe-run-1", definitionId: "probe-agent", members: [] },
    createdAt: at, updatedAt: at, terminatedAt: null, lastErrorMessage: null,
  });
  const openStatus = async () => (await bindings.getBinding(app.id, "binding-open"))?.status;

  // A package that is refused stops nothing.
  await expect(install(broken, true)).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED" });
  expect(await stateOfApp()).toBe("ready");
  expect(await openStatus()).toBe("ATTACHED");
  expect(stoppedApplicationIds()).not.toContain(app.id);

  // A run that cannot be stopped: the change is refused with the reason and nothing is replaced.
  vi.spyOn(ApplicationOrchestrationHostService.prototype, "endRunBinding").mockRejectedValueOnce(new Error("The agent did not stop."));
  await expect(install(second, true)).rejects.toThrow(`${app.name} could not be stopped, so it was not replaced: The agent did not stop.`);
  expect(await installedVersion()).toBe("1");
  expect(existsSync(`${record.rootPath}.new`)).toBe(false);
  expect(await openStatus()).toBe("ATTACHED");
  expect(stoppedApplicationIds()).toContain(app.id);
  expect(await stateOfApp()).not.toBe("ready");

  // The next attempt first finishes that Stop. Its install then fails: the old version is back, still stopped.
  vi.spyOn(ApplicationPackageRegistryService.prototype, "upsertFilePackage").mockRejectedValueOnce(new Error("The record could not be written."));
  await expect(install(second, true)).rejects.toThrow("The record could not be written.");
  expect(await openStatus()).toBe("TERMINATED");
  expect(await installedVersion()).toBe("1");
  expect(existsSync(`${record.rootPath}.new`)).toBe(false);
  expect(await getStudioApplicationPackageQueries().findPackageRecord(packageId)).toMatchObject({ rootPath: record.rootPath });
  expect(stoppedApplicationIds()).toContain(app.id);
  expect(await stateOfApp()).toBe("stopped");

  // Entered, it runs on the old version; replaced while it runs, it is stopped and stays stopped until entered.
  await backend.enterApplication(app.id);
  expect(await stateOfApp()).toBe("ready");
  await install(second, true);
  expect(await installedVersion()).toBe("2");
  expect(stoppedApplicationIds()).toContain(app.id);
  expect(await stateOfApp()).toBe("stopped");
  await backend.enterApplication(app.id);
  expect(await stateOfApp()).toBe("ready");
}, 120_000);
