import fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Where the process tools are (macOS first, then Linux). The liveness check calls them by absolute path, so a minimal
 * `env -i` PATH (without `/usr/sbin`, where macOS keeps `lsof`) cannot turn "the tool did not run" into "no process"
 * (autobyteus-685 E2-2, 661 FU-11).
 */
export const PROCESS_TOOL_CANDIDATES = Object.freeze({
  pgrep: ["/usr/bin/pgrep", "/bin/pgrep"],
  lsof: ["/usr/sbin/lsof", "/usr/bin/lsof", "/bin/lsof"],
});

export type ProcessToolCandidates = Readonly<{ pgrep: readonly string[]; lsof: readonly string[] }>;

type ExecFailure = Readonly<{ code?: number | string; stdout?: string; message?: string }>;

const toolPath = (name: keyof ProcessToolCandidates, candidates: ProcessToolCandidates): string => {
  const found = candidates[name].find((candidate) => fs.existsSync(candidate));
  if (!found) throw new Error(`The process liveness check needs \`${name}\`, which is not at ${candidates[name].join(" or ")}.`);
  return found;
};

/**
 * The working folders of the live processes whose command line matches `pattern` (`pgrep -f`, then `lsof` for their cwd).
 * "No process" only when `pgrep` says so (exit 1). `lsof` exit 1 means some of the processes ended in between; the rest
 * are listed. A missing tool or any other failure throws, naming the tool: it is never read as "no process".
 */
export const liveProcessCwds = async (pattern: string, candidates: ProcessToolCandidates = PROCESS_TOOL_CANDIDATES): Promise<string[]> => {
  const pgrep = toolPath("pgrep", candidates);
  const lsof = toolPath("lsof", candidates);
  const listed = await execFileAsync(pgrep, ["-f", pattern]).catch((error: ExecFailure) => {
    if (error.code === 1) return { stdout: "" };
    throw new Error(`\`pgrep\` (${pgrep}) failed (${error.code ?? error.message}); the process liveness check cannot read the processes.`);
  });
  const pids = listed.stdout.trim().split("\n").filter(Boolean);
  if (pids.length === 0) return [];
  const { stdout } = await execFileAsync(lsof, ["-a", "-d", "cwd", "-p", pids.join(","), "-Fn"]).catch((error: ExecFailure) => {
    if (error.code === 1) return { stdout: error.stdout ?? "" };
    throw new Error(`\`lsof\` (${lsof}) failed (${error.code ?? error.message}); the process liveness check cannot read the processes' folders.`);
  });
  return stdout.split("\n").filter((line) => line.startsWith("n")).map((line) => line.slice(1));
};
