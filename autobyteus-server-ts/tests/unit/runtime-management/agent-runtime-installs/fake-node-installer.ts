import { vi } from "vitest";
import type {
  AgentRuntimeInstaller, RuntimeInstallOperation, RuntimeInstallOutcome,
} from "../../../../src/runtime-management/agent-runtimes/agent-runtime-installer.js";
import type { AgentRuntimeStrategy } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-strategy.js";
import type { AgentRuntimeKind, NewestVersionReading, RuntimeSkippedVersion } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-types.js";
import { deferred, newest } from "../agent-runtimes/agent-runtime-status-fixtures.js";

export type Started = Readonly<{ what: "switchChannel" | "update" | "install"; kind: AgentRuntimeKind; args: unknown[]; settle(outcome: RuntimeInstallOutcome): void; cancel: ReturnType<typeof vi.fn> }>;

/** A node-installs stand-in: each operation settles when the test says so. */
export class FakeNodeInstaller implements AgentRuntimeInstaller {
  readonly started: Started[] = [];
  readonly skipped = new Map<AgentRuntimeKind, RuntimeSkippedVersion>();
  readonly newest = new Map<AgentRuntimeKind, string>();
  readonly readings = new Map<AgentRuntimeKind, NewestVersionReading>();
  installsAllowed = true;
  listener: ((kind: AgentRuntimeKind) => void) | null = null;

  async readNewestVersion(strategy: AgentRuntimeStrategy) {
    const reading = this.readings.get(strategy.runtimeKind);
    if (reading) return reading;
    const version = this.newest.get(strategy.runtimeKind);
    if (!version) throw new Error("offline");
    return newest(version);
  }
  startSwitchChannel(strategy: AgentRuntimeStrategy, ...args: unknown[]) {
    return this.start("switchChannel", strategy, "switch channel", args);
  }

  startUpdate(strategy: AgentRuntimeStrategy, ...args: unknown[]) { return this.start("update", strategy, `install ${strategy.runtimeKind} ${String(args[2])}`, args); }
  startInstall(strategy: AgentRuntimeStrategy) { return this.installsAllowed ? this.start("install", strategy, `install ${strategy.runtimeKind}`, []) : null; }
  skippedVersionOf(kind: AgentRuntimeKind) { return this.skipped.get(kind) ?? null; }
  setCopiesChangedListener(listener: ((kind: AgentRuntimeKind) => void) | null) { this.listener = listener; }

  private start(what: Started["what"], strategy: AgentRuntimeStrategy, command: string, args: unknown[]): RuntimeInstallOperation {
    const done = deferred<RuntimeInstallOutcome>();
    const cancel = vi.fn(() => done.resolve({ result: "failed", error: "Cancelled." }));
    this.started.push({ what, kind: strategy.runtimeKind, args, settle: done.resolve, cancel });
    return { command, latestLine: () => "added 12 packages", cancel, finished: done.promise };
  }
}
