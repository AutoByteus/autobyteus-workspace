/** AC-018/023: the real node and linked package lifecycle. No agent runs or sign-in. */
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { initializePrisma, shutdownPrisma } from "repository_prisma";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  LOCAL_APPLICATION_INSTALL_REQUEST, NODE_LOCAL_CONTROL_SOCKET, type LocalApplicationInstallAnswer,
} from "@autobyteus/application-sdk-contracts";
import { getStudioApplicationBundleService, getStudioApplicationPackageCommands } from "../../../src/api/graphql/studio-application-api-services.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { getSecretVaultRuntime } from "../../../src/secret-management/secret-vault-runtime.js";
import { startStudioE2eRuntimeServer, type StartedStudioE2eRuntimeServer } from "../../e2e/helpers/studio-runtime-test-server.js";
import { buildConfigurationProbePackage } from "../../fixtures/application-configuration/build-package.mjs";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const config = appConfigProvider.config;
let root: string;
let node: StartedStudioE2eRuntimeServer;

beforeAll(async () => {
  root = await fs.mkdtemp("/tmp/ab-install-"); // short enough for a Unix socket
  await fs.writeFile(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
  config.setCustomAppDataDir(root);
  config.initialize();
  const location = config.getOperationalDatabaseLocation();
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: location.databaseUrl }, stdio: "pipe",
  });
  await initializePrisma({ datasourceUrl: location.databaseUrl });
  await getSecretVaultRuntime().initialize({ kind: "application", location });
  node = await startStudioE2eRuntimeServer();
});

afterAll(async () => {
  await node?.fastify.close();
  await getSecretVaultRuntime().close();
  await shutdownPrisma();
  if (root) await fs.rm(root, { recursive: true, force: true });
});

const install = (folder: string): Promise<LocalApplicationInstallAnswer> => new Promise((resolve, reject) => {
  const socket = net.createConnection(path.join(root, NODE_LOCAL_CONTROL_SOCKET), () => {
    socket.write(`${LOCAL_APPLICATION_INSTALL_REQUEST} ${JSON.stringify({ folder })}\n`);
  });
  let response = "";
  socket.setEncoding("utf8");
  socket.on("data", (chunk) => { response += chunk; });
  socket.once("error", reject);
  socket.once("end", () => {
    try { resolve(JSON.parse(response)); } catch (error) { reject(error); }
  });
});

it("reports the catalog's own invalid JSON after working and blocked builds; either reload recovers data", async () => {
  const { packageRoot, applicationRoot } = buildConfigurationProbePackage({
    destination: path.join(root, "fixture"), applicationId: "probe", agent: true,
  });
  const file = path.join(applicationRoot, "agents/probe-solo/agent-config.json");
  const valid = await fs.readFile(file, "utf8");
  const invalid = valid.replace(/}\s*$/, ",}");
  const broken = JSON.stringify({ ...JSON.parse(valid), toolNames: ["wrong_brief_tool"] });
  const catalog = getStudioApplicationBundleService();
  const commands = getStudioApplicationPackageCommands();
  const attempt = async (contents: string) => {
    await fs.writeFile(file, contents);
    return install(packageRoot);
  };
  const syntaxProblem = expect.stringContaining("Invalid JSON in application-owned agent config");
  expect(await attempt(invalid)).toMatchObject({ error: "REFUSED", message: syntaxProblem });
  expect(await attempt(valid)).toEqual({ state: "installed", problem: null });
  const app = (await catalog.listApplications()).find((entry) => entry.localApplicationId === "probe")!;
  const storage = createTestApplicationStorage({ appConfig: config, applicationBundleService: catalog });
  const note = path.join(storage.layoutOf(app.id).workspaceDir, "note.txt");
  await fs.writeFile(note, "keep me");
  const blocked = { state: "reloaded", problem: expect.stringContaining("tool 'wrong_brief_tool' is not registered") };
  for (const prior of ["working", "blocked"]) {
    if (prior === "blocked") expect(await attempt(broken)).toEqual(blocked);
    expect(await attempt(invalid)).toEqual({ state: "reloaded", problem: syntaxProblem });
    expect(await attempt(valid)).toEqual({ state: "reloaded", problem: null });
  }
  expect(await attempt(broken)).toEqual(blocked);
  expect(await attempt(valid)).toEqual({ state: "reloaded", problem: null });
  expect(await attempt(broken)).toEqual(blocked);
  // autobyteus-162 REQ-004: a build that left no applications/ is refused by name and nothing is forgotten.
  const applications = path.join(packageRoot, "applications");
  await fs.rename(applications, `${applications}.aside`);
  expect(await install(packageRoot)).toEqual({
    error: "REFUSED", message: `${packageRoot} is not an application package: it has no 'applications' folder.`,
  });
  expect(await fs.readFile(note, "utf8")).toBe("keep me");
  await fs.rename(`${applications}.aside`, applications);
  expect(await attempt(broken)).toEqual(blocked);
  await fs.writeFile(file, valid);
  await commands.reloadApplicationPackage(app.packageId);
  await expect(node.applicationRuntime.hostManagement.catalogTransition.packageProblem(app.packageId)).resolves.toBeNull();
  expect(await fs.readFile(note, "utf8")).toBe("keep me");
}, 60_000);
