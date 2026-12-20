import fs from "node:fs";
import type {
  AgentRuntimeInstaller, RuntimeCopies, RuntimeInstallOperation, RuntimeInstallOutcome,
} from "../agent-runtimes/agent-runtime-installer.js";
import type { AgentRuntimeStrategy } from "../agent-runtimes/agent-runtime-strategy.js";
import type { AgentRuntimeKind, NewestVersionReading } from "../agent-runtimes/agent-runtime-types.js";
import { runRuntimeCommand, SHORT_COMMAND_TIMEOUT_MS } from "../agent-runtimes/runtime-command-runner.js";
import { fetchRuntimeSource } from "../agent-runtimes/runtime-source-fetch.js";
import { compareRuntimeVersions, extractRuntimeVersion } from "../agent-runtimes/runtime-version.js";
import { antigravityManifestUrl } from "../agent-runtimes/strategies/antigravity-agent-runtime-strategy.js";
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

const versionOf = (ref: CopyRef | undefined): string => ref?.version ?? "nothing";

const sameCopy = (left: CopyRef | undefined, right: CopyRef | undefined): boolean =>
  left?.source === right?.source && left?.version === right?.version;

const defaultReadVersionOf = async (argv: readonly string[]): Promise<string | null> => {
  const [command, ...args] = argv;
  const result = await runRuntimeCommand(command!, [...args, "--version"], SHORT_COMMAND_TIMEOUT_MS);
  return result.exitCode === 0 ? extractRuntimeVersion(`${result.stdout}\n${result.stderr}`) : null;
};

/**
 * Node installs (an image node): the one owner of `<data>/agent-runtimes/`. Per command it keeps the active copy
 * (image or store), one previous copy and a skipped version; a shim in `bin/` always runs the active copy. Updates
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
  private readonly fetchText: (url: string) => Promise<string>;
  private readonly startPackageInstall: StartPackageInstall;
  private readonly readVersionOf: (argv: readonly string[]) => Promise<string | null>;

  constructor(private readonly dependencies: AgentRuntimeNodeInstallsDependencies) {
    this.layout = nodeInstallsLayout(dependencies.storeDir);
    this.pin = dependencies.nodePin ?? PRIVATE_NODE_PIN;
    this.fetchText = dependencies.fetchText ?? fetchRuntimeSource;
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
      const active = this.stateOf(command).active;
      const usable = active && this.copyExists(command, active) ? active : undefined;
      this.writeShimOf(command, usable ?? (this.imageCopies.has(command) ? { source: "image", version: "" } : undefined));
    }
  }

  /**
   * DS-002, in the background after start, one command at a time in its queue: fresh image references, a newer image
   * copy over a store copy, a missing store folder, then the private Node pin and pruning. Each switch is told to the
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

  async readNewestVersion(strategy: AgentRuntimeStrategy): Promise<NewestVersionReading> {
    const version = await this.readNewest(installEntryOfKind(strategy.runtimeKind));
    return { version, channel: null, newerChannel: null };
  }

  startSwitchChannel(): never {
    throw new Error("Node installs do not offer a newer channel.");
  }

  startUpdate(strategy: AgentRuntimeStrategy, _executable: string, _fromVersion: string, toVersion: string): RuntimeInstallOperation {
    const entry = installEntryOfKind(strategy.runtimeKind);
    return this.operation(entry.command, `install ${entry.command} ${toVersion}`, async (control) => {
      const active = this.stateOf(entry.command).active;
      let target = toVersion;
      if (active && compareRuntimeVersions(target, active.version) <= 0) {
        target = await this.readNewest(entry);
        if (compareRuntimeVersions(target, active.version) <= 0) {
          return { result: "failed", error: `${entry.command} ${active.version} is already the newest version.` };
        }
      }
      return this.installVersion(entry, strategy, target, control);
    });
  }

  startInstall(strategy: AgentRuntimeStrategy): RuntimeInstallOperation | null {
    if (this.dependencies.isTemporaryComputer() || !this.dependencies.isAutomatic()) return null;
    const entry = installEntryOfKind(strategy.runtimeKind);
    return this.operation(entry.command, `install ${entry.command}`, async (control) => {
      let newest: string;
      try {
        newest = await this.readNewest(entry);
      } catch (error) {
        return { result: "failed", error: `Could not read the newest ${entry.command} version: ${error instanceof Error ? error.message : String(error)}` };
      }
      return this.installVersion(entry, strategy, newest, control);
    });
  }

  startUsePrevious(strategy: AgentRuntimeStrategy): RuntimeInstallOperation {
    const entry = installEntryOfKind(strategy.runtimeKind);
    const previousVersion = this.stateOf(entry.command).previous?.version ?? "";
    return this.operation(entry.command, `use ${entry.command} ${previousVersion}`, async () => {
      const before = this.stateOf(entry.command);
      const { active, previous } = before;
      if (!active || !previous) return { result: "failed", error: "There is no previous version on this node." };
      this.switchTo(entry.command, commandState({
        active: previous, previous: active,
        skipped: sameCopy(active, previous) ? before.skipped : { version: active.version, reason: "wentBack" },
      }));
      const version = await strategy.readVersion(this.layout.shim(entry.command)).catch(() => null);
      if (version === previous.version) {
        this.prune(entry.command);
        return { result: "installed", version };
      }
      this.switchTo(entry.command, before);
      return {
        result: "failed",
        error: `${entry.command} ${previous.version} did not start on this node; ${active.version} is in use again.`,
      };
    });
  }

  copiesOf(runtimeKind: AgentRuntimeKind): RuntimeCopies | null {
    const state = this.stateOf(installEntryOfKind(runtimeKind).command);
    return { previousVersion: state.previous?.version ?? null, skipped: state.skipped ?? null };
  }

  setCopiesChangedListener(listener: ((runtimeKind: AgentRuntimeKind) => void) | null): void {
    this.copiesChanged = listener;
  }

  /** The whole install of one version (C-10 steps 1–7), in the command's queue; rollback and skip happen before it settles. */
  private async installVersion(
    entry: AgentRuntimeInstallEntry, strategy: AgentRuntimeStrategy, version: string, control: Control,
  ): Promise<RuntimeInstallOutcome> {
    const before = this.stateOf(entry.command);
    if (before.skipped?.version === version) {
      const why = before.skipped.reason === "wentBack" ? "you went back from it" : "it did not start";
      return { result: "failed", error: `Version ${version} was skipped on this node: ${why}.` };
    }
    const kept = before.active ? `${before.active.version} stays in use` : "nothing was installed";
    const installed = await this.installIntoStaging(entry, version, control);
    if (!installed.ok) return { result: "failed", error: installed.error };
    const staging = installed.stagingDir;
    try {
      const copyVersion = installed.version;
      if (copyVersion === null) {
        this.setSkipped(entry.command, { version, reason: "failedCheck" });
        return { result: "failed", error: `${entry.command} ${version} did not start on this node; ${kept}.` };
      }
      const folder = this.layout.versionDir(entry.command, copyVersion);
      fs.mkdirSync(this.layout.commandDir(entry.command), { recursive: true });
      removeFolder(folder);
      fs.renameSync(staging, folder);
      const copy: CopyRef = { source: "store", version: copyVersion };
      const keepSkip = before.skipped && compareRuntimeVersions(copyVersion, before.skipped.version) <= 0 ? before.skipped : null;
      this.switchTo(entry.command, commandState({ active: copy, previous: before.active, skipped: keepSkip }));
      const read = await strategy.readVersion(this.layout.shim(entry.command)).catch(() => null);
      if (read !== copyVersion) {
        this.switchTo(entry.command, commandState({ ...before, skipped: { version: copyVersion, reason: "failedCheck" } }));
        removeFolder(folder);
        const back = before.active ? `${before.active.version} is in use again` : "nothing is installed";
        return { result: "failed", error: `${entry.command} ${copyVersion} did not start on this node; ${back}.` };
      }
      this.prune(entry.command);
      return { result: "installed", version: copyVersion };
    } finally {
      removeFolder(staging); // Gone already once renamed into its version folder.
    }
  }

  /**
   * Steps 1–3: the private Node for npm, the package into a new staging folder, and the pre-switch check (the staging
   * copy runs and reports the version; a vendor script installs its own newest, which must not be older).
   */
  private async installIntoStaging(
    entry: AgentRuntimeInstallEntry, version: string, control: Control,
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
      const install = this.startPackageInstall({ entry, version, stagingDir, nodeDir });
      control.child = install;
      if (control.cancelled) install.cancel();
      const result = await install.finished;
      control.child = null;
      if (!result.ok || control.cancelled) return { ok: false, error: control.cancelled ? "Cancelled." : result.output };
      const read = await this.readVersionOf(this.runArgv(entry, stagingDir, nodeDir ?? nodeDirForShims(this.layout, this.pin)));
      const accepted = read !== null && (entry.source.kind === "npm"
        ? read === version
        : compareRuntimeVersions(read, version) >= 0);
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
    const image: CopyRef | undefined = imageVersion ? { source: "image", version: imageVersion } : undefined;
    const fresh = (ref: CopyRef | undefined): CopyRef | undefined =>
      !ref ? undefined : ref.source === "image" ? image : this.copyExists(command, ref) ? ref : undefined;
    let active = fresh(before.active);
    let previous = fresh(before.previous);
    if (!active) {
      active = previous ?? image;
      previous = active === previous ? undefined : previous;
    }
    if (previous && active && previous.version === active.version) previous = undefined;
    const skipped = before.skipped;
    if (active?.source === "store" && image && compareRuntimeVersions(image.version, active.version) > 0
      && skipped?.version !== image.version) {
      previous = active;
      active = image;
    }
    const after = commandState({ active, previous, skipped });
    const switched = !sameCopy(before.active, after.active) && before.active !== undefined;
    this.switchTo(command, after);
    this.prune(command);
    if (switched) this.announce(command);
  }

  /**
   * C-6: with a node-runner store copy active or previous, the pinned Node is installed and those shims rewritten to
   * it; other Nodes are removed once no shim names them. Without one, the store keeps no Node. A failed download
   * keeps the old Node; the next start tries again.
   */
  private async applyNodePin(): Promise<void> {
    const usesNode = NODE_INSTALL_COMMANDS.some((command) => {
      const state = this.stateOf(command);
      return installEntryOfCommand(command).runner === "node"
        && [state.active, state.previous].some((ref) => ref?.source === "store");
    });
    if (!usesNode) {
      removeOtherNodes(this.layout, new Set());
      return;
    }
    await this.ensureNode();
    for (const { command, runner } of AGENT_RUNTIME_INSTALL_CATALOG) {
      if (runner !== "node") continue;
      await this.enqueue(command, async () => this.writeShimOf(command, this.usableActive(command)));
    }
    removeOtherNodes(this.layout, new Set([this.pin.version]));
  }

  private ensureNode(): Promise<void> {
    this.nodeInstall ??= installPrivateNode({
      layout: this.layout, pin: this.pin, platformKey: this.dependencies.nodePlatformKey,
      download: this.dependencies.downloadFile ?? downloadFile,
    }).finally(() => { this.nodeInstall = null; });
    return this.nodeInstall;
  }

  private async readNewest(entry: AgentRuntimeInstallEntry): Promise<string> {
    const url = entry.source.kind === "npm"
      ? `https://registry.npmjs.org/${entry.source.packageName}/latest`
      : this.dependencies.agyManifestUrl !== undefined ? this.dependencies.agyManifestUrl : antigravityManifestUrl(process.platform, process.arch);
    if (!url) throw new Error(`No ${entry.command} version source for this platform.`);
    const document = JSON.parse(await this.fetchText(url)) as { version?: unknown };
    const version = typeof document.version === "string" ? extractRuntimeVersion(document.version) : null;
    if (!version) throw new Error(`The ${entry.command} version source names no version.`);
    return version;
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

  /** Removes the command's store folders other than its active and previous copies. */
  private prune(command: NodeInstallCommand): void {
    const state = this.stateOf(command);
    const keep = new Set([state.active, state.previous].filter((ref) => ref?.source === "store").map((ref) => ref!.version));
    for (const version of listFolders(this.layout.commandDir(command))) {
      if (!keep.has(version)) removeFolder(this.layout.versionDir(command, version));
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
