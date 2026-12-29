/**
 * Standalone application host with a package that declares configuration fields (autobyteus-37, AC-009, REQ-011).
 *
 * Purpose: the standalone host (`startStandaloneApplicationHost`, a child process on the server build) starts an
 * application whose manifest declares every configuration field kind; its backend reads the declared defaults, every
 * secret reads `NOT_SET` (typed, value-free) without any vault entry, the backend still answers, the host serves no
 * Studio configuration route, and no `app-config` entry or platform configuration table is created.
 * The same package's agent exercises the standalone page's read, reopen and interrupt routes (autobyteus-789).
 * A scripted AGY answers the first turn and holds the second; no account or live provider needed.
 * The host has no Settings page to sign in on, so its start still asks the runtime (autobyteus-68, AC-008): with AGY
 * signed out it ends with the slot and the reason; signed in, the same package and data folder start.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment): env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *   pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-config/standalone-application-configuration.e2e.test.ts --no-watch
 */
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../../fixtures/application-configuration/build-package.mjs";

const serverRoot = path.resolve(import.meta.dirname, "../../../..");
const AGY_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agy-failure-cli.mjs");
const RUNTIMES_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agent-runtimes-fake-cli.mjs");
const walk = (directory: string): string[] => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(directory, entry.name);
  return entry.isDirectory() ? walk(full) : [full];
});

describe("standalone host with an application that declares configuration fields", () => {
  let root = "";
  let host: ChildProcess | undefined;
  let url = "";
  let logs = "";
  let dataRoot = "";

  beforeAll(async () => {
    if (!fs.existsSync(path.join(serverRoot, "dist", "index.js"))) throw new Error("Build the server first: pnpm -C autobyteus-server-ts build");
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "standalone-config-")));
    dataRoot = path.join(root, "data");
    const home = path.join(root, "home");
    fs.mkdirSync(dataRoot); fs.mkdirSync(home);
    fs.writeFileSync(path.join(dataRoot, ".env"), "APP_ENV=test\n");
    const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, "package"), agent: true });
    const entry = path.join(root, "host.mjs");
    fs.writeFileSync(entry, `import { startStandaloneApplicationHost } from ${JSON.stringify(pathToFileURL(path.join(serverRoot, "dist", "index.js")).href)};
let host;
try {
  host = await startStandaloneApplicationHost(${JSON.stringify({ packageRoot, localApplicationId: CONFIGURATION_PROBE_APPLICATION_ID, appDataDir: dataRoot, host: "127.0.0.1", port: 0 })});
  process.send({ kind: "ready", url: host.url });
  process.on("message", async (message) => { if (message === "close") { await host.close(); process.exit(0); } });
} catch (error) { console.error(error); process.exit(92); }
`);
    host = spawn(process.execPath, [entry], {
      cwd: serverRoot,
      // The fixture's team runs on Antigravity, and the host checks that its runtime is signed in before it starts
      // (autobyteus-774: every agent or team an application lists is checked). The scripted AGY answers `agy models`
      // as a signed-in CLI does; a real `agy` on PATH would read signed out in this empty HOME.
      env: {
        PATH: process.env.PATH, HOME: home, TMPDIR: root, APP_ENV: "test", AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "",
        ANTIGRAVITY_CLI_COMMAND: AGY_CLI,
        AGY_FAKE_CASE: "interrupt_resend",
      },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    });
    host.stdout!.on("data", (chunk) => { logs += chunk; });
    host.stderr!.on("data", (chunk) => { logs += chunk; });
    url = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`standalone host did not start\n${logs}`)), 240_000);
      host!.on("message", (message: { kind: string; url: string }) => { if (message.kind === "ready") { clearTimeout(timer); resolve(message.url); } });
      host!.once("exit", (code) => { clearTimeout(timer); reject(new Error(`standalone host exited ${code}\n${logs}`)); });
    });
  }, 300_000);

  afterAll(async () => {
    if (host && host.exitCode === null) {
      host.send?.("close");
      await new Promise((resolve) => { const timer = setTimeout(() => { host!.kill("SIGKILL"); resolve(undefined); }, 15_000); host!.once("exit", () => { clearTimeout(timer); resolve(undefined); }); });
    }
    fs.rmSync(root, { recursive: true, force: true });
  }, 60_000);

  const query = async (name: string, input: unknown = {}) => {
    const response = await fetch(`${url}/_autobyteus/backend/queries/${name}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ input }),
    });
    return { status: response.status, body: await response.json() as any };
  };

  it("API-27 the backend reads declared defaults and every secret Not set, without a gate, a vault entry or a configuration table (AC-009)", async () => {
    const read = await query("readConfiguration");
    expect(read.status, JSON.stringify(read.body)).toBe(200);
    expect(read.body.result).toEqual({
      values: { greeting: "hello", draftTone: "friendly", platforms: ["reddit"], maxLeads: 10, verbose: false },
      secrets: { apiKey: "NOT_SET" },
    });
    const resolved = await query("resolveOutcome", { key: "apiKey" });
    expect(resolved.body.result).toMatchObject({ resolved: false, name: "ApplicationConfigurationError", code: "NOT_SET" });
    const undeclared = await query("resolveOutcome", { key: "greeting" });
    expect(undeclared.body.result).toMatchObject({ resolved: false, code: "NOT_DECLARED" });
    // a backend that tries to leak still answers (nothing was resolved, nothing to redact)
    const leak = await query("leakEverywhere");
    expect(JSON.stringify(leak.body)).not.toMatch(/dummy/);
    // the host has no entry for configuration (FU-002): the Studio route is not served here
    const configuration = await fetch(`${url}/rest/applications/x/configuration`);
    expect(configuration.status).toBe(404);
    expect(fs.readdirSync(dataRoot).length).toBeGreaterThan(0);
    // no configuration table was created by reads
    for (const database of walk(dataRoot).filter((file) => file.endsWith("platform.sqlite"))) {
      expect(fs.readFileSync(database).includes(Buffer.from("__autobyteus_application_configuration_values")), database).toBe(false);
    }
  }, 60_000);

  it("API-19: the standalone page reads, reopens and stops its package's agent", async () => {
    const first = await query("launchProbeAgentRun", { launchRequestId: "standalone-chat", text: "hello" });
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    const { bindingId } = first.body.result;
    const route = `${url}/_autobyteus/agent-conversations/${encodeURIComponent(bindingId)}`;
    const page = async (action?: "reopen" | "interrupt") => {
      const response = action ? await fetch(`${route}/${action}`, { method: "POST" }) : await fetch(route);
      const result = await response.json();
      expect(response.status, JSON.stringify(result)).toBe(200);
      return result;
    };
    const poll = { timeout: 60_000, interval: 250 };
    await expect.poll(() => page(), poll).toMatchObject({
      address: { bindingId, memberAddress: null },
      working: false, ended: false,
      entries: [{ kind: "USER_MESSAGE", text: "hello" }, { kind: "AGENT_TEXT", text: "REPLY:hello" }],
    });
    expect(await page("reopen")).toEqual({ status: "ATTACHED" });

    const next = await query("sendProbeInput", { bindingId, text: "HOLD" });
    expect(next.body).toMatchObject({ result: { sent: true } });
    await expect.poll(() => page(), poll).toMatchObject({
      working: true, entries: expect.arrayContaining([expect.objectContaining({ kind: "USER_MESSAGE", text: "HOLD" })]),
    });
    expect(await page("interrupt")).toEqual({});
    await expect.poll(() => page(), poll).toMatchObject({ working: false, ended: false });
  }, 240_000);
});

describe("standalone host whose application's runtime is signed out", () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "standalone-signed-out-")));
  const state = path.join(root, "state");
  const agy = path.join(root, "bin", "agy");
  const entry = path.join(root, "host.mjs");
  let host: ChildProcess | undefined;

  beforeAll(() => {
    if (!fs.existsSync(path.join(serverRoot, "dist", "index.js"))) throw new Error("Build the server first: pnpm -C autobyteus-server-ts build");
    const dataRoot = path.join(root, "data");
    for (const directory of [dataRoot, state, path.join(root, "home"), path.join(root, "bin")]) fs.mkdirSync(directory);
    fs.symlinkSync(RUNTIMES_CLI, agy);
    fs.writeFileSync(path.join(dataRoot, ".env"), "APP_ENV=test\n");
    const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, "package"), agent: true });
    fs.writeFileSync(entry, `import { startStandaloneApplicationHost } from ${JSON.stringify(pathToFileURL(path.join(serverRoot, "dist", "index.js")).href)};
try {
  const host = await startStandaloneApplicationHost(${JSON.stringify({ packageRoot, localApplicationId: CONFIGURATION_PROBE_APPLICATION_ID, appDataDir: dataRoot, host: "127.0.0.1", port: 0 })});
  process.send({ kind: "ready" });
  process.on("message", async (message) => { if (message === "close") { await host.close(); process.exit(0); } });
} catch (error) { console.error(error.message); process.exit(92); }
`);
  });

  afterAll(() => {
    host?.kill("SIGKILL");
    fs.rmSync(root, { recursive: true, force: true });
  });

  /** Starts the host with AGY in `account`; settles when it is ready or has ended. */
  const startHost = async (account: "signedOut" | "signedIn") => {
    fs.writeFileSync(path.join(state, "agy-account"), account);
    let logs = "";
    host = spawn(process.execPath, [entry], {
      cwd: serverRoot,
      env: { PATH: process.env.PATH, HOME: path.join(root, "home"), TMPDIR: root, APP_ENV: "test", AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "",
        ANTIGRAVITY_CLI_COMMAND: agy, FAKE_RUNTIME_STATE_DIR: state },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    });
    host.stdout!.on("data", (chunk) => { logs += chunk; });
    host.stderr!.on("data", (chunk) => { logs += chunk; });
    const child = host;
    const outcome = await new Promise<"ready" | number | null>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`standalone host neither started nor ended\n${logs}`)), 240_000);
      child.on("message", () => { clearTimeout(timer); resolve("ready"); });
      child.once("exit", (code) => { clearTimeout(timer); resolve(code); });
    });
    return { outcome, logs: () => logs };
  };

  it("ends with the slot and the runtime's reason when signed out, and starts once signed in (AC-008)", async () => {
    const refused = await startHost("signedOut");
    expect(refused.outcome, refused.logs()).toBe(92);
    expect(refused.logs()).toContain("configuration-probe/slot:probeTeam");
    expect(refused.logs()).toContain("Run `agy` to sign in");

    const started = await startHost("signedIn");
    expect(started.outcome, started.logs()).toBe("ready");
    const child = host!;
    const ended = new Promise((resolve) => child.once("exit", resolve));
    child.send("close");
    await ended;
  }, 600_000);
});
