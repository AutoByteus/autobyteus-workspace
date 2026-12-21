import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { create } from "tar";
import { vi } from "vitest";
import { AgentRuntimeNodeInstalls } from "../../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.js";
import { installEntryOfCommand, type NodeInstallCommand } from "../../../../src/runtime-management/agent-runtime-installs/agent-runtime-install-catalog.js";
import type { PackageInstallRequest, StartPackageInstall } from "../../../../src/runtime-management/agent-runtime-installs/runtime-package-install.js";
import type { AgentRuntimeStrategy } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-strategy.js";
import { readRuntimeVersion } from "../../../../src/runtime-management/agent-runtimes/runtime-version.js";

/**
 * Node installs over a temporary store with fake programs: image copies are shell scripts on a fake start PATH, a
 * package install writes a shell script that prints its version, and the private Node is a fake tarball whose `node`
 * runs its program with `sh`. Nothing is downloaded and no real agent runtime runs.
 */
export const PIN = { version: "24.24.0", sha256: {} as Record<string, string> };

export const script = (file: string, body: string): void => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
};

/** A program that prints `<command> <version>` for `--version`. */
export const versionProgram = (file: string, command: string, version: string): void =>
  script(file, `if [ "$1" = "--version" ]; then echo "${command} ${version}"; exit 0; fi\necho "ran ${command} ${version} $*"`);

export const fakeNodeTarball = async (folder: string, version: string): Promise<Readonly<{ file: string; sha256: string }>> => {
  const name = `node-v${version}-linux-x64`;
  script(path.join(folder, name, "bin", "node"), 'exec /bin/sh "$@"');
  fs.mkdirSync(path.join(folder, name, "lib", "node_modules", "npm", "bin"), { recursive: true });
  const file = path.join(folder, `${name}.tar.gz`);
  await create({ gzip: true, file, cwd: folder }, [name]);
  return { file, sha256: createHash("sha256").update(fs.readFileSync(file)).digest("hex") };
};

export type Harness = Awaited<ReturnType<typeof harness>>;

export const harness = async (input: Readonly<{
  images?: Partial<Record<NodeInstallCommand, string>>;
  newest?: Partial<Record<NodeInstallCommand, string>>;
  /** What a package install of a version writes: the printed version (default: the requested one), or a failure. */
  installs?: (request: PackageInstallRequest) => Readonly<{ prints?: string; fail?: string; throws?: string }>;
  /** Replaces the fake package install (e.g. the real installer over a fake npm process). */
  packageInstaller?: StartPackageInstall;
  automatic?: boolean;
  temporary?: boolean;
  /** Breaks the download of the private Node. */
  downloadFails?: boolean;
  pin?: string;
}> = {}) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "node-installs-"));
  const imageBin = path.join(root, "image-bin");
  fs.mkdirSync(imageBin);
  /** Stands in for the machine's system folders (`/usr/bin`, `/bin`): empty, so no agent runtime of the machine is found. */
  const systemBin = path.join(root, "system-bin");
  fs.mkdirSync(systemBin);
  for (const [command, version] of Object.entries(input.images ?? {})) versionProgram(path.join(imageBin, command), command, version!);
  const tarballs = path.join(root, "tarballs");
  const tarball = await fakeNodeTarball(tarballs, input.pin ?? PIN.version);
  const pin = { version: input.pin ?? PIN.version, sha256: { "linux-x64": tarball.sha256 } };
  const downloads: string[] = [];
  const packageInstalls: PackageInstallRequest[] = [];
  const announced: string[] = [];
  const settings = { automatic: input.automatic ?? true, temporary: input.temporary ?? false };
  const newest = { ...input.newest };
  const feeds: { unified: string | null } = { unified: "2.0.25" };
  const fetchText = vi.fn(async (url: string) => {
    if (url === "https://x.ai/cli/stable" && newest.grok) return newest.grok;
    if (url === "https://x.ai/cli/unified/latest" && feeds.unified) return feeds.unified;
    const command = url.includes("registry.npmjs.org")
      ? (["codex", "claude", "dsh"] as const).find((name) => {
        const source = installEntryOfCommand(name).source;
        return source.kind === "npm" && url.includes(source.packageName);
      })
      : "agy";
    const version = command ? newest[command] : undefined;
    if (!version) throw new Error(`offline: ${url}`);
    return JSON.stringify({ version });
  });
  const reopen = () => new AgentRuntimeNodeInstalls({
    storeDir: path.join(root, "data", "agent-runtimes"),
    startPath: [imageBin, systemBin].join(path.delimiter),
    isAutomatic: () => settings.automatic,
    isTemporaryComputer: () => settings.temporary,
    nodePlatformKey: "linux-x64",
    nodePin: pin,
    fetchText,
    agyManifestUrl: "https://manifest.example/agy.json",
    downloadFile: async (url, destination) => {
      downloads.push(url);
      if (input.downloadFails) throw new Error("network down");
      fs.copyFileSync(tarball.file, destination);
      return tarball.sha256;
    },
    startPackageInstall: (request) => {
      packageInstalls.push(request);
      if (input.packageInstaller) return input.packageInstaller(request);
      const plan = input.installs?.(request) ?? {};
      const finished = (async () => {
        if (plan.throws) throw new Error(plan.throws);
        if (plan.fail) return { ok: false, output: plan.fail };
        const program = path.join(request.stagingDir, request.entry.entry);
        versionProgram(program, request.entry.command, plan.prints ?? request.version + (request.channel === "unified" ? " [unified]" : ""));
        return { ok: true, output: "" };
      })();
      return { latestLine: () => "added 1 package", cancel: () => undefined, finished };
    },
  });
  const installs = reopen();
  installs.setCopiesChangedListener((kind) => announced.push(kind));
  const store = path.join(root, "data", "agent-runtimes");
  const shim = (command: NodeInstallCommand) => path.join(store, "bin", command);
  const run = (command: NodeInstallCommand) => readRuntimeVersion(shim(command));
  const state = () => JSON.parse(fs.readFileSync(path.join(store, "state.json"), "utf8")) as Record<string, unknown>;
  const strategyOf = (command: NodeInstallCommand, readVersion?: AgentRuntimeStrategy["readVersion"]): AgentRuntimeStrategy => ({
    runtimeKind: installEntryOfCommand(command).runtimeKind,
    signInRoute: "commandLine",
    installInstructionsUrl: "https://install.example",
    resolveExecutable: () => command,
    readVersion: readVersion ?? ((executable) => readRuntimeVersion(executable)),
    readLatestVersion: async () => { throw new Error("not used by node installs"); },
    readSignIn: async () => ({ state: "signedIn" }),
    readUsageLimits: async () => ({ state: "not_reported" }),
    updateArgv: (executable) => [executable, "update"],
  });
  const cleanup = () => fs.rmSync(root, { recursive: true, force: true });
  return {
    root, store, imageBin, installs, reopen, settings, newest, downloads, packageInstalls, announced, fetchText, feeds,
    shim, run, state, strategyOf, cleanup, pin,
  };
};
