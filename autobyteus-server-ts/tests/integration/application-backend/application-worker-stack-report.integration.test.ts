/**
 * A handler's error through a REAL child worker (autobyteus-810, AC-004, DS-005): the fixture backend
 * (`tests/fixtures/application-stack-report/entry.mjs`, bundled with an inline source map as `autobyteus-app dev`
 * builds it) throws in `src/pricing.ts`.
 *
 * Needs the server build (`pnpm -C autobyteus-server-ts test:integration:prepare`): the worker runs from `dist`.
 *
 * Purpose:
 * - the caller's answer stays the message only;
 * - the worker log gets the method and the stack at the `.ts` file and line;
 * - with an echo (the standalone host's stderr) the same report also reaches the echo; without one (Studio) the log only.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApplicationBundle } from "../../../src/application-bundles/domain/models.js";
import { createApplicationEngineTestRuntime } from "./application-engine-test-runtime.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APP = "pkg::stack-report";
const FIXTURE = path.resolve(import.meta.dirname, "../../fixtures/application-stack-report/entry.mjs");
const REPORT = "Application backend request invokeApplicationQuery failed:\nError: quantity must not be negative: -1";

const bundleOf = (applicationRootPath: string): ApplicationBundle => ({
  id: APP,
  projectFolder: null, localApplicationId: "stack-report",
  packageId: "pkg",
  name: "Stack Report",
  description: "Stack report fixture",
  translations: null,
  iconAssetPath: null,
  bundleResources: [],
  executionResourceSlots: [],
  writable: true,
  applicationRootPath,
  packageRootPath: path.dirname(path.dirname(applicationRootPath)),
  localAgentIds: [],
  localTeamIds: [],
  agentTools: [],
  configurationFields: [],
  requiredExtensions: [],
  entryHtmlRelativePath: "ui/index.html",
  iconRelativePath: null,
  backend: {
    manifestPath: path.join(applicationRootPath, "backend", "bundle.json"),
    manifestRelativePath: "backend/bundle.json",
    entryModulePath: path.join(applicationRootPath, "backend", "dist", "entry.mjs"),
    entryModuleRelativePath: "backend/dist/entry.mjs",
    moduleFormat: "esm",
    distribution: "self-contained",
    targetRuntime: { engine: "node", semver: ">=22 <23" },
    sdkCompatibility: { backendDefinitionContractVersion: "7", frontendSdkContractVersion: "7" },
    supportedExposures: {
      queries: true, commands: false, routes: false, graphql: false, notifications: false, eventHandlers: false, webSockets: false,
    },
    migrationsDirPath: null, migrationsDirRelativePath: null, assetsDirPath: null, assetsDirRelativePath: null,
  },
});

describe("a handler's error through a real worker", () => {
  let tempRoot = "";
  let storage: TestApplicationStorage;
  let runtime: ReturnType<typeof createApplicationEngineTestRuntime> | null = null;

  const startRuntime = (workerStderrEcho: PassThrough | null) => {
    const bundleService = { getApplicationById: vi.fn(async (id: string) => (id === APP ? bundleOf(applicationRoot()) : null)) };
    storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot } as never,
      applicationBundleService: bundleService as never,
    });
    runtime = createApplicationEngineTestRuntime({
      applicationBundleService: bundleService as never,
      storageLifecycleService: storage.storageLifecycleService,
      workerStderrEcho,
    });
    return runtime;
  };
  const applicationRoot = () => path.join(tempRoot, "bundle", "applications", "stack-report");

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "app-stack-report-"));
    await fs.mkdir(path.join(applicationRoot(), "backend", "dist"), { recursive: true });
    await fs.mkdir(path.join(applicationRoot(), "ui"), { recursive: true });
    await fs.copyFile(FIXTURE, path.join(applicationRoot(), "backend", "dist", "entry.mjs"));
  });

  afterEach(async () => {
    if (runtime) {
      await runtime.engineLauncher.stop(APP).catch(() => undefined);
      runtime.backendGateway.dispose();
      runtime = null;
    }
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("answers the message only, and writes the method and the stack at the .ts line to the log and the echo", async () => {
    const echo = new PassThrough();
    const echoed: string[] = [];
    echo.on("data", (chunk: Buffer) => { echoed.push(chunk.toString("utf8")); });
    const started = startRuntime(echo);

    await expect(started.backendGateway.invokeApplicationQuery(APP, "price", null, { quantity: 2 }))
      .resolves.toEqual({ total: 6 });
    const refusal = await started.backendGateway.invokeApplicationQuery(APP, "price", null, { quantity: -1 })
      .catch((error: unknown) => error);
    expect(refusal).toBeInstanceOf(Error);
    expect((refusal as Error).message).toContain("quantity must not be negative: -1");
    expect((refusal as Error).message).not.toContain("pricing.ts");

    await started.engineLauncher.stop(APP);
    const stderrLog = await fs.readFile(storage.layoutOf(APP).workerStderrLogPath, "utf8");
    expect(stderrLog).toContain(REPORT);
    // The throw is on line 4 of src/pricing.ts; the bundle's own name is not where the stack points.
    expect(stderrLog).toMatch(/src[/\\]pricing\.ts:4:\d+/);
    expect(stderrLog).not.toMatch(/entry\.mjs:\d+/);
    const echoedText = echoed.join("");
    expect(echoedText).toContain(REPORT);
    expect(echoedText).toMatch(/src[/\\]pricing\.ts:4:\d+/);
  });

  it("without an echo (Studio), the report is in the worker log only", async () => {
    const started = startRuntime(null);

    await started.backendGateway.invokeApplicationQuery(APP, "price", null, { quantity: -1 }).catch(() => undefined);

    await started.engineLauncher.stop(APP);
    expect(await fs.readFile(storage.layoutOf(APP).workerStderrLogPath, "utf8")).toContain(REPORT);
  });
});
