import { execFile } from "node:child_process";
import path from "node:path";
import type { EvaluationInstanceFolder } from "./evaluation-instance-folder.js";
import type { InstanceProgram } from "./evaluation-instance-process.js";
import { linuxSandbox } from "./linux-sandbox.js";
import { macosSandbox } from "./macos-sandbox.js";
import { sandboxFolders } from "./sandbox-folders.js";

/**
 * The sandbox of an evaluation instance (autobyteus-1050): the instance's server, its agents and everything they start
 * run in the system's own light sandbox, `sandbox-exec` on the Mac and `bwrap` on Linux. A computer that can't make it
 * still starts the instance, and the answer says why.
 */

export type PreparedSandbox =
  | Readonly<{ launcher: string; env: Readonly<Record<string, string>> }>
  | Readonly<{ withoutSandbox: string }>;

const CHECK_MS = 5_000;
const FORMS = { darwin: macosSandbox, linux: linuxSandbox } as const;

/** Starts a shell that does nothing in the sandbox. Answers why that fails, in the system's words, or `null`. */
const refusal = (launcher: string, env: NodeJS.ProcessEnv): Promise<string | null> =>
  new Promise((resolve) => {
    execFile(launcher, ["/bin/sh", "-c", ":"], { env, timeout: CHECK_MS, killSignal: "SIGKILL" },
      (error, _stdout, stderr) => {
        if (!error) resolve(null);
        else if (error.killed) resolve(`The sandbox did not answer within ${CHECK_MS / 1_000} seconds.`);
        else resolve(stderr.trim().split("\n").at(-1) || error.message);
      });
  });

export class EvaluationInstanceSandbox {
  constructor(private readonly dependencies: Readonly<{
    home: string;
    /** This node's data folder. */
    dataFolder: string;
    workspaces: () => Promise<readonly string[]>;
    program: InstanceProgram;
    /** Tests only. */
    platform?: NodeJS.Platform;
  }>) {}

  /** Writes the sandbox's files into the instance's folder and tries them. It never throws. */
  async prepare(input: Readonly<{
    folder: EvaluationInstanceFolder;
    packages: readonly string[];
    env: NodeJS.ProcessEnv;
    /** Programs the instance runs that its environment does not name. */
    programFiles: readonly string[];
  }>): Promise<PreparedSandbox> {
    const system = this.dependencies.platform ?? process.platform;
    if (system !== "darwin" && system !== "linux") return { withoutSandbox: "There is no sandbox for this system." };
    const { folder, env } = input;
    try {
      const folders = sandboxFolders({
        system,
        home: this.dependencies.home,
        dataFolder: this.dependencies.dataFolder,
        temporaryFolder: path.dirname(folder.root),
        workspaces: await this.dependencies.workspaces(),
        packages: input.packages,
        env,
        programFiles: input.programFiles,
        program: this.dependencies.program,
      });
      const additions = FORMS[system]({ folder, folders, env });
      const reason = await refusal(folder.launcher, { ...env, ...additions });
      return reason === null ? { launcher: folder.launcher, env: additions } : { withoutSandbox: reason };
    } catch (error) {
      return { withoutSandbox: error instanceof Error ? error.message : String(error) };
    }
  }
}
