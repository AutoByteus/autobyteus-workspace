import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AGENT_RUNTIME_INSTALL_CATALOG, installEntryOfCommand,
} from "../../../../src/runtime-management/agent-runtime-installs/agent-runtime-install-catalog.js";
import { readNodeInstallsState, writeNodeInstallsState } from "../../../../src/runtime-management/agent-runtime-installs/node-installs-state.js";
import { nodeInstallsLayout } from "../../../../src/runtime-management/agent-runtime-installs/node-installs-layout.js";
import { findCommandOnPath, shimText } from "../../../../src/runtime-management/agent-runtime-installs/runtime-shim.js";
import {
  installPrivateNode, nodeDirForShims, nodePlatformKey, PRIVATE_NODE_PIN,
} from "../../../../src/runtime-management/agent-runtime-installs/private-node.js";
import { createPackageInstaller, npmCacheOf } from "../../../../src/runtime-management/agent-runtime-installs/runtime-package-install.js";
import { compareRuntimeVersions } from "../../../../src/runtime-management/agent-runtimes/runtime-version.js";
import { fakeNodeTarball, script } from "./node-installs-fixtures.js";

let folder: string;
beforeEach(() => { folder = fs.mkdtempSync(path.join(os.tmpdir(), "node-installs-files-")); });
afterEach(() => { fs.rmSync(folder, { recursive: true, force: true }); });

describe("state.json (C-2)", () => {
  it("writes exactly { runtimes: { <command>: { active?, previous?, skipped? } } }", () => {
    const file = path.join(folder, "state.json");
    writeNodeInstallsState(file, {
      codex: { active: { source: "store", version: "0.178.0" }, previous: { source: "image", version: "0.177.4" } },
      claude: {},
      dsh: { active: { source: "image", version: "0.2.2" }, skipped: { version: "0.3.0-rc.1", reason: "wentBack" } },
    });
    const written = JSON.parse(fs.readFileSync(file, "utf8"));
    expect(Object.keys(written)).toEqual(["runtimes"]);
    expect(Object.keys(written.runtimes)).toEqual(["codex", "dsh"]);
    expect(Object.keys(written.runtimes.codex)).toEqual(["active", "previous"]);
    expect(Object.keys(written.runtimes.codex.active)).toEqual(["source", "version"]);
    expect(Object.keys(written.runtimes.dsh.skipped)).toEqual(["version", "reason"]);
    expect(fs.statSync(file).mode & 0o777).toBe(0o600);
    expect(readNodeInstallsState(file)).toEqual(written.runtimes);
  });

  it("reads tolerantly: invalid fields read as absent, unknown fields and commands are dropped, a bad file is empty", () => {
    const file = path.join(folder, "state.json");
    fs.writeFileSync(file, JSON.stringify({
      schemaVersion: 7,
      runtimes: {
        codex: { active: { source: "store", version: "0.178.0", path: "/x" }, previous: { source: "disk", version: "1.0.0" }, note: 1 },
        claude: { seenImage: "bad", active: { source: "image", version: "latest" }, skipped: { version: "2.1.350", reason: "bored" } },
        zcode: { active: { source: "store", version: "1.0.0" } },
        dsh: "broken",
      },
    }));
    expect(readNodeInstallsState(file)).toEqual({ codex: { active: { source: "store", version: "0.178.0" } } });
    writeNodeInstallsState(file, readNodeInstallsState(file));
    expect(JSON.parse(fs.readFileSync(file, "utf8"))).toEqual({ runtimes: { codex: { active: { source: "store", version: "0.178.0" } } } });
    fs.writeFileSync(file, "[1,2");
    expect(readNodeInstallsState(file)).toEqual({});
    expect(readNodeInstallsState(path.join(folder, "missing.json"))).toEqual({});
  });
});

describe("shims (C-4)", () => {
  it("quotes paths, exports the switch, and passes the arguments on", async () => {
    const text = shimText(installEntryOfCommand("grok"), { argv: ["/data/it's here/grok-native"], source: "store", version: "1.0.112" });
    expect(text).toBe([
      "#!/bin/sh",
      "# AutoByteus node installs: grok 1.0.112 (store). Rewritten by the node; do not edit.",
      "export GROK_DISABLE_AUTOUPDATER='1'",
      `exec '/data/it'\\''s here/grok-native' "$@"`,
      "",
    ].join("\n"));
    const program = path.join(folder, "it's here", "prog");
    script(program, 'echo "$GROK_DISABLE_AUTOUPDATER:$*"');
    const shim = path.join(folder, "shim");
    fs.writeFileSync(shim, shimText(installEntryOfCommand("grok"), { argv: [program], source: "image", version: null }), { mode: 0o755 });
    const { execFileSync } = await import("node:child_process");
    expect(execFileSync(shim, ["a b", "c"], { encoding: "utf8" })).toBe("1:a b c\n");
  });

  it("without a copy prints that it is not installed and exits 127", async () => {
    const shim = path.join(folder, "dsh");
    fs.writeFileSync(shim, shimText(installEntryOfCommand("dsh"), null), { mode: 0o755 });
    const { spawnSync } = await import("node:child_process");
    const result = spawnSync(shim, ["--version"], { encoding: "utf8" });
    expect(result.status).toBe(127);
    expect(result.stderr).toBe("dsh is not installed on this node yet.\n");
  });

  it("finds an image copy on the start PATH, never the store's own bin", () => {
    const store = path.join(folder, "store-bin");
    const image = path.join(folder, "usr-bin");
    script(path.join(store, "claude"), "exit 0");
    script(path.join(image, "claude"), "exit 0");
    fs.writeFileSync(path.join(image, "codex"), "not executable", { mode: 0o644 });
    const searchPath = [store, "relative/bin", image].join(path.delimiter);
    expect(findCommandOnPath("claude", searchPath, store)).toBe(path.join(image, "claude"));
    expect(findCommandOnPath("codex", searchPath, store)).toBeNull();
  });
});

/** npm engine ranges as the catalog writes them: `>=x.y.z`, `^x.y.z`, joined by `||`. */
const satisfies = (version: string, range: string): boolean => range.split("||").map((part) => part.trim()).some((part) => {
  const full = (value: string) => value.split(".").concat(["0", "0"]).slice(0, 3).join(".");
  if (part.startsWith(">=")) return compareRuntimeVersions(version, full(part.slice(2))) >= 0;
  if (part.startsWith("^")) {
    const low = full(part.slice(1));
    return compareRuntimeVersions(version, low) >= 0 && version.split(".")[0] === low.split(".")[0];
  }
  throw new Error(`Unsupported range ${part}`);
});

describe("the catalog and the private Node pin (C-5, C-6)", () => {
  it("the pin satisfies the Node engine range of every npm entry", () => {
    const npmEntries = AGENT_RUNTIME_INSTALL_CATALOG.filter((entry) => entry.source.kind === "npm");
    expect(npmEntries.map((entry) => entry.command)).toEqual(["codex", "claude", "dsh"]);
    for (const entry of npmEntries) {
      expect(entry.nodeEngine, entry.command).not.toBeNull();
      expect(satisfies(PRIVATE_NODE_PIN.version, entry.nodeEngine!), `${entry.command} ${entry.nodeEngine}`).toBe(true);
    }
    expect(satisfies("24.20.0", "^24.22.3 || >=26.13.1")).toBe(false);
    expect(satisfies("26.13.1", "^24.22.3 || >=26.13.1")).toBe(true);
    expect(Object.keys(PRIVATE_NODE_PIN.sha256).sort()).toEqual(["linux-arm64", "linux-x64"]);
  });

  it("keeps the image on the first Grok installer's URL", () => {
    const { source } = installEntryOfCommand("grok");
    if (source.kind !== "homeScript") throw new Error("Missing Grok installer");
    const dockerfile = fs.readFileSync(new URL("../../../../docker/Dockerfile.monorepo", import.meta.url), "utf8");
    expect(source.firstChannel).toBe("unified");
    expect(dockerfile).toContain("curl -fsSL " + source.channels[source.firstChannel]!.installer);
  });

  it("the image's Node for dsh has the same pin, and dsh's wrapper runs the catalog's entry", () => {
    const dockerfile = fs.readFileSync(new URL("../../../../docker/Dockerfile.monorepo", import.meta.url), "utf8");
    const afterSystemPart = dockerfile.split("# ---- end of the system part (system-level.json) ----")[1] ?? "";
    expect(afterSystemPart).toContain(`ARG AGENT_RUNTIME_NODE_VERSION=${PRIVATE_NODE_PIN.version}\n`);
    expect(afterSystemPart).toContain(`amd64) node_platform=linux-x64; node_sha256=${PRIVATE_NODE_PIN.sha256["linux-x64"]} ;;`);
    expect(afterSystemPart).toContain(`arm64) node_platform=linux-arm64; node_sha256=${PRIVATE_NODE_PIN.sha256["linux-arm64"]} ;;`);
    expect(afterSystemPart).toContain(`\${runtimes}/dsh/${installEntryOfCommand("dsh").entry}`);
  });

  it("names the five commands once, with node runners only for JS entries", () => {
    expect(AGENT_RUNTIME_INSTALL_CATALOG.map((entry) => [entry.command, entry.runner])).toEqual([
      ["codex", "node"], ["claude", "native"], ["agy", "native"], ["grok", "native"], ["dsh", "node"],
    ]);
    // The vendors' self-update switches with the values they document (SR-004): agy reads only `true` (U-05 probe:
    // `1` still starts its updater); Grok counts any non-falsy value; Claude documents `1`.
    expect(Object.fromEntries(AGENT_RUNTIME_INSTALL_CATALOG.map((entry) => [entry.command, entry.selfUpdateSwitch ?? null]))).toEqual({
      codex: null, claude: { name: "DISABLE_AUTOUPDATER", value: "1" }, agy: { name: "AGY_CLI_DISABLE_AUTO_UPDATE", value: "true" },
      grok: { name: "GROK_DISABLE_AUTOUPDATER", value: "1" }, dsh: null,
    });
    expect(nodePlatformKey("linux", "arm64")).toBe("linux-arm64");
    expect(nodePlatformKey("darwin", "arm64")).toBeNull();
  });

  it("refuses a Node tarball whose SHA-256 differs from the pin and leaves nothing behind", async () => {
    const layout = nodeInstallsLayout(path.join(folder, "store"));
    const tarball = await fakeNodeTarball(path.join(folder, "t"), "24.24.0");
    const download = vi.fn(async (_url: string, destination: string) => { fs.copyFileSync(tarball.file, destination); return tarball.sha256; });
    await expect(installPrivateNode({ layout, pin: { version: "24.24.0", sha256: { "linux-x64": "0".repeat(64) } }, platformKey: "linux-x64", download }))
      .rejects.toThrow("Node 24.24.0 did not match its SHA-256.");
    expect(fs.existsSync(layout.nodeDir("24.24.0"))).toBe(false);
    expect(fs.readdirSync(layout.stagingRoot)).toEqual([]);
    await installPrivateNode({ layout, pin: { version: "24.24.0", sha256: { "linux-x64": tarball.sha256 } }, platformKey: "linux-x64", download });
    expect(fs.existsSync(path.join(layout.nodeDir("24.24.0"), "bin", "node"))).toBe(true);
    expect(nodeDirForShims(layout, { version: "26.0.0", sha256: {} })).toBe(layout.nodeDir("24.24.0"));
    await expect(installPrivateNode({ layout, pin: { version: "26.0.0", sha256: {} }, platformKey: null, download }))
      .rejects.toThrow("This node has no private Node for its platform.");
  });
});

describe("package installs (RuntimePackageInstall)", () => {
  it("runs npm with the private Node into staging, its own cache beside staging and the Node first on PATH", async () => {
    const staging = path.join(folder, "claude-1");
    const calls: { argv: readonly string[]; env: NodeJS.ProcessEnv }[] = [];
    const start = createPackageInstaller((argv, options) => {
      calls.push({ argv, env: options.env });
      fs.mkdirSync(options.env.npm_config_cache!, { recursive: true });
      fs.writeFileSync(path.join(options.env.npm_config_cache!, "index"), "cached");
      return { latestLine: () => "added 2 packages", cancel: () => undefined, finished: Promise.resolve({ exitCode: 0, output: "", cancelled: false, timedOut: false }) };
    });
    const install = start({ entry: installEntryOfCommand("claude"), version: "1.0.112", channel: null, stagingDir: staging, nodeDir: "/n/24.24.0" });
    expect(await install.finished).toEqual({ ok: true, output: "" });
    expect(calls[0]!.argv).toEqual([
      "/n/24.24.0/bin/node", "/n/24.24.0/lib/node_modules/npm/bin/npm-cli.js", "install", "--prefix", staging,
      "--no-fund", "--no-audit", "--loglevel=error", "@anthropic-ai/claude-code@1.0.112",
    ]);
    expect(calls[0]!.env).toMatchObject({
      npm_config_cache: `${staging}.npm-cache`, GROK_HOME: `${staging}/.claude-home`, npm_config_ignore_scripts: "false",
    });
    expect(npmCacheOf(staging)).toBe(`${staging}.npm-cache`);
    expect(calls[0]!.env.PATH!.startsWith("/n/24.24.0/bin")).toBe(true);
    expect(install.latestLine()).toBe("added 2 packages");
    expect(fs.existsSync(npmCacheOf(staging))).toBe(false);
  });

  it("removes its own npm cache when npm fails, and only its own (CR-002)", async () => {
    const staging = path.join(folder, "codex-1");
    const other = npmCacheOf(path.join(folder, "claude-2"));
    fs.mkdirSync(other, { recursive: true });
    const start = createPackageInstaller((_argv, options) => {
      fs.mkdirSync(options.env.npm_config_cache!, { recursive: true });
      return { latestLine: () => null, cancel: () => undefined, finished: Promise.resolve({ exitCode: 1, output: "npm error", cancelled: false, timedOut: false }) };
    });
    const result = await start({ entry: installEntryOfCommand("codex"), version: "0.178.0", channel: null, stagingDir: staging, nodeDir: "/n/24.24.0" }).finished;
    expect(result).toEqual({ ok: false, output: "npm error" });
    expect(fs.existsSync(npmCacheOf(staging))).toBe(false);
    expect(fs.existsSync(other)).toBe(true);
  });

  it("runs the vendor script with --dir and reports its failure output", async () => {
    const staging = path.join(folder, "agy-1");
    const calls: (readonly string[])[] = [];
    const start = createPackageInstaller((argv) => {
      calls.push(argv);
      expect(fs.readFileSync(argv[1]!, "utf8")).toBe("#!/bin/bash\necho hi\n");
      return { latestLine: () => null, cancel: () => undefined, finished: Promise.resolve({ exitCode: 1, output: "Fatal: Unsupported", cancelled: false, timedOut: false }) };
    }, async () => "#!/bin/bash\necho hi\n");
    const result = await start({ entry: installEntryOfCommand("agy"), version: "1.5.31", channel: null, stagingDir: staging, nodeDir: null }).finished;
    expect(result).toEqual({ ok: false, output: "Fatal: Unsupported" });
    expect(calls[0]!.slice(0, 1).concat(calls[0]!.slice(2))).toEqual(["bash", "--dir", staging]);
    expect(fs.existsSync(calls[0]![1]!)).toBe(false);
  });
});
