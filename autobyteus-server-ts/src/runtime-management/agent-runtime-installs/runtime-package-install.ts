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
  argv: readonly string[], options: Readonly<{ timeoutMs: number; env: NodeJS.ProcessEnv }>,
) => Pick<RuntimeProcessOperation, "latestLine" | "cancel" | "finished">;

/** A failure always has a text: the installer's own output, or what happened. */
const describe = (result: RuntimeProcessResult, label: string): Readonly<{ ok: boolean; output: string }> => {
  const ok = result.exitCode === 0 && !result.cancelled;
  return {
    ok,
    output: ok || result.output ? result.output
      : result.timedOut ? `${label} timed out.` : `${label} exited with code ${String(result.exitCode)}.`,
  };
};

/**
 * The exact install command per source kind: `npm install --prefix <staging> <package>@<version>` with the private
 * Node's npm (its own cache beside the staging folder, the Node first on `PATH` for install scripts, `GROK_HOME` in staging), or the
 * vendor's script with `--dir <staging>` (it installs its newest version).
 */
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
        ...entry.installEnvironment,
        PATH: [path.join(request.nodeDir, "bin"), process.env.PATH ?? ""].join(path.delimiter),
        npm_config_cache: npmCache,
        npm_config_update_notifier: "false",
        GROK_HOME: path.join(request.stagingDir, ".grok-home"),
      };
      try {
        current = createProcess([
          nodeExecutable(request.nodeDir), npmCli(request.nodeDir), "install", "--prefix", request.stagingDir,
          "--no-fund", "--no-audit", "--loglevel=error", `${entry.source.packageName}@${request.version}`,
        ], { timeoutMs: OPERATION_TIMEOUT_MS, env });
        if (cancelled) current.cancel();
        return describe(await current.finished, `npm install ${entry.source.packageName}@${request.version}`);
      } finally {
        fs.rmSync(path.join(request.stagingDir, ".grok-home"), { recursive: true, force: true });
        fs.rmSync(npmCache, { recursive: true, force: true });
      }
    }
    let script: string;
    try {
      script = await fetchScript(entry.source.url);
    } catch (error) {
      return { ok: false, output: `Could not download ${entry.source.url}: ${error instanceof Error ? error.message : String(error)}` };
    }
    if (cancelled) return { ok: false, output: "Cancelled." };
    const scriptFile = `${request.stagingDir}.install.sh`;
    fs.writeFileSync(scriptFile, script, { mode: 0o700 });
    try {
      current = createProcess(["bash", scriptFile, "--dir", request.stagingDir], { timeoutMs: OPERATION_TIMEOUT_MS, env: process.env });
      if (cancelled) current.cancel();
      return describe(await current.finished, `${entry.command} install script`);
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
