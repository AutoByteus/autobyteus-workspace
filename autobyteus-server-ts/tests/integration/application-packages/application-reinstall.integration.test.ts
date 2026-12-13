/** AC-016: actual package transitions, storage and vault on an isolated in-process node.
 * Only the signed listing's web is in memory. No real credentials or provider requests. */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initializePrisma, shutdownPrisma } from "repository_prisma";
import { create } from "tar";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import {
  getStudioApplicationBundleService, getStudioApplicationListing,
  getStudioApplicationPackageCommands, getStudioApplicationPackageQueries,
} from "../../../src/api/graphql/studio-application-api-services.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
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
  root = await fs.mkdtemp(path.join(os.tmpdir(), "reinstall-"));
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
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await getSecretVaultRuntime().close();
  await shutdownPrisma();
  if (root) await fs.rm(root, { recursive: true, force: true });
});

const entryIds = () => {
  const db = new DatabaseSync(config.getOperationalDatabaseLocation().databasePath, { readOnly: true });
  try {
    return db.prepare("SELECT secret_id FROM secret_entries WHERE secret_id LIKE 'app-config.%'").all();
  } finally { db.close(); }
};

it("repairs a damaged listing in place with the original identity, data, setting and vault entry", async () => {
  const listingId = "acme/probe";
  const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, "fixture"), applicationId: "probe" });
  const file = path.join(root, "probe.tar.gz");
  await create({ file, gzip: true, cwd: packageRoot, portable: true }, ["applications"]);
  web.publishListing([web.publishPackage(await fs.readFile(file), { id: listingId, version: "1.0.0" })]);

  const listing = getStudioApplicationListing();
  const catalog = getStudioApplicationBundleService();
  const configuration = node.applicationRuntime.rest.configuration;
  const [item] = (await listing.install(listingId)).items;
  const packageId = item.installedPackageId!;
  const record = await getStudioApplicationPackageQueries().findPackageRecord(packageId);
  const app = (await catalog.listApplications()).find((candidate) => candidate.packageId === packageId)!;
  await configuration.saveChanges(app.id, [
    { key: "greeting", action: "SET_VALUE", value: "hi" },
    { key: "apiKey", action: "SET_SECRET", secret: randomUUID() },
  ]);
  const entries = entryIds();
  expect(entries).toHaveLength(1);
  const storage = createTestApplicationStorage({ appConfig: config, applicationBundleService: catalog });
  const data = path.join(storage.layoutOf(app.id).workspaceDir, "note.txt");
  await fs.writeFile(data, "before");

  await fs.writeFile(path.join(record!.rootPath, "applications/probe/application.json"), "{ damaged");
  await getStudioApplicationPackageCommands().reloadApplicationPackage(packageId);
  expect(await catalog.listUnavailableApplications()).toContainEqual(expect.objectContaining({
    applicationId: app.id, packageId, refusal: "INVALID",
  }));
  expect(await catalog.getApplicationById(app.id)).toBeNull();

  const [repaired] = (await listing.reinstall(listingId)).items;
  expect(repaired.installedPackageId).toBe(packageId);
  expect(await catalog.getApplicationById(app.id)).toMatchObject({ id: app.id });
  expect(await catalog.listUnavailableApplications()).not.toContainEqual(expect.objectContaining({ packageId }));
  expect(await fs.readFile(data, "utf8")).toBe("before");
  const { fields } = await configuration.getView(app.id);
  expect(fields.find(({ field }) => field.key === "greeting")?.state).toMatchObject({ source: "SAVED", value: "hi" });
  expect(fields.find(({ field }) => field.key === "apiKey")?.state).toMatchObject({ secretState: "SET" });
  expect(entryIds()).toEqual(entries);
}, 60_000);
