/**
 * A node starts again after the user removed an application package whose app was never opened (autobyteus-732, AF-002).
 *
 * This build gives an imported application its short folder at once (`applications/<local id>/` with `runtime/` and
 * `workspace/`, recorded in `__autobyteus_application_folders`), before the app was ever entered, so before it has a
 * platform database. Removing the package keeps the folder and its record (the app's data stays the user's). The next
 * start must not treat that record as an application with persisted state that has lost it: the node starts, and the
 * removed app is not listed. On the reviewed build it did not start ("Startup presence 'PERSISTED_ONLY' for '<id>'
 * cannot produce NO_PERSISTED_STATE."); the base build started.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, started twice on the same data; the
 * configuration fixture package imported and removed through GraphQL, as the Applications page does. No model, no key.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-removed-never-started-restart.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../../fixtures/application-configuration/build-package.mjs";

type Json = Record<string, any>;

describe("a removed, never-opened application does not keep the node from starting (AF-002)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-removed-restart-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const tempFolders: string[] = [];
  const tempFolder = (label: string): string => {
    const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `arnr-${label}-`)));
    tempFolders.push(folder);
    return folder;
  };
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
  const start = async () => startBuiltTestServer({
    runtimeRoot,
    port: await reserveLoopbackPort(),
    timeoutMs: 240_000,
    environment: createSanitizedTestEnvironment({
      HOME: tempFolder("home"),
      OLLAMA_HOSTS: "http://127.0.0.1:9",
      LMSTUDIO_HOSTS: "http://127.0.0.1:9",
    }),
  });
  const graphql = async (query: string, variables: Record<string, unknown> = {}): Promise<Json> => {
    const response = await fetch(`${server!.serverUrl}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  };
  const probeApps = async () => ((await graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
    .filter((app) => app.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID);

  afterAll(async () => {
    if (server?.child.exitCode === null) await server.stop().catch(() => server!.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
  }, 60_000);

  it("imports an app, removes its package without opening it, and starts again", async () => {
    server = await start();
    const built = buildConfigurationProbePackage({ destination: path.join(tempFolder("pkg"), "package") });
    const imported = await graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`,
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    expect(await probeApps()).toHaveLength(1);
    // A local package's ID names its folder (`application-local:<encoded path>`).
    const packageId = (imported.importApplicationPackage as Json[])
      .find((entry) => entry.packageId === `application-local:${encodeURIComponent(built.packageRoot)}`)!.packageId as string;
    await graphql(`mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }`, { id: packageId });
    expect(await probeApps()).toHaveLength(0);
    await server.stop();

    // The app's folder stays after the removal; it never had a platform database.
    const folder = path.join(runtimeRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID);
    expect(fs.existsSync(path.join(folder, "workspace"))).toBe(true);
    expect(fs.existsSync(path.join(folder, "db"))).toBe(false);

    // The health route answers before application recovery runs, so the start is judged by the process staying up
    // until the applications can be listed.
    server = await start();
    const running = server;
    const deadline = Date.now() + 120_000;
    let listed: Json[] | null = null;
    while (Date.now() < deadline && running.child.exitCode === null && listed === null) {
      listed = await probeApps().catch(() => null);
      if (listed === null) await new Promise((resolve) => setTimeout(resolve, 500));
    }
    const startupError = /Error: [^\n]*/.exec(running.output().split("Running Prisma migrations").at(-1) ?? "")?.[0] ?? null;
    expect(running.child.exitCode, `the node starts again after the removal; it exited with: ${startupError}`).toBeNull();
    expect(listed).toEqual([]);
  }, 600_000);
});
