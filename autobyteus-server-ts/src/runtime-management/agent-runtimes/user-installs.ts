import path from "node:path";
import type { AgentRuntimeInstaller, RuntimeInstallOperation, RuntimeInstallOutcome } from "./agent-runtime-installer.js";
import type { AgentRuntimeStrategy } from "./agent-runtime-strategy.js";
import type { NewestVersionReading, RuntimeNewerChannel } from "./agent-runtime-types.js";
import { OPERATION_TIMEOUT_MS, RuntimeProcessOperation } from "./runtime-process-operation.js";
import { compareRuntimeVersions } from "./runtime-version.js";

export type CreateRuntimeProcess = (argv: readonly string[], options: Readonly<{ timeoutMs: number }>) => RuntimeProcessOperation;

const commandLabel = (argv: readonly string[]): string =>
  [path.basename(argv[0] ?? ""), ...argv.slice(1)].join(" ");

/**
 * The user's own installs (a Mac or Linux desktop): each runtime updates with its vendor's own command and the newest
 * version comes from the vendor's own source. Nothing is installed, kept or skipped here.
 */
export class UserInstalls implements AgentRuntimeInstaller {
  constructor(
    private readonly createProcess: CreateRuntimeProcess = (argv, options) => new RuntimeProcessOperation(argv, options),
  ) {}

  readNewestVersion(strategy: AgentRuntimeStrategy, executable: string): Promise<NewestVersionReading> {
    return strategy.readLatestVersion(executable);
  }

  startUpdate(strategy: AgentRuntimeStrategy, executable: string, fromVersion: string): RuntimeInstallOperation {
    return this.runVendorCommand(strategy, executable, fromVersion, strategy.updateArgv(executable));
  }

  startSwitchChannel(
    strategy: AgentRuntimeStrategy, executable: string, fromVersion: string, newerChannel: RuntimeNewerChannel,
  ): RuntimeInstallOperation {
    if (!newerChannel.switchArgv) throw new Error("This switch has no command.");
    return this.runVendorCommand(strategy, executable, fromVersion, newerChannel.switchArgv);
  }

  /** Installed only when the vendor command exits 0 and a newer version than `fromVersion` then runs. */
  private runVendorCommand(
    strategy: AgentRuntimeStrategy, executable: string, fromVersion: string, argv: readonly string[],
  ): RuntimeInstallOperation {
    const command = commandLabel(argv);
    const process = this.createProcess(argv, { timeoutMs: OPERATION_TIMEOUT_MS });
    const finished = process.finished.then(async (result): Promise<RuntimeInstallOutcome> => {
      const version = await strategy.readVersion(executable).catch(() => null);
      if (result.exitCode === 0 && version && compareRuntimeVersions(version, fromVersion) > 0) {
        return { result: "installed", version };
      }
      // A failure, or exit 0 without a newer version (e.g. a Homebrew install's "Claude is up to date!").
      return { result: "failed", error: result.output || `${command} exited with code ${String(result.exitCode)}.` };
    });
    return { command, latestLine: () => process.latestLine(), cancel: () => process.cancel(), finished };
  }

  startInstall(): null {
    return null;
  }

  startUsePrevious(): never {
    throw new Error("User installs keep no previous version.");
  }

  copiesOf(): null {
    return null;
  }

  setCopiesChangedListener(): void {}
}
