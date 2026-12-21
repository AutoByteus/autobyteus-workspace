import fs from "node:fs";
import type {
  AgentRuntimeInstaller, RuntimeInstallOperation, RuntimeInstallOutcome,
} from "../agent-runtimes/agent-runtime-installer.js";
import type { AgentRuntimeStrategy } from "../agent-runtimes/agent-runtime-strategy.js";
import type { AgentRuntimeKind, NewestVersionReading, RuntimeNewerChannel, RuntimeSkippedVersion } from "../agent-runtimes/agent-runtime-types.js";
import { runRuntimeCommand, SHORT_COMMAND_TIMEOUT_MS } from "../agent-runtimes/runtime-command-runner.js";
import { fetchRuntimeSource } from "../agent-runtimes/runtime-source-fetch.js";
import { compareRuntimeVersions, extractRuntimeVersion } from "../agent-runtimes/runtime-version.js";
import { readNewest, type VersionSource } from "./runtime-newest-version.js";
import {
  AGENT_RUNTIME_INSTALL_CATALOG, installEntryOfCommand, installEntryOfKind, NODE_INSTALL_COMMANDS,
  type AgentRuntimeInstallEntry, type NodeInstallCommand,
} from "./agent-runtime-install-catalog.js";
import {
  listFolders, makeStagingFolder, nodeInstallsLayout, removeFolder, type NodeInstallsLayout,
} from "./node-installs-layout.js";
import {
  commandState, readNodeInstallsState, writeNodeInstallsState, type CommandState, type CopyRef, type NodeInstallsState,
} from "./node-installs-state.js";
import {
  downloadFile, installPrivateNode, nodeDirForShims, nodeExecutable, PRIVATE_NODE_PIN, removeOtherNodes,
  type DownloadFile, type PrivateNodePin,
} from "./private-node.js";
import { createPackageInstaller, type StartPackageInstall } from "./runtime-package-install.js";
import { findCommandOnPath, shimText, writeShim, type ShimTarget } from "./runtime-shim.js";

export type AgentRuntimeNodeInstallsDependencies = Readonly<{
  /** `<data>/agent-runtimes`. */
  storeDir: string;
  /** The `PATH` the server started with, before the store's `bin` was put first: where the image copies are. */
  startPath: string;
  /** Whether agent runtimes update automatically (the owner's switch); installs of missing ones follow it. */
  isAutomatic: () => boolean;
  /** A temporary computer's node installs nothing. */
  isTemporaryComputer: () => boolean;
  /** `linux-x64` / `linux-arm64`; null where no private Node can be installed. */
  nodePlatformKey: string | null;
  nodePin?: PrivateNodePin;
  fetchText?: (url: string) => Promise<string>;
  downloadFile?: DownloadFile;
  startPackageInstall?: StartPackageInstall;
  /** Runs a copy with `--version`; the version it prints, or null. */
  readVersionOf?: (argv: readonly string[]) => Promise<string | null>;
  /** The agy manifest for this node's platform. */
  agyManifestUrl?: string | null;
}>;

type Control = { cancelled: boolean; child: Readonly<{ latestLine(): string | null; cancel(): void }> | null };

const sameCopy = (left: CopyRef | undefined, right: CopyRef | undefined): boolean =>
  left?.source === right?.source && left?.version === right?.version;

const defaultReadVersionOf = async (argv: readonly string[]): Promise<string | null> => {
  const [command, ...args] = argv;
  const result = await runRuntimeCommand(command!, [...args, "--version"], SHORT_COMMAND_TIMEOUT_MS);
  return result.exitCode === 0 ? extractRuntimeVersion(`${result.stdout}\n${result.stderr}`) : null;
};

/**
 * Node installs (an image node): the one owner of `<data>/agent-runtimes/`. Per command it keeps the active copy
 * (image or store) and a skipped version; a shim in `bin/` always runs the active copy. Updates
 * and installs go into `.staging/`, are checked there, switched to and checked again through the shim, and are rolled
 * back and skipped when a check fails (C-10). All work on one command runs in that command's queue.
 */
export class AgentRuntimeNodeInstalls implements AgentRuntimeInstaller {
  readonly layout: NodeInstallsLayout;
  private state: NodeInstallsState = {};
  private readonly imageCopies = new Map<NodeInstallCommand, string>();
  private readonly queues = new Map<NodeInstallCommand, Promise<unknown>>();
  private nodeInstall: Promise<void> | null = null;
  private copiesChanged: ((runtimeKind: AgentRuntimeKind) => void) | null = null;
  private readonly pin: PrivateNodePin;
  private readonly sources: VersionSource;
  private readonly startPackageInstall: StartPackageInstall;
  private readonly readVersionOf: (argv: readonly string[]) => Promise<string | null>;

  constructor(private readonly dependencies: AgentRuntimeNodeInstallsDependencies) {
    this.layout = nodeInstallsLayout(dependencies.storeDir);
    this.pin = dependencies.nodePin ?? PRIVATE_NODE_PIN;
    this.sources = { fetchText: dependencies.fetchText ?? fetchRuntimeSource, agyManifestUrl: dependencies.agyManifestUrl };
    this.startPackageInstall = dependencies.startPackageInstall ?? createPackageInstaller();
    this.readVersionOf = dependencies.readVersionOf ?? defaultReadVersionOf;
  }

  /**
   * DS-001, synchronous file work only: reads the state, finds the image copies on the start `PATH` and writes the
   * five shims, so every agent runtime started afterwards runs its active copy. No version is read here.
   */
  open(): void {
    fs.mkdirSync(this.layout.binDir, { recursive: true });
    this.state = readNodeInstallsState(this.layout.stateFile);
    for (const { command } of AGENT_RUNTIME_INSTALL_CATALOG) {
      const image = findCommandOnPath(command, this.dependencies.startPath, this.layout.binDir);
      if (image) this.imageCopies.set(command, image);
    }
    for (const { command } of AGENT_RUNTIME_INSTALL_CATALOG) {
      const usable = this.usableActive(command);
      this.writeShimOf(command, usable ?? (this.imageCopies.has(command) ? { source: "image", version: "" } : undefined));
    }
  }

  /**
   * DS-002, in the background after start, one command at a time in its queue: fresh image references, a newer image
   * copy over a store copy, a missing store folder, then pruning and the private Node pin. Each switch is told to the
   * copies-changed listener (DS-008). It installs no agent runtime.
   */
  async reconcile(): Promise<void> {
    for (const { command } of AGENT_RUNTIME_INSTALL_CATALOG) {
      await this.enqueue(command, () => this.reconcileCommand(command)).catch((error: unknown) => {
        console.warn(`AGENT_RUNTIME_NODE_INSTALLS_RECONCILE_FAILED:${command}`, error);
      });
    }
    await this.applyNodePin().catch((error: unknown) => console.warn("AGENT_RUNTIME_PRIVATE_NODE_FAILED", error));
  }

  readNewestVersion(strategy: AgentRuntimeStrategy): Promise<NewestVersionReading> {
    const entry = installEntryOfKind(strategy.runtimeKind);
    return readNewest(entry, this.sources, this.layout.shim(entry.command), true);
  }

  startSwitchChannel(
    strategy: AgentRuntimeStrategy, _executable: string, _fromVersion: string, offer: RuntimeNewerChannel,
  ): RuntimeInstallOperation {
    const entry = installEntryOfKind(strategy.runtimeKind);
    return this.operation(entry.command, `install ${entry.command} ${offer.version}`, (control) =>
      this.installVersion(entry, strategy, offer.version, offer.channel, control));
  }

  startUpdate(strategy: AgentRuntimeStrategy, _executable: string, _fromVersion: string, toVersion: string): RuntimeInstallOperation {
    const entry = installEntryOfKind(strategy.runtimeKind);
    return this.operation(entry.command, `install ${entry.command} ${toVersion}`, async (control) => {
      const active = this.stateOf(entry.command).active;
      // A newer image may have changed the active channel since the row's check.
      const target = entry.source.kind === "homeScript" || (active && compareRuntimeVersions(toVersion, active.version) <= 0)
        ? await readNewest(entry, this.sources, this.layout.shim(entry.command))
        : { version: toVersion, channel: null };
      if (active && compareRuntimeVersions(target.version, active.version) <= 0) {
        return { result: "failed", error: `${entry.command} ${active.version} is already the newest version.` };
      }
      return this.skipReason(entry.command, target.version)
        ?? this.installVersion(entry, strategy, target.version, target.channel, control);
    });
  }

  startInstall(strategy: AgentRuntimeStrategy): RuntimeInstallOperation | null {
    if (this.dependencies.isTemporaryComputer() || !this.dependencies.isAutomatic()) return null;
    const entry = installEntryOfKind(strategy.runtimeKind);
    return this.operation(entry.command, `install ${entry.command}`, async (control) => {
      let newest: NewestVersionReading;
      try {
        newest = await readNewest(entry, this.sources, null);
      } catch (error) {
        return { result: "failed", error: `Could not read the newest ${entry.command} version: ${error instanceof Error ? error.message : String(error)}` };
      }
      return this.skipReason(entry.command, newest.version)
        ?? this.installVersion(entry, strategy, newest.version, newest.channel, control);
    });
  }

  skippedVersionOf(runtimeKind: AgentRuntimeKind): RuntimeSkippedVersion | null {
    return this.stateOf(installEntryOfKind(runtimeKind).command).skipped ?? null;
  }

  setCopiesChangedListener(listener: ((runtimeKind: AgentRuntimeKind) => void) | null): void {
    this.copiesChanged = listener;
  }

  private skipReason(command: NodeInstallCommand, version: string): RuntimeInstallOutcome | null {
    const { skipped } = this.stateOf(command);
    if (skipped?.version !== version) return null;
    return { result: "failed", error: `Version ${version} was skipped on this node: it did not start.` };
  }

  /** One verified install; only an explicit channel switch may retry a skipped version. */
  private async installVersion(
    entry: AgentRuntimeInstallEntry, strategy: AgentRuntimeStrategy, version: string, channel: string | null, control: Control,
  ): Promise<RuntimeInstallOutcome> {
    const before = this.stateOf(entry.command);
    this.prune(entry.command, before.active);
    const kept = before.active ? `${before.active.version} stays in use` : "nothing was installed";
    const installed = await this.installIntoStaging(entry, version, channel, control);
    if (!installed.ok) return { result: "failed", error: installed.error };
    const staging = installed.stagingDir;
    try {
      const copyVersion = installed.version;
      if (copyVersion === null) {
        this.setSkipped(entry.command, { version });
        return { result: "failed", error: `${entry.command} ${version} did not start on this node; ${kept}.` };
      }
      const folder = this.layout.versionDir(entry.command, copyVersion);
      fs.mkdirSync(this.layout.commandDir(entry.command), { recursive: true });
      removeFolder(folder);
      fs.renameSync(staging, folder);
      const copy: CopyRef = { source: "store", version: copyVersion };
      const keepSkip = before.skipped && compareRuntimeVersions(copyVersion, before.skipped.version) < 0 ? before.skipped : undefined;
      this.switchTo(entry.command, commandState({ active: copy, skipped: keepSkip }));
      const read = await strategy.readVersion(this.layout.shim(entry.command)).catch(() => null);
      if (read !== copyVersion) {
        this.switchTo(entry.command, commandState({ ...before, skipped: { version: copyVersion } }));
        removeFolder(folder);
        const back = before.active ? `${before.active.version} is in use again` : "nothing is installed";
        return { result: "failed", error: `${entry.command} ${copyVersion} did not start on this node; ${back}.` };
      }
      return { result: "installed", version: copyVersion };
    } finally {
      removeFolder(staging); // Gone already once renamed into its version folder.
    }
  }

  /**
   * Steps 1–3: the private Node for npm, the package into a new staging folder, and the pre-switch check (the staging
   * copy runs and reports the version; a --dir script installs its own newest, which must not be older).
   */
  private async installIntoStaging(
    entry: AgentRuntimeInstallEntry, version: string, channel: string | null, control: Control,
  ): Promise<Readonly<{ ok: true; stagingDir: string; version: string | null }> | Readonly<{ ok: false; error: string }>> {
    let nodeDir: string | null = null;
    if (entry.source.kind === "npm") {
      try {
        await this.ensureNode();
        nodeDir = this.layout.nodeDir(this.pin.version);
      } catch (error) {
        return { ok: false, error: `Could not install the private Node: ${error instanceof Error ? error.message : String(error)}` };
      }
    }
    if (control.cancelled) return { ok: false, error: "Cancelled." };
    const stagingDir = makeStagingFolder(this.layout, entry.command);
    let handedOn = false;
    try {
      const install = this.startPackageInstall({ entry, version, channel, stagingDir, nodeDir });
      control.child = install;
      if (control.cancelled) install.cancel();
      const result = await install.finished;
      control.child = null;
      if (!result.ok || control.cancelled) return { ok: false, error: control.cancelled ? "Cancelled." : result.output };
      const read = await this.readVersionOf(this.runArgv(entry, stagingDir, nodeDir ?? nodeDirForShims(this.layout, this.pin)));
      const accepted = read !== null && (entry.source.kind === "script"
        ? compareRuntimeVersions(read, version) >= 0
        : read === version);
      handedOn = true;
      return { ok: true, stagingDir, version: accepted ? read : null };
    } finally {
      control.child = null;
      if (!handedOn) removeFolder(stagingDir);
    }
  }

  private async reconcileCommand(command: NodeInstallCommand): Promise<void> {
    removeStaging(this.layout, command);
    const before = this.stateOf(command);
    const imagePath = this.imageCopies.get(command);
    const imageVersion = imagePath ? await this.readVersionOf([imagePath]) : null;
    const usable = this.usableActive(command);
    let active = usable;
    if (imageVersion && (usable?.source !== "store" || compareRuntimeVersions(imageVersion, usable.version) > 0)) {
      active = { source: "image", version: imageVersion };
    }
    const skipped = before.skipped && active && compareRuntimeVersions(before.skipped.version, active.version) <= 0
      ? undefined : before.skipped;
    this.switchTo(command, commandState({ active, skipped }));
    // An agent may have started on the store copy between open and this image check.
    this.prune(command, usable);
    if (before.active && !sameCopy(before.active, active)) this.announce(command);
  }

  /** Move active Node shims to the pin. A replaced program may still run its original Node. */
  private async applyNodePin(): Promise<void> {
    const entries = AGENT_RUNTIME_INSTALL_CATALOG.filter(({ runner }) => runner === "node");
    const needsPin = entries.some(({ command }) => this.stateOf(command).active?.source === "store");
    if (needsPin) {
      await this.ensureNode();
      for (const { command } of entries) {
        await this.enqueue(command, async () => this.writeShimOf(command, this.usableActive(command)));
      }
    }
    for (const { command } of entries) {
      const active = this.stateOf(command).active;
      const inUse = active?.source === "store" ? active.version : undefined;
      if (listFolders(this.layout.commandDir(command)).some((version) => version !== inUse)) return;
    }
    removeOtherNodes(this.layout, new Set(needsPin ? [this.pin.version] : []));
  }

  private ensureNode(): Promise<void> {
    this.nodeInstall ??= installPrivateNode({
      layout: this.layout, pin: this.pin, platformKey: this.dependencies.nodePlatformKey,
      download: this.dependencies.downloadFile ?? downloadFile,
    }).finally(() => { this.nodeInstall = null; });
    return this.nodeInstall;
  }

  /** Writes the command's state and its shim together; the shim always runs the state's active copy. */
  private switchTo(command: NodeInstallCommand, next: CommandState): void {
    this.state = { ...this.state, [command]: next };
    writeNodeInstallsState(this.layout.stateFile, this.state);
    this.writeShimOf(command, next.active);
  }

  private setSkipped(command: NodeInstallCommand, skipped: CommandState["skipped"]): void {
    this.state = { ...this.state, [command]: commandState({ ...this.stateOf(command), skipped }) };
    writeNodeInstallsState(this.layout.stateFile, this.state);
  }

  private writeShimOf(command: NodeInstallCommand, copy: CopyRef | undefined): void {
    const entry = installEntryOfCommand(command);
    let target: ShimTarget | null = null;
    if (copy?.source === "image") {
      const image = this.imageCopies.get(command);
      if (image) target = { argv: [image], source: "image", version: copy.version || null };
    } else if (copy?.source === "store") {
      target = {
        argv: this.runArgv(entry, this.layout.versionDir(command, copy.version), nodeDirForShims(this.layout, this.pin)),
        source: "store",
        version: copy.version,
      };
    }
    writeShim(this.layout.shim(command), shimText(entry, target));
  }

  private runArgv(entry: AgentRuntimeInstallEntry, copyDir: string, nodeDir: string): string[] {
    const program = `${copyDir}/${entry.entry}`;
    return entry.runner === "node" ? [nodeExecutable(nodeDir), program] : [program];
  }

  /** Keep only the folder an agent could already be running from. */
  private prune(command: NodeInstallCommand, running: CopyRef | undefined): void {
    for (const version of listFolders(this.layout.commandDir(command))) {
      if (running?.source !== "store" || running.version !== version) {
        removeFolder(this.layout.versionDir(command, version));
      }
    }
  }

  private copyExists(command: NodeInstallCommand, ref: CopyRef): boolean {
    if (ref.source === "image") return this.imageCopies.has(command);
    return fs.existsSync(`${this.layout.versionDir(command, ref.version)}/${installEntryOfCommand(command).entry}`);
  }

  private usableActive(command: NodeInstallCommand): CopyRef | undefined {
    const active = this.stateOf(command).active;
    return active && this.copyExists(command, active) ? active : undefined;
  }

  private stateOf(command: NodeInstallCommand): CommandState {
    return this.state[command] ?? {};
  }

  private announce(command: NodeInstallCommand): void {
    try {
      this.copiesChanged?.(installEntryOfCommand(command).runtimeKind);
    } catch (error) {
      console.warn("AGENT_RUNTIME_COPIES_CHANGED_LISTENER_FAILED", error);
    }
  }

  private enqueue<T>(command: NodeInstallCommand, task: () => Promise<T>): Promise<T> {
    const run = (this.queues.get(command) ?? Promise.resolve()).then(task);
    this.queues.set(command, run.catch(() => undefined));
    return run;
  }

  /** One operation in the command's queue: its label, progress and cancel now; its verified outcome when done. */
  private operation(
    command: NodeInstallCommand, label: string, work: (control: Control) => Promise<RuntimeInstallOutcome>,
  ): RuntimeInstallOperation {
    const control: Control = { cancelled: false, child: null };
    const finished = this.enqueue(command, () => work(control)).catch((error: unknown): RuntimeInstallOutcome => ({
      result: "failed", error: error instanceof Error ? error.message : String(error),
    }));
    return {
      command: label,
      latestLine: () => control.child?.latestLine() ?? null,
      cancel: () => { control.cancelled = true; control.child?.cancel(); },
      finished,
    };
  }
}

/** Leftovers of the command's interrupted installs. */
const removeStaging = (layout: NodeInstallsLayout, command: NodeInstallCommand): void => {
  for (const name of listFolders(layout.stagingRoot)) if (name.startsWith(`${command}-`)) removeFolder(`${layout.stagingRoot}/${name}`);
  try {
    for (const name of fs.readdirSync(layout.stagingRoot)) {
      if (name.startsWith(`${command}-`) && name.endsWith(".install.sh")) fs.rmSync(`${layout.stagingRoot}/${name}`, { force: true });
    }
  } catch {
    // No staging folder.
  }
};
