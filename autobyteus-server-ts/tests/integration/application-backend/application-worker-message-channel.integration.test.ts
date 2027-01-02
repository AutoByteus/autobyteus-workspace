/**
 * What reaches which log, through a REAL child worker (autobyteus-49, AC-001, AC-002, AC-006, AC-007): the fixture
 * backend is `tests/fixtures/application-message-channel/entry.mjs`.
 *
 * Needs the server build (`pnpm -C autobyteus-server-ts test:integration:prepare`): the worker runs from `dist`.
 *
 * Purpose:
 * - what the backend answers and sends to AutoByteus arrives and is in no log;
 * - what it prints, and what its child processes print, is in the worker logs;
 * - a large answer, and an answer right after output without a line break, arrive unchanged;
 * - when the host process is killed, printing does not cut the backend's `onStop` off.
 */
import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApplicationBundle } from "../../../src/application-bundles/domain/models.js";
import type { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";
import { createApplicationEngineTestRuntime } from "./application-engine-test-runtime.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APP = "pkg::message-channel";
const FIXTURES = path.resolve(import.meta.dirname, "../../fixtures/application-message-channel");

const bundleOf = (applicationRootPath: string): ApplicationBundle => ({
  id: APP,
  projectFolder: null, localApplicationId: "message-channel",
  packageId: "pkg",
  name: "Message Channel",
  description: "Message channel fixture",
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
      queries: true, commands: false, routes: false, graphql: false, notifications: true, eventHandlers: false, webSockets: true,
    },
    migrationsDirPath: null, migrationsDirRelativePath: null, assetsDirPath: null, assetsDirRelativePath: null,
  },
});

/** Every file in a `logs` folder below `root`, with its text. */
const logFilesUnder = async (root: string): Promise<Map<string, string>> => {
  const entries = await fs.readdir(root, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => path.relative(root, file).split(path.sep).includes("logs"));
  return new Map(await Promise.all(files.map(async (file) => [file, await fs.readFile(file, "utf8")] as const)));
};

describe("a real worker's messages and output", () => {
  let tempRoot = "";
  let storage: TestApplicationStorage;
  let runtime: ReturnType<typeof createApplicationEngineTestRuntime> | null = null;
  const sendRunInput = vi.fn(async () => ({ bindingId: "binding-1" }));

  const applicationRoot = () => path.join(tempRoot, "bundle", "applications", "message-channel");
  const startRuntime = () => {
    const bundleService = { getApplicationById: vi.fn(async (id: string) => (id === APP ? bundleOf(applicationRoot()) : null)) };
    storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot } as never,
      applicationBundleService: bundleService as never,
    });
    runtime = createApplicationEngineTestRuntime({
      applicationBundleService: bundleService as never,
      storageLifecycleService: storage.storageLifecycleService,
      orchestrationHostService: { sendRunInput } as unknown as ApplicationOrchestrationHostService,
    });
    return runtime;
  };
  const query = (name: string, input: unknown = null) =>
    runtime!.backendGateway.invokeApplicationQuery(APP, name, null, input);

  beforeEach(async () => {
    sendRunInput.mockClear();
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "app-message-channel-"));
    await fs.mkdir(path.join(applicationRoot(), "backend", "dist"), { recursive: true });
    await fs.mkdir(path.join(applicationRoot(), "ui"), { recursive: true });
    await fs.copyFile(path.join(FIXTURES, "entry.mjs"), path.join(applicationRoot(), "backend", "dist", "entry.mjs"));
  });

  afterEach(async () => {
    if (runtime) {
      await runtime.engineLauncher.stop(APP).catch(() => undefined);
      runtime.backendWebSocketSessionService.dispose();
      runtime.backendGateway.dispose();
      runtime = null;
    }
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("delivers answers, notifications, socket frames and backend calls to the host, and logs none of them", async () => {
    const started = startRuntime();
    const notices: unknown[] = [];
    started.engineController.onNotification(({ message }) => { notices.push(message.payload); });
    const marks = { answer: "MARK-ANSWER-7f3a", notice: "MARK-NOTICE-7f3a", frame: "MARK-FRAME-7f3a", call: "MARK-CALL-7f3a" };

    await expect(query("send", { answerMark: marks.answer, noticeMark: marks.notice, callMark: marks.call }))
      .resolves.toEqual({ text: marks.answer });
    expect(notices).toEqual([{ text: marks.notice }]);
    expect(sendRunInput).toHaveBeenCalledWith(APP, { bindingId: "binding-1", text: marks.call });

    const received: string[] = [];
    const socket = Object.assign(new EventEmitter(), {
      send: (data: string | Uint8Array) => { received.push(String(data)); },
      close: () => undefined,
    });
    started.backendWebSocketSessionService.connect({
      applicationId: APP,
      request: { path: "/echo", params: {}, query: {}, headers: {} } as never,
      socket,
      requireApplication: async () => undefined,
    });
    await vi.waitFor(() => expect(received).toHaveLength(1));
    socket.emit("message", Buffer.from(marks.frame), false);
    await vi.waitFor(() => expect(received).toContain(marks.frame));

    await query("print");
    await expect(query("fail")).rejects.toThrow("refused by the application");
    await started.engineLauncher.stop(APP);

    const layout = storage.layoutOf(APP);
    const logs = await logFilesUnder(tempRoot);
    expect([...logs.keys()]).toEqual(expect.arrayContaining([layout.workerStdoutLogPath, layout.workerStderrLogPath]));
    for (const mark of Object.values(marks)) {
      expect([...logs].filter(([, text]) => text.includes(mark)).map(([file]) => path.basename(file)), mark).toEqual([]);
    }
    const stdoutLog = logs.get(layout.workerStdoutLogPath)!;
    expect(stdoutLog).toContain("printed by the application");
    expect(stdoutLog).toContain("printed by a child process");
    expect(logs.get(layout.workerStderrLogPath)).toContain("Error: refused by the application\n    at ");
  }, 30_000);

  it("delivers a large multi-byte answer, and an answer right after output without a line break, unchanged", async () => {
    startRuntime();
    const repeat = 256 * 1024;

    const { text } = await query("large", { repeat }) as { text: string };
    expect(Buffer.byteLength(text, "utf8")).toBe(3 * 1024 * 1024);
    expect(text === "é€𝄞水".repeat(repeat)).toBe(true);
    await expect(query("printThenAnswer")).resolves.toEqual({ text: "answered after unterminated output" });
  }, 30_000);

  it("lets onStop finish and the worker exit with 0 when the host process is killed", async () => {
    const dataDir = path.join(tempRoot, "host");
    await fs.mkdir(dataDir);
    const host = spawn(
      process.execPath,
      [path.join(FIXTURES, "host.mjs"), path.join(FIXTURES, "entry.mjs"), dataDir],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    let hostErrors = "";
    host.stderr.on("data", (chunk: Buffer) => { hostErrors += chunk.toString("utf8"); });
    try {
      await new Promise<void>((resolve, reject) => {
        host.stdout.on("data", (chunk: Buffer) => { if (chunk.includes("loaded")) resolve(); });
        host.once("exit", (code) => reject(new Error(`The host exited early (${String(code)}): ${hostErrors}`)));
      });
    } finally {
      // The host has no teardown of its own: the worker only sees its pipes close.
      host.kill("SIGKILL");
    }

    const steps = () => fs.readFile(path.join(dataDir, "stop-steps.log"), "utf8");
    await vi.waitFor(async () => expect(await steps()).toMatch(/exit \d+\n$/), { timeout: 10_000, interval: 50 });
    expect(await steps()).toBe("step 1\nstep 2\nstep 3\nstep 4\nstep 5\nexit 0\n");
  }, 30_000);
});
