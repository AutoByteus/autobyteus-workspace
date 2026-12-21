import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installEntryOfCommand } from "../../../../src/runtime-management/agent-runtime-installs/agent-runtime-install-catalog.js";
import {
  createPackageInstaller, type PackageProcessFactory,
} from "../../../../src/runtime-management/agent-runtime-installs/runtime-package-install.js";
import { harness, versionProgram, type Harness } from "./node-installs-fixtures.js";

/**
 * A fake npm for the real package installer: it fills its cache, waits until released, and needs its cache to the
 * end, as npm does (a cache removed under it fails the install, NI-02); then it writes the copy into `--prefix`.
 */
const fakeNpm = () => {
  const running = new Map<string, Readonly<{ cache: string; release: () => void }>>();
  const factory: PackageProcessFactory = (argv, options) => {
    const staging = argv[argv.indexOf("--prefix") + 1]!;
    const spec = argv[argv.length - 1]!;
    const command = (["codex", "claude", "dsh"] as const).find((name) => {
      const source = installEntryOfCommand(name).source;
      return source.kind === "npm" && spec.startsWith(`${source.packageName}@`);
    })!;
    const cache = options.env.npm_config_cache!;
    fs.mkdirSync(cache, { recursive: true });
    fs.writeFileSync(path.join(cache, "index"), command);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    running.set(command, { cache, release });
    const finished = gate.then(() => {
      if (fs.readFileSync(path.join(cache, "index"), "utf8") !== command) throw new Error("cache changed");
      versionProgram(path.join(staging, installEntryOfCommand(command).entry), command, spec.slice(spec.lastIndexOf("@") + 1));
      return { exitCode: 0, output: "", cancelled: false, timedOut: false };
    }).catch((error: Error) => ({ exitCode: 1, output: `npm error ${error.message}`, cancelled: false, timedOut: false }));
    return { latestLine: () => null, cancel: () => undefined, finished };
  };
  return { factory, running };
};

let h: Harness | null = null;
afterEach(() => { h?.cleanup(); h = null; });

const open = async (input: Parameters<typeof harness>[0] = {}) => {
  h = await harness(input);
  h.installs.open();
  return h;
};

const restart = async (server: Harness) => {
  const next = server.reopen();
  next.open();
  await next.reconcile();
  return next;
};

describe("AgentRuntimeNodeInstalls: start (DS-001, DS-002)", () => {
  it("returns no channel for an npm source", async () => {
    const { installs, strategyOf } = await open({ newest: { claude: "1.0.116" } });
    await expect(installs.readNewestVersion(strategyOf("claude"))).resolves.toEqual({
      version: "1.0.116", channel: null, newerChannel: null,
    });
  });

  it("writes the five shims at open: image copies run directly with their self-update switch; a missing one exits 127", async () => {
    const { shim, imageBin, run } = await open({ images: { claude: "2.1.340", codex: "0.177.4" } });
    const claude = fs.readFileSync(shim("claude"), "utf8");
    expect(claude).toContain("export DISABLE_AUTOUPDATER='1'");
    expect(claude).toContain(`exec '${imageBin}/claude' "$@"`);
    expect(fs.statSync(shim("codex")).mode & 0o777).toBe(0o755);
    expect(await run("claude")).toBe("2.1.340");
    expect(fs.readFileSync(shim("dsh"), "utf8")).toContain("exit 127");
    expect(await run("dsh")).toBeNull();
    for (const command of ["codex", "claude", "agy", "grok", "dsh"] as const) expect(fs.existsSync(shim(command))).toBe(true);
  });

  it("records the image copies with their versions on the first start, and writes the exact state shape", async () => {
    const { installs, state, announced } = await open({ images: { claude: "2.1.340", agy: "1.5.30" } });
    await installs.reconcile();
    expect(state()).toEqual({
      runtimes: {
        claude: { active: { source: "image", version: "2.1.340" } },
        agy: { active: { source: "image", version: "1.5.30" } },
      },
    });
    expect(announced).toEqual([]);
  });

  it("keeps a newer store copy over an older image copy", async () => {
    const { installs, state, strategyOf, run, newest, imageBin, reopen } = await open({ images: { claude: "2.1.330" }, newest: { claude: "2.1.346" } });
    await installs.reconcile();
    const updated = await installs.startUpdate(strategyOf("claude"), "claude", "2.1.330", "2.1.346").finished;
    expect(updated).toEqual({ result: "installed", version: "2.1.346" });
    expect(newest.claude).toBe("2.1.346");
    // The image is upgraded to 2.1.340: older than the store copy, so no downgrade.
    versionProgram(path.join(imageBin, "claude"), "claude", "2.1.340");
    const next = reopen();
    next.open();
    await next.reconcile();
    expect(state().runtimes).toEqual({
      claude: { active: { source: "store", version: "2.1.346" } },
    });
    expect(await run("claude")).toBe("2.1.346");
  });

  it("switches to a newer image copy and re-checks the row (DS-008)", async () => {
    const { installs, state, strategyOf, imageBin, reopen, run } = await open({ images: { codex: "0.177.4" }, newest: { codex: "0.178.0" } });
    await installs.reconcile();
    await installs.startUpdate(strategyOf("codex"), "codex", "0.177.4", "0.178.0").finished;
    versionProgram(path.join(imageBin, "codex"), "codex", "0.179.0");
    const next = reopen();
    const announced: string[] = [];
    next.setCopiesChangedListener((kind) => announced.push(kind));
    next.open();
    await next.reconcile();
    expect(state().runtimes).toEqual({
      codex: { active: { source: "image", version: "0.179.0" } },
    });
    expect(await run("codex")).toBe("0.179.0");
    expect(announced).toEqual(["codex_app_server"]);
  });

  it("keeps running the store copy when the image copy vanishes", async () => {
    const { installs, state, strategyOf, imageBin, reopen } = await open({ images: { claude: "2.1.340" }, newest: { claude: "2.1.346" } });
    await installs.reconcile();
    await installs.startUpdate(strategyOf("claude"), "claude", "2.1.340", "2.1.346").finished;
    fs.rmSync(path.join(imageBin, "claude"));
    const next = reopen();
    next.open();
    await next.reconcile();
    expect(state().runtimes).toEqual({ claude: { active: { source: "store", version: "2.1.346" } } });
  });

  it("falls back to the image when the active store folder is missing, and prunes leftovers", async () => {
    const { installs, state, strategyOf, store, reopen, run } = await open({ images: { claude: "2.1.340" }, newest: { claude: "2.1.346" } });
    await installs.reconcile();
    await installs.startUpdate(strategyOf("claude"), "claude", "2.1.340", "2.1.346").finished;
    fs.rmSync(path.join(store, "claude", "2.1.346"), { recursive: true });
    fs.mkdirSync(path.join(store, "claude", "9.9.9"), { recursive: true });
    fs.mkdirSync(path.join(store, ".staging", "claude-abc"), { recursive: true });
    const next = reopen();
    next.open();
    await next.reconcile();
    expect(state().runtimes).toEqual({ claude: { active: { source: "image", version: "2.1.340" } } });
    expect(await run("claude")).toBe("2.1.340");
    expect(fs.readdirSync(path.join(store, "claude"))).toEqual([]);
    expect(fs.existsSync(path.join(store, ".staging", "claude-abc"))).toBe(false);
  });

  it("forgets a released state's previous copy and wentBack skip so the update is available again", async () => {
    const server = await open({ images: { claude: "2.1.340" }, newest: { claude: "2.1.346" } });
    const active = { source: "image", version: "2.1.340" };
    const previous = { source: "store", version: "2.1.346" };
    const skipped = { version: previous.version, reason: "wentBack" };
    fs.writeFileSync(server.installs.layout.stateFile, JSON.stringify({ runtimes: { claude: { active, previous, skipped } } }));
    const next = await restart(server);
    expect(server.state().runtimes).toEqual({ claude: { active } });
    const strategy = server.strategyOf("claude");
    const { version } = await next.readNewestVersion(strategy);
    expect(await next.startUpdate(strategy, "claude", active.version, version).finished)
      .toEqual({ result: "installed", version: previous.version });
  });

  it("keeps the active image reference and launcher when its version is temporarily unreadable", async () => {
    const server = await open({ images: { claude: "2.1.340" } });
    await server.installs.reconcile();
    const image = path.join(server.imageBin, "claude");
    versionProgram(image, "claude", "unknown");
    await restart(server);
    expect(server.state().runtimes).toEqual({ claude: { active: { source: "image", version: "2.1.340" } } });
    versionProgram(image, "claude", "2.1.340");
    expect(await server.run("claude")).toBe("2.1.340");
  });

  it("adopts a newer working image even if a download of the same version failed its check", async () => {
    const server = await open({ images: { claude: "2.1.340" },
      installs: ({ version }) => version === "2.1.350" ? { prints: "unknown" } : {} });
    await server.installs.reconcile();
    const strategy = server.strategyOf("claude");
    await server.installs.startUpdate(strategy, "claude", "2.1.340", "2.1.346").finished;
    await server.installs.startUpdate(strategy, "claude", "2.1.346", "2.1.350").finished;
    const next = await restart(server);
    expect(next.skippedVersionOf(strategy.runtimeKind)).toEqual({ version: "2.1.350" });
    versionProgram(path.join(server.imageBin, "claude"), "claude", "2.1.350");
    await restart(server);
    expect(server.state().runtimes).toEqual({ claude: { active: { source: "image", version: "2.1.350" } } });
    expect(await server.run("claude")).toBe("2.1.350");
  });

  it("reads an unreadable state file as empty state and rebuilds it from the image", async () => {
    const { installs, state, store } = await open({ images: { grok: "1.0.112" } });
    fs.writeFileSync(path.join(store, "state.json"), "{ not json");
    const next = h!.reopen();
    next.open();
    await next.reconcile();
    expect(state()).toEqual({ runtimes: { grok: { active: { source: "image", version: "1.0.112" } } } });
    await installs.reconcile();
  });
});

describe("AgentRuntimeNodeInstalls: update (C-10)", () => {
  it("installs beside the image copy with the private Node and switches the shim", async () => {
    const { installs, state, strategyOf, run, shim, store, downloads, packageInstalls } = await open({
      images: { codex: "0.177.4" }, newest: { codex: "0.178.0" },
    });
    await installs.reconcile();
    const operation = installs.startUpdate(strategyOf("codex"), "codex", "0.177.4", "0.178.0");
    expect(operation.command).toBe("install codex 0.178.0");
    expect(await operation.finished).toEqual({ result: "installed", version: "0.178.0" });
    expect(downloads).toEqual(["https://nodejs.org/dist/v24.24.0/node-v24.24.0-linux-x64.tar.gz"]);
    expect(packageInstalls[0]).toMatchObject({ version: "0.178.0", nodeDir: path.join(store, "node", "24.24.0") });
    expect(fs.readFileSync(shim("codex"), "utf8")).toContain(`exec '${store}/node/24.24.0/bin/node' '${store}/codex/0.178.0/node_modules/@openai/codex/bin/codex.js' "$@"`);
    expect(await run("codex")).toBe("0.178.0");
    expect(state().runtimes).toEqual({
      codex: { active: { source: "store", version: "0.178.0" } },
    });
    expect(installs.skippedVersionOf(strategyOf("codex").runtimeKind)).toBeNull();
    expect(fs.readdirSync(path.join(store, ".staging"))).toEqual([]);
  });

  it("spares the replaced folder until the next update or server start", async () => {
    const server = await open({ images: { dsh: "0.2.2" }, newest: { dsh: "0.3.0-rc.1" } });
    const { installs, state, strategyOf, store } = server;
    await installs.reconcile();
    await installs.startUpdate(strategyOf("dsh"), "dsh", "0.2.2", "0.3.0-rc.1").finished;
    await installs.startUpdate(strategyOf("dsh"), "dsh", "0.3.0-rc.1", "0.3.0-rc.2").finished;
    expect(fs.readdirSync(path.join(store, "dsh")).sort()).toEqual(["0.3.0-rc.1", "0.3.0-rc.2"]);
    await installs.startUpdate(strategyOf("dsh"), "dsh", "0.3.0-rc.2", "0.3.0").finished;
    expect(state().runtimes).toEqual({
      dsh: { active: { source: "store", version: "0.3.0" } },
    });
    expect(fs.readdirSync(path.join(store, "dsh")).sort()).toEqual(["0.3.0", "0.3.0-rc.2"]);
    await restart(server);
    expect(fs.readdirSync(path.join(store, "dsh"))).toEqual(["0.3.0"]);
  });

  it("a version that does not start in staging is removed and skipped; the active copy stays (pre-switch check)", async () => {
    const { installs, state, strategyOf, run, store } = await open({
      images: { claude: "2.1.340" }, installs: () => ({ prints: "garbage" }),
    });
    await installs.reconcile();
    const outcome = await installs.startUpdate(strategyOf("claude"), "claude", "2.1.340", "2.1.350").finished;
    expect(outcome).toEqual({ result: "failed", error: "claude 2.1.350 did not start on this node; 2.1.340 stays in use." });
    expect(state().runtimes).toEqual({
      claude: { active: { source: "image", version: "2.1.340" }, skipped: { version: "2.1.350", reason: "failedCheck" } },
    });
    expect(await run("claude")).toBe("2.1.340");
    expect(fs.existsSync(path.join(store, "claude"))).toBe(false);
    expect(fs.readdirSync(path.join(store, ".staging"))).toEqual([]);
  });

  it("a version that does not run through the shim is switched back, removed and skipped (post-switch check)", async () => {
    const { installs, state, strategyOf, run, store } = await open({ images: { grok: "1.0.106" }, newest: { grok: "1.0.112" } });
    await installs.reconcile();
    let reads = 0;
    const strategy = strategyOf("grok", async () => { reads += 1; return null; });
    const outcome = await installs.startUpdate(strategy, "grok", "1.0.106", "1.0.112").finished;
    expect(reads).toBe(1);
    expect(outcome).toEqual({ result: "failed", error: "grok 1.0.112 did not start on this node; 1.0.106 is in use again." });
    expect(state().runtimes).toEqual({
      grok: { active: { source: "image", version: "1.0.106" }, skipped: { version: "1.0.112", reason: "failedCheck" } },
    });
    expect(await run("grok")).toBe("1.0.106");
    expect(fs.readdirSync(path.join(store, "grok"))).toEqual([]);
  });

  it("a failed download sets no skip, so the version is tried again", async () => {
    const { installs, state, strategyOf } = await open({
      images: { claude: "2.1.340" }, installs: () => ({ fail: "npm ERR! network ETIMEDOUT" }),
    });
    await installs.reconcile();
    expect(await installs.startUpdate(strategyOf("claude"), "claude", "2.1.340", "2.1.346").finished)
      .toEqual({ result: "failed", error: "npm ERR! network ETIMEDOUT" });
    expect(state().runtimes).toEqual({ claude: { active: { source: "image", version: "2.1.340" } } });
  });

  it("never installs a skipped version; a newer version than the skipped one installs and ends the skip", async () => {
    const { installs, state, strategyOf } = await open({
      images: { claude: "2.1.340" }, installs: (request) => (request.version === "2.1.350" ? { prints: "garbage" } : {}),
    });
    await installs.reconcile();
    await installs.startUpdate(strategyOf("claude"), "claude", "2.1.340", "2.1.350").finished;
    expect(await installs.startUpdate(strategyOf("claude"), "claude", "2.1.340", "2.1.350").finished)
      .toEqual({ result: "failed", error: "Version 2.1.350 was skipped on this node: it did not start." });
    expect(await installs.startUpdate(strategyOf("claude"), "claude", "2.1.340", "2.1.351").finished)
      .toEqual({ result: "installed", version: "2.1.351" });
    expect(state().runtimes).toEqual({
      claude: { active: { source: "store", version: "2.1.351" } },
    });
  });

  it("an update without the private Node fails with the reason and installs nothing", async () => {
    const { installs, state, strategyOf, packageInstalls } = await open({ images: { codex: "0.177.4" }, downloadFails: true });
    await installs.reconcile();
    const outcome = await installs.startUpdate(strategyOf("codex"), "codex", "0.177.4", "0.178.0").finished;
    expect(outcome).toEqual({ result: "failed", error: "Could not install the private Node: network down" });
    expect(packageInstalls).toEqual([]);
    expect(state().runtimes).toEqual({ codex: { active: { source: "image", version: "0.177.4" } } });
  });

  it("two installs of different commands at once each use their own npm cache; neither removes the other's (CR-002)", async () => {
    const npm = fakeNpm();
    const { installs, strategyOf, run, store } = await open({
      images: { codex: "0.177.4", claude: "1.0.106" }, packageInstaller: createPackageInstaller(npm.factory),
    });
    await installs.reconcile();
    const codex = installs.startUpdate(strategyOf("codex"), "codex", "0.177.4", "0.178.0");
    const claude = installs.startUpdate(strategyOf("claude"), "claude", "1.0.106", "1.0.112");
    await vi.waitFor(() => expect([...npm.running.keys()].sort()).toEqual(["claude", "codex"]));
    const codexCache = npm.running.get("codex")!.cache;
    const claudeCache = npm.running.get("claude")!.cache;
    expect(codexCache).not.toBe(claudeCache);

    npm.running.get("codex")!.release();
    expect(await codex.finished).toEqual({ result: "installed", version: "0.178.0" });
    expect(fs.existsSync(codexCache)).toBe(false);
    expect(fs.readFileSync(path.join(claudeCache, "index"), "utf8")).toBe("claude");

    npm.running.get("claude")!.release();
    expect(await claude.finished).toEqual({ result: "installed", version: "1.0.112" });
    expect(await run("codex")).toBe("0.178.0");
    expect(await run("claude")).toBe("1.0.112");
    expect(fs.readdirSync(path.join(store, ".staging"))).toEqual([]);
  });

  it("an install that throws leaves no staging folder behind and skips nothing", async () => {
    const { installs, state, strategyOf, store } = await open({
      images: { codex: "0.177.4" }, installs: () => ({ throws: "disk unplugged" }),
    });
    await installs.reconcile();
    expect(await installs.startUpdate(strategyOf("codex"), "codex", "0.177.4", "0.178.0").finished)
      .toEqual({ result: "failed", error: "disk unplugged" });
    expect(fs.readdirSync(path.join(store, ".staging"))).toEqual([]);
    expect(state().runtimes).toEqual({ codex: { active: { source: "image", version: "0.177.4" } } });
  });

  it("a failed install leaves no staging folder behind", async () => {
    const { installs, strategyOf, store } = await open({
      images: { codex: "0.177.4" }, installs: () => ({ fail: "npm error E404" }),
    });
    await installs.reconcile();
    expect(await installs.startUpdate(strategyOf("codex"), "codex", "0.177.4", "0.178.0").finished)
      .toEqual({ result: "failed", error: "npm error E404" });
    expect(fs.readdirSync(path.join(store, ".staging"))).toEqual([]);
  });

  it("agy installs with its vendor script, without a Node, into the version folder it reports", async () => {
    const { installs, state, strategyOf, run, downloads } = await open({
      images: { agy: "1.5.26" }, installs: () => ({ prints: "1.5.31" }),
    });
    await installs.reconcile();
    expect(await installs.startUpdate(strategyOf("agy"), "agy", "1.5.26", "1.5.30").finished)
      .toEqual({ result: "installed", version: "1.5.31" });
    expect(downloads).toEqual([]);
    expect(await run("agy")).toBe("1.5.31");
    expect(state().runtimes).toEqual({ agy: { active: { source: "store", version: "1.5.31" } } });
  });
});

describe("AgentRuntimeNodeInstalls: install a missing agent runtime (DS-009)", () => {
  it("installs the newest version when installs are allowed", async () => {
    const { installs, state, strategyOf, run } = await open({ newest: { dsh: "0.3.0-rc.1" } });
    await installs.reconcile();
    const operation = installs.startInstall(strategyOf("dsh"));
    expect(operation?.command).toBe("install dsh");
    expect(await operation!.finished).toEqual({ result: "installed", version: "0.3.0-rc.1" });
    expect(await run("dsh")).toBe("0.3.0-rc.1");
    expect(state().runtimes).toEqual({ dsh: { active: { source: "store", version: "0.3.0-rc.1" } } });
  });

  it("installs nothing on a temporary computer or with automatic updates off", async () => {
    const { installs, strategyOf, settings } = await open({ newest: { dsh: "0.3.0-rc.1" } });
    settings.temporary = true;
    expect(installs.startInstall(strategyOf("dsh"))).toBeNull();
    settings.temporary = false;
    settings.automatic = false;
    expect(installs.startInstall(strategyOf("dsh"))).toBeNull();
  });

  it("fails with the reason when the newest version cannot be read, and leaves no copy", async () => {
    const { installs, strategyOf, run } = await open();
    const outcome = await installs.startInstall(strategyOf("dsh"))!.finished;
    expect(outcome).toMatchObject({ result: "failed" });
    expect((outcome as { error: string }).error).toContain("Could not read the newest dsh version");
    expect(await run("dsh")).toBeNull();
  });
});

describe("AgentRuntimeNodeInstalls: the private Node pin (C-6)", () => {
  it.each(["dsh", "codex"] as const)("retires %s and its private Node one start after image adoption", async (command) => {
    const server = await open({ images: { [command]: "1.0.0" } });
    await server.installs.reconcile();
    await server.installs.startUpdate(server.strategyOf(command), command, "1.0.0", "1.0.1").finished;
    versionProgram(path.join(server.imageBin, command), command, "1.0.2");
    const { nodeRoot, commandDir } = server.installs.layout;
    await restart(server);
    expect(await server.run(command)).toBe("1.0.2");
    expect(fs.readdirSync(commandDir(command))).toEqual(["1.0.1"]);
    expect(fs.readdirSync(nodeRoot)).toEqual([server.pin.version]);
    await restart(server);
    expect(fs.readdirSync(commandDir(command))).toEqual([]);
    expect(fs.readdirSync(nodeRoot)).toEqual([]);
  });

  it("lets Codex move to a new pin without removing the Node of a replaced dsh", async () => {
    const first = await open({ images: { dsh: "1.0.0", codex: "1.0.0" }, pin: "24.22.3" });
    await first.installs.reconcile();
    for (const command of ["dsh", "codex"] as const) {
      await first.installs.startUpdate(first.strategyOf(command), command, "1.0.0", "1.0.1").finished;
    }
    const second = await harness({ images: { dsh: "1.0.2", codex: "1.0.0" } });
    try {
      fs.cpSync(first.store, second.store, { recursive: true });
      const { nodeRoot } = second.installs.layout;
      await restart(second);
      expect(fs.readdirSync(nodeRoot).sort()).toEqual([first.pin.version, second.pin.version]);
      expect(fs.readFileSync(second.shim("codex"), "utf8")).toContain("/node/24.24.0/bin/node");
      expect(await second.run("codex")).toBe("1.0.1");
      expect(await second.run("dsh")).toBe("1.0.2");
      await restart(second);
      expect(fs.readdirSync(nodeRoot)).toEqual([second.pin.version]);
      expect(await second.run("codex")).toBe("1.0.1");
    } finally {
      second.cleanup();
    }
  });

  it("moves node-runner copies to a new pin at the next start and removes the old Node", async () => {
    const first = await open({ images: { codex: "0.177.4" }, pin: "24.22.3" });
    await first.installs.reconcile();
    await first.installs.startUpdate(first.strategyOf("codex"), "codex", "0.177.4", "0.178.0").finished;
    expect(fs.readdirSync(path.join(first.store, "node"))).toEqual(["24.22.3"]);
    // A server update brings a new pin: the same store, a new tarball.
    const second = await harness({ images: { codex: "0.177.4" } });
    fs.rmSync(second.store, { recursive: true, force: true });
    fs.cpSync(first.store, second.store, { recursive: true });
    const shimBefore = fs.readFileSync(second.shim("codex"), "utf8");
    const next = second.reopen();
    next.open();
    await next.reconcile();
    expect(fs.readdirSync(path.join(second.store, "node"))).toEqual(["24.24.0"]);
    expect(fs.readFileSync(second.shim("codex"), "utf8")).toContain(`'${second.store}/node/24.24.0/bin/node'`);
    expect(shimBefore).toContain("/node/24.22.3/bin/node");
    expect(await second.run("codex")).toBe("0.178.0");
    second.cleanup();
  });

  it("keeps the old Node when the new pin cannot be downloaded; the shims keep using it", async () => {
    const first = await open({ images: { codex: "0.177.4" }, pin: "24.22.3" });
    await first.installs.reconcile();
    await first.installs.startUpdate(first.strategyOf("codex"), "codex", "0.177.4", "0.178.0").finished;
    const second = await harness({ images: { codex: "0.177.4" }, downloadFails: true });
    fs.rmSync(second.store, { recursive: true, force: true });
    fs.cpSync(first.store, second.store, { recursive: true });
    const next = second.reopen();
    next.open();
    await next.reconcile();
    expect(fs.readdirSync(path.join(second.store, "node"))).toEqual(["24.22.3"]);
    expect(fs.readFileSync(second.shim("codex"), "utf8")).toContain("/node/24.22.3/bin/node");
    expect(await second.run("codex")).toBe("0.178.0");
    second.cleanup();
  });

  it("keeps no Node without a node-runner store copy", async () => {
    const { installs, store } = await open({ images: { codex: "0.177.4" } });
    fs.mkdirSync(path.join(store, "node", "24.24.0", "bin"), { recursive: true });
    await installs.reconcile();
    expect(fs.readdirSync(path.join(store, "node"))).toEqual([]);
  });
});
