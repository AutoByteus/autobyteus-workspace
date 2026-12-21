import fs from "node:fs";
import path from "node:path";
import { OPERATION_TIMEOUT_MS, RuntimeProcessOperation, type RuntimeProcessResult } from "../agent-runtimes/runtime-process-operation.js";
import { fetchRuntimeSource } from "../agent-runtimes/runtime-source-fetch.js";
import type { AgentRuntimeInstallEntry } from "./agent-runtime-install-catalog.js";
import { nodeExecutable, npmCli } from "./private-node.js";

/** One copy to install: `version` of `entry` into `stagingDir`, with the private Node in `nodeDir` (npm sources). */
export type PackageInstallRequest = Readonly<{
  entry: AgentRuntimeInstallEntry;
  version: string;
  channel: string | null;
  stagingDir: string;
  nodeDir: string | null;
}>;

/**
 * The npm cache of one install, beside its staging folder (CR-002): installs of different commands run at the same
 * time, so none shares or removes another's files. Removed when its install ends; a leftover goes with the command's
 * other staging leftovers at the next start.
 */
export const npmCacheOf = (stagingDir: string): string => `${stagingDir}.npm-cache`;

/** A running install: its progress line, cancel, and its result (never rejects). */
export type PackageInstall = Readonly<{
  latestLine(): string | null;
  cancel(): void;
  finished: Promise<Readonly<{ ok: boolean; output: string }>>;
}>;

export type StartPackageInstall = (request: PackageInstallRequest) => PackageInstall;

export type PackageProcessFactory = (
  argv: readonly string[], options: Readonly<{ timeoutMs: number; processGroup: true; env: NodeJS.ProcessEnv }>,
) => Pick<RuntimeProcessOperation, "latestLine" | "cancel" | "finished">;

/** A failure always has a text: the installer's own output, or what happened. */
const describe = (result: RuntimeProcessResult, label: string): Readonly<{ ok: boolean; output: string }> => {
  if (result.timedOut) return { ok: false, output: `${label} timed out.` };
  const ok = result.exitCode === 0 && !result.cancelled;
  return { ok, output: ok || result.output ? result.output : `${label} exited with code ${String(result.exitCode)}.` };
};

/** Run the vendor installer in a disposable home. Its bin directory must win over the system's. */
const homeEnvironment = (home: string, binDir: string, settings: Record<string, string>): NodeJS.ProcessEnv => {
  const temp = path.join(home, ".tmp");
  fs.mkdirSync(temp, { recursive: true });
  return {
    ...process.env, ...settings, HOME: home, TMPDIR: temp,
    PATH: [path.join(home, binDir), process.env.PATH ?? ""].join(path.delimiter),
  };
};

const keepProgram = (home: string, program: string, destination: string): void => {
  const file = fs.realpathSync(path.join(home, program));
  const root = path.join(fs.realpathSync(path.dirname(home)), path.basename(home));
  if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile()) {
    throw new Error("Installer did not leave a program inside its temporary home.");
  }
  fs.renameSync(file, destination);
  fs.rmSync(home, { recursive: true, force: true });
};

export const createPackageInstaller = (
  createProcess: PackageProcessFactory = (argv, options) => new RuntimeProcessOperation(argv, options),
  fetchScript: (url: string) => Promise<string> = fetchRuntimeSource,
): StartPackageInstall => (request) => {
  const { entry } = request;
  let current: ReturnType<PackageProcessFactory> | null = null;
  let cancelled = false;
  const run = async (): Promise<Readonly<{ ok: boolean; output: string }>> => {
    if (entry.source.kind === "npm") {
      if (!request.nodeDir) return { ok: false, output: "No private Node to install with." };
      const npmCache = npmCacheOf(request.stagingDir);
      const env = {
        ...process.env,
        PATH: [path.join(request.nodeDir, "bin"), process.env.PATH ?? ""].join(path.delimiter),
        npm_config_cache: npmCache,
        npm_config_update_notifier: "false",
      };
      try {
        current = createProcess([
          nodeExecutable(request.nodeDir), npmCli(request.nodeDir), "install", "--prefix", request.stagingDir,
          "--no-fund", "--no-audit", "--loglevel=error", `${entry.source.packageName}@${request.version}`,
        ], { timeoutMs: OPERATION_TIMEOUT_MS, processGroup: true, env });
        if (cancelled) current.cancel();
        return describe(await current.finished, `npm install ${entry.source.packageName}@${request.version}`);
      } finally {
        fs.rmSync(npmCache, { recursive: true, force: true });
      }
    }
    const source = entry.source;
    const channel = source.kind === "homeScript" && request.channel ? source.channels[request.channel] : null;
    const url = source.kind === "script" ? source.url : channel?.installer;
    if (!url) throw new Error(`No installer for ${entry.command} on channel ${request.channel}.`);
    let script: string;
    try {
      script = await fetchScript(url);
    } catch (error) {
      return { ok: false, output: `Could not download ${url}: ${error instanceof Error ? error.message : String(error)}` };
    }
    if (cancelled) return { ok: false, output: "Cancelled." };
    const home = path.join(request.stagingDir, ".home");
    const env = source.kind === "homeScript" ? homeEnvironment(home, source.binDir, source.environment(home)) : process.env;
    const args = channel ? [request.version] : ["--dir", request.stagingDir];
    const scriptFile = `${request.stagingDir}.install.sh`;
    fs.writeFileSync(scriptFile, script, { mode: 0o700 });
    try {
      current = createProcess(["bash", scriptFile, ...args], { timeoutMs: OPERATION_TIMEOUT_MS, processGroup: true, env });
      const result = describe(await current.finished, `${entry.command} install script`);
      if (result.ok && channel) keepProgram(home, channel.program, path.join(request.stagingDir, entry.entry));
      return result;
    } finally {
      fs.rmSync(scriptFile, { force: true });
    }
  };
  const finished = run().catch((error: unknown) => ({ ok: false, output: error instanceof Error ? error.message : String(error) }));
  return {
    latestLine: () => current?.latestLine() ?? null,
    cancel: () => { cancelled = true; current?.cancel(); },
    finished,
  };
};
