import fs from "node:fs/promises";
import path from "node:path";
import { compareReleaseVersions } from "../../distribution/release-version.js";
import type { SignedList } from "../../distribution/signed-list.js";
import { notAvailableText, roleUnavailableReason, unavailableReason, type ExtensionHost } from "../domain/extension-availability.js";
import { extensionAgentKit, type ExtensionAgentKit } from "../domain/extension-agent-kit.js";
import { isExtensionId, type ExtensionCatalogEntry, type ExtensionDescription, type ExtensionRole } from "../domain/extension-description.js";
import { ExtensionError, errorMessage } from "../domain/extension-error.js";
import {
  blankExtensionItem, type ExtensionItem, type ExtensionList, type ExtensionProgress, type ExtensionUpdate, type ExtensionUpdateFailure,
} from "../domain/extension-item.js";
import type { UserDesktop } from "../domain/extension-requirements.js";
import { withLeftover, type ExtensionPackageInstaller, type PackageSwap } from "../packages/extension-package-installer.js";
import { sweepUnfinishedInstalls } from "./extension-install-sweep.js";
import { ExtensionAgentKitListeners, type AgentKitListener } from "./extension-agent-kit-listeners.js";
import { ExtensionCalls } from "./extension-calls.js";
import { ExtensionStarts } from "./extension-starts.js";
import { ExtensionStoppingListeners, type StoppingListener } from "./extension-stopping-listeners.js";
import { SERVER_PART_STOP_TIMEOUT_MS, type LoadedServerPart, type ServerPartActionInput, type ServerPartHost } from "../server-parts/server-part-host.js";
import type { ExtensionLog } from "../storage/extension-log.js";
import type { ExtensionStateStore, ExtensionStates } from "../storage/extension-state-store.js";
import { readInstalledExtension, type InstalledExtension } from "../storage/installed-extension.js";
import { readAgentSkillFolders } from "../storage/packaged-skill-folders.js";

export type ExtensionManagerDependencies = Readonly<{
  catalog: SignedList<ExtensionCatalogEntry>;
  installer: ExtensionPackageInstaller;
  host: ServerPartHost;
  store: ExtensionStateStore;
  log: ExtensionLog;
  /** `<os>-<cpu>` of this computer. */
  platform: string;
  /** Whether this node is the desktop app's own node, where `desktop-node` extensions are offered. */
  isDesktopNode: boolean;
  /** autobyteus-736: this node runs in a container, where an extension that `needsHostNetwork` is not available. */
  runsInContainer: boolean;
  /** autobyteus-94: the user's desktop this node sees, for an extension that needs one. */
  readUserDesktop: () => Promise<UserDesktop | null>;
}>;

type Operation = Readonly<{ kind: "install" | "update"; progress: ExtensionProgress }>;
/** An extension just removed: the description it had, and whether it was on. */
export type RemovedExtension = Readonly<{ id: string; description: ExtensionDescription; wasOn: boolean }>;

/**
 * The Extension Manager: the lifecycle of each extension on this node (extension-contract.md §6, §7; design-spec.md
 * DS-001…DS-006). It answers the list, runs Install, Update, Remove and the on/off switch one at a time per extension
 * (`EXTENSION_BUSY` otherwise), keeps progress and failures in memory, starts the server parts that are on and stops
 * them. Calls into a part go through its `ExtensionCalls`. It is the only writer of `state.json`; routes and resolvers
 * reach extensions only through these two.
 */
export class ExtensionManager {
  private readonly busy = new Set<string>();
  /** Being removed: its server part is unloaded, so the list must not load it again. */
  private readonly removing = new Set<string>();
  private readonly operations = new Map<string, Operation>();
  private readonly installFailures = new Map<string, string>();
  private readonly updateFailures = new Map<string, ExtensionUpdateFailure>();
  private readonly loaded = new Map<string, Promise<LoadedServerPart>>();
  /** The staged part whose `install(ctx)` runs now (autobyteus-770 MP-1): the node's stop stops it too. */
  private readonly installingParts = new Map<string, LoadedServerPart>();
  private readonly warned = new Set<string>();
  private readonly starts: ExtensionStarts;
  private readonly removedListeners = new Set<(removed: RemovedExtension) => void>();
  private readonly stopping = new ExtensionStoppingListeners();
  private readonly agentKitChanged = new ExtensionAgentKitListeners();
  readonly calls: ExtensionCalls;

  constructor(private readonly deps: ExtensionManagerDependencies) {
    this.calls = new ExtensionCalls({
      isBusy: (id) => this.busy.has(id),
      isInstalled: async (id) => (await this.readInstalled(id)).kind === "readable",
      isOn: async (id) => (await this.deps.store.read())[id]?.enabled === true,
      loadedPart: (id) => this.loadedPart(id),
      log: deps.log,
    });
    this.starts = new ExtensionStarts({ loadedPart: (id) => this.loadedPart(id), log: deps.log });
  }

  /** Told after an extension was removed, with the description it had and whether it was on (autobyteus-736 REQ-008). */
  onRemoved(listener: (removed: RemovedExtension) => void): () => void {
    this.removedListeners.add(listener);
    return () => this.removedListeners.delete(listener);
  }

  /**
   * Told before an extension's server part is stopped by Off, Update, Remove or Install again (autobyteus-770 DS-004 step 1),
   * with the role it provides, once no new action reaches it; awaited, 5 s each. Not at the node's stop.
   */
  onStopping(listener: StoppingListener): () => void {
    return this.stopping.add(listener);
  }

  /**
   * Told after an Install, On, Off, Update (also a failed one) or Remove of an extension: what it gives agents may have
   * changed. Awaited before the step goes on, so after Off its tools are gone before its part stops.
   */
  onAgentKitMayHaveChanged(listener: AgentKitListener): () => void {
    return this.agentKitChanged.add(listener);
  }

  /** The ids of the extensions that have a package here. */
  installedIds(): Promise<string[]> {
    return this.deps.store.packagedIds();
  }

  /** What this extension gives agents now; `null` when it is off, not installed or cannot be read. */
  async agentKitOf(id: string): Promise<ExtensionAgentKit | null> {
    if (!isExtensionId(id) || (await this.deps.store.read())[id]?.enabled !== true) return null;
    const installed = await this.readInstalled(id);
    if (installed.kind !== "readable") return null;
    const skillFolders = await readAgentSkillFolders(installed.description, this.deps.store.packageDir(id),
      (name, reason) => this.deps.log.append(id, `skill ${name} is left out: ${reason}`));
    return extensionAgentKit(id, installed.description.agentTools, skillFolders, installed.description.provides);
  }

  /** The availability rule's local part for a role (autobyteus-770 C-3 step 1): `container` when this node cannot run it. */
  roleUnavailableHere(role: ExtensionRole): "container" | null {
    return roleUnavailableReason(role, this.deps);
  }

  /** The extensions of this node: `refreshCatalog` fetches the catalog first (≤ 10 s), otherwise the copy in memory. */
  async list(options: Readonly<{ refreshCatalog: boolean }>): Promise<ExtensionList> {
    const catalog = options.refreshCatalog ? await this.deps.catalog.fetch() : this.deps.catalog.current();
    const offered = catalog.entries.filter((entry) => this.isOfferedHere(entry));
    const states = await this.deps.store.read();
    const ids = [...new Set([
      ...offered.map((entry) => entry.id),
      ...await this.deps.store.packagedIds(),
      ...this.operations.keys(),
      ...this.installFailures.keys(),
    ])];
    const host = await this.host();
    const items = await Promise.all(ids.map((id) => this.itemOf(id, offered.find((entry) => entry.id === id) ?? null, states, host)));
    const extensions = items.filter((item): item is ExtensionItem => item !== null);
    return { catalog: catalog.status, platform: host.platform, userDesktop: host.userDesktop, extensions };
  }

  /** Whether this node lists an extension (REQ-011): `desktop-node` ones only on the desktop app's own node. */
  isOfferedHere(entry: ExtensionCatalogEntry): boolean {
    return entry.offeredOn === "every-node" || this.deps.isDesktopNode;
  }

  /** Starts Install and returns at once (`installing`); the page follows the progress by polling the list (DS-009). */
  async install(id: string): Promise<ExtensionItem | null> {
    await this.reserve(id, async () => {
      const entry = await this.verifiedEntry(id);
      if ((await this.item(id))?.state === "installed") {
        throw new ExtensionError("EXTENSION_ALREADY_INSTALLED", `${entry.name} is already installed.`);
      }
      this.installFailures.delete(id);
      this.updateFailures.delete(id);
      this.operations.set(id, { kind: "install", progress: { message: `Downloading ${entry.name} ${entry.version}`, percent: null } });
      void this.runInstall(entry);
    });
    return this.item(id);
  }

  /** Starts Update to the catalog's newer version and returns at once (`updating`). */
  async update(id: string): Promise<ExtensionItem | null> {
    await this.reserve(id, async () => {
      const entry = await this.verifiedEntry(id);
      const current = await this.item(id);
      if (current?.state !== "installed" || current.update !== "available") {
        throw new ExtensionError("EXTENSION_NO_UPDATE", `There is no update of ${entry.name} to install.`);
      }
      this.updateFailures.delete(id);
      this.operations.set(id, { kind: "update", progress: { message: `Downloading ${entry.name} ${entry.version}`, percent: null } });
      void this.runUpdate(entry);
    });
    return this.item(id);
  }

  /**
   * Stops the extension, deletes its short folder, its folder (package, data, log), then its `state.json` entry; when
   * its server part could not be stopped, nothing (autobyteus-770 DS-004 step 5, `EXTENSION_STOP_FAILED`).
   */
  async remove(id: string): Promise<ExtensionItem | null> {
    let removed: RemovedExtension | null = null;
    await this.reserve(id, async () => {
      const exists = await fs.access(this.deps.store.folder(id)).then(() => true, () => false);
      if (!exists) throw new ExtensionError("EXTENSION_NOT_INSTALLED", `${id} is not installed.`);
      const description = await this.installedDescription(id);
      if (description) removed = Object.freeze({ id, description, wasOn: (await this.deps.store.read())[id]?.enabled === true });
      this.removing.add(id);
      try {
        if (!(await this.unload(id, true))) {
          throw new ExtensionError("EXTENSION_STOP_FAILED", `${description?.name ?? id} could not be stopped, so nothing was removed: try again.`);
        }
        await this.deps.log.idle(id);
        // The short folder first (SR-007): an interrupted Remove leaves `<id>/`, so it can be removed again, never an
        // untracked machine under `<app data>/vm/`.
        await fs.rm(this.deps.store.shortDir(id), { recursive: true, force: true });
        await fs.rm(this.deps.store.folder(id), { recursive: true, force: true });
        await this.deps.store.update((states) => { delete states[id]; });
      } finally {
        this.removing.delete(id);
        this.installFailures.delete(id);
        this.updateFailures.delete(id);
        this.starts.clearFailure(id);
        this.warned.forEach((key) => { if (key.startsWith(`${id}\n`)) this.warned.delete(key); });
        await this.agentKitChanged.tell(id);
      }
    }, false);
    const done: RemovedExtension | null = removed;
    if (done) this.removedListeners.forEach((listener) => listener(done));
    return this.item(id);
  }

  /** On writes `enabled: true` and starts the server part; Off writes `false` and stops it. */
  async setEnabled(id: string, enabled: boolean): Promise<ExtensionItem | null> {
    await this.reserve(id, async () => {
      if ((await this.item(id))?.state !== "installed") {
        throw new ExtensionError("EXTENSION_NOT_INSTALLED", `${id} is not installed.`);
      }
      const holder = enabled ? await this.otherProviderOf(id) : null;
      if (holder) throw new ExtensionError("EXTENSION_ROLE_TAKEN", `${holder} already provides this on this node: turn it off first.`);
      await this.deps.store.update((states) => { states[id] = { enabled }; });
      this.starts.clearFailure(id);
      this.deps.log.append(id, enabled ? "turned on" : "turned off");
      await this.agentKitChanged.tell(id);
      if (enabled) {
        this.starts.start(id);
        return;
      }
      this.starts.cancel(id);
      const part = await this.loadedPart(id).catch(() => null);
      await this.tellStopping(id);
      await part?.stop().catch((error) => this.deps.log.append(id, `stop failed: ${errorMessage(error)}`));
    });
    return this.item(id);
  }

  /** One action call, gated by `ExtensionCalls`. */
  callAction(id: string, action: string, input: ServerPartActionInput): Promise<unknown> {
    return this.calls.call(id, action, input);
  }

  /**
   * The installed extension that is on and provides `role` on this node (autobyteus-661 `PrivateNetworkRole`), or
   * `null` when none does: the caller says the role is not set up.
   */
  async enabledProvider(role: ExtensionRole): Promise<string | null> {
    return this.provider(role, false);
  }

  /** The installed extension that provides `role`, on or off (autobyteus-834: an off provider still has its shares). */
  async installedProvider(role: ExtensionRole): Promise<string | null> {
    return this.provider(role, true);
  }

  private async provider(role: ExtensionRole, offToo: boolean): Promise<string | null> {
    const states = await this.deps.store.read();
    for (const id of Object.keys(states).sort()) {
      if (!offToo && states[id]?.enabled !== true) continue;
      const installed = await this.readInstalled(id);
      if (installed.kind === "readable" && installed.description.provides === role) return id;
    }
    return null;
  }

  /** The installed extension's description (autobyteus-736: a network provider's kind); `null` when it is not installed. */
  async installedDescription(id: string): Promise<ExtensionDescription | null> {
    const installed = isExtensionId(id) ? await this.readInstalled(id) : { kind: "none" as const };
    return installed.kind === "readable" ? installed.description : null;
  }

  /** Another extension that is on and provides the role this one provides; `null` when this one provides none. */
  private async otherProviderOf(id: string): Promise<string | null> {
    const installed = await this.readInstalled(id);
    const role = installed.kind === "readable" ? installed.description.provides : null;
    if (!role) return null;
    const holder = await this.enabledProvider(role);
    return holder && holder !== id ? holder : null;
  }

  /** A file of the installed extension's page (`package/ui/…`); `null` when there is none at that path. */
  async pageFile(id: string, relativePath: string): Promise<string | null> {
    if (!isExtensionId(id) || (await this.readInstalled(id)).kind !== "readable") return null;
    const root = path.join(this.deps.store.packageDir(id), "ui");
    const file = path.resolve(root, relativePath || "index.html");
    if (!file.startsWith(`${root}${path.sep}`)) return null;
    const stat = await fs.stat(file).catch(() => null);
    return stat?.isFile() ? file : null;
  }

  /** The last lines of the extension's log. */
  async readLog(id: string): Promise<string[]> {
    return isExtensionId(id) ? this.deps.log.tail(id) : [];
  }

  /** In the background after the node listens: fetches the catalog once. */
  refreshCatalog(): Promise<unknown> {
    return this.deps.catalog.fetch();
  }

  /**
   * After the node listens: first the unfinished installs are swept (autobyteus-770 DS-001), then every installed extension
   * that is on starts, each in the background (DS-006).
   */
  async startEnabled(): Promise<void> {
    await this.starts.startThoseOn(async () => {
      await sweepUnfinishedInstalls(this.deps, (id, step) => this.reserve(id, step, false));
      const states = await this.deps.store.read();
      const on: string[] = [];
      for (const id of await this.deps.store.packagedIds()) {
        if (states[id]?.enabled === true && (await this.readInstalled(id)).kind === "readable") on.push(id);
      }
      return on;
    });
  }

  /**
   * Node shutdown: stops every loaded server part and every part that is installing (autobyteus-770 MP-1), each bounded,
   * then waits until every log line is written.
   */
  async stopAll(): Promise<void> {
    this.starts.cancelAll();
    const parts = [...this.loaded.entries()];
    this.loaded.clear();
    const installing = [...this.installingParts.entries()];
    this.installingParts.clear();
    const stop = async (id: string, part: LoadedServerPart | null) =>
      part?.stop(SERVER_PART_STOP_TIMEOUT_MS).catch((error) => console.warn(`EXTENSION_STOP_FAILED: ${id}: ${errorMessage(error)}`));
    await Promise.all([
      ...parts.map(async ([id, loading]) => stop(id, await loading.catch(() => null))),
      ...installing.map(([id, part]) => stop(id, part)),
    ]);
    await this.deps.log.idleAll();
  }

  private async item(id: string): Promise<ExtensionItem | null> {
    const entry = this.deps.catalog.current().entries.find((candidate) => candidate.id === id && this.isOfferedHere(candidate)) ?? null;
    return this.itemOf(id, entry, await this.deps.store.read(), await this.host());
  }

  private async itemOf(id: string, entry: ExtensionCatalogEntry | null, states: ExtensionStates, host: ExtensionHost): Promise<ExtensionItem | null> {
    const installed = await this.readInstalled(id);
    const shown = installed.kind === "readable" ? installed.description : entry;
    // The names an installed package holds, on or off; folders that cannot be listed are none here.
    const skills = installed.kind === "readable"
      ? await readAgentSkillFolders(installed.description, this.deps.store.packageDir(id)).catch(() => []) : [];
    const base = { ...blankExtensionItem(id, shown, {
      catalog: entry?.version ?? null, installed: installed.kind === "readable" ? installed.description.version : null,
    }), agentSkills: skills.map((folder) => folder.name) };
    const operation = this.operations.get(id);
    if (operation) return { ...base, state: operation.kind === "install" ? "installing" : "updating", progress: operation.progress };
    const installFailure = this.installFailures.get(id);
    if (installFailure) {
      return { ...base, state: "failed", enabled: installed.kind === "none" ? null : states[id]?.enabled === true, failureMessage: installFailure };
    }
    if (installed.kind === "unreadable") {
      return this.failed(base, states, `Its installed files cannot be read: ${installed.reason}`);
    }
    if (installed.kind === "none") {
      if (!entry) return null;
      const notAvailableReason = unavailableReason(entry, host);
      return notAvailableReason ? { ...base, state: "notAvailableHere", notAvailableReason } : { ...base, state: "notInstalled" };
    }
    if (this.removing.has(id)) return { ...base, state: "installed", enabled: states[id]?.enabled === true, ready: false };
    let status;
    try {
      status = await (await this.loadedPart(id)).status();
    } catch (error) {
      return this.failed(base, states, errorMessage(error));
    }
    const updateFailure = this.updateFailures.get(id) ?? null;
    const failure = updateFailure ? `Update to ${updateFailure.version} failed: ${updateFailure.message}` : this.starts.failureOf(id);
    return {
      ...base,
      state: "installed",
      enabled: states[id]?.enabled === true,
      ready: status.ready,
      message: failure ?? status.message,
      messageTranslations: failure ? null : status.messageTranslations,
      turnOffWarning: status.turnOffWarning,
      needsSetup: status.needsSetup,
      removeWarning: status.removeWarning,
      updateFailure,
      starting: this.starts.isStarting(id, states[id]?.enabled === true),
      update: this.updateOf(installed.description, entry, host),
    };
  }

  private failed(base: Omit<ExtensionItem, "state">, states: ExtensionStates, message: string): ExtensionItem {
    const key = `${base.id}\n${message}`;
    if (!this.warned.has(key)) {
      this.warned.add(key);
      console.warn(`EXTENSION_FAILED: ${base.id}: ${message}`);
      this.deps.log.append(base.id, `failed: ${message}`);
    }
    return { ...base, state: "failed", enabled: states[base.id]?.enabled === true, failureMessage: message };
  }

  /** The newer-version comparison is the update's own; whether that version can run here is the availability rule's. */
  private updateOf(installed: ExtensionDescription, entry: ExtensionCatalogEntry | null, host: ExtensionHost): ExtensionUpdate {
    if (!entry || compareReleaseVersions(entry.version, installed.version) <= 0) return "none";
    const reason = unavailableReason(entry, host);
    return reason === null ? "available" : reason === "newerAutoByteus" ? "needsNewerAutoByteus" : "none";
  }

  /** The facts the availability rule needs, read once for a whole list. */
  private async host(): Promise<ExtensionHost> {
    const { platform, runsInContainer } = this.deps;
    return { platform, runsInContainer, userDesktop: await this.deps.readUserDesktop() };
  }

  private readInstalled(id: string): Promise<InstalledExtension> {
    return readInstalledExtension(this.deps.store.packageDir(id), id);
  }

  /** Runs one lifecycle step with the extension marked busy; `keep` leaves it busy for the background operation. */
  private async reserve(id: string, step: () => Promise<void>, keep = true): Promise<void> {
    if (!isExtensionId(id)) throw new ExtensionError("EXTENSION_NOT_OFFERED", `${id} is not an extension of this node.`);
    if (this.busy.has(id)) throw new ExtensionError("EXTENSION_BUSY", `${id} is being installed, updated or removed.`);
    this.busy.add(id);
    try {
      await step();
    } finally {
      if (!(keep && this.operations.has(id))) this.busy.delete(id);
    }
  }

  /** Install and Update need a catalog fetched now that verifies, listing the extension for this node and platform. */
  private async verifiedEntry(id: string): Promise<ExtensionCatalogEntry> {
    const catalog = await this.deps.catalog.fetch();
    if (catalog.status !== "verified") {
      throw new ExtensionError("EXTENSION_CATALOG_NOT_VERIFIED", "The list of extensions could not be verified or reached; nothing can be installed or updated now.");
    }
    const entry = catalog.entries.find((candidate) => candidate.id === id && this.isOfferedHere(candidate));
    if (!entry) throw new ExtensionError("EXTENSION_NOT_OFFERED", `${id} is not offered on this node.`);
    const host = await this.host();
    const reason = unavailableReason(entry, host);
    if (reason) throw new ExtensionError("EXTENSION_NOT_AVAILABLE", notAvailableText(reason, entry, host));
    return entry;
  }

  private async runInstall(entry: ExtensionCatalogEntry): Promise<void> {
    const { id } = entry;
    const staged = this.deps.store.stagedPackageDir(id);
    let installed = false;
    try {
      await this.unload(id);
      await fs.mkdir(this.deps.store.dataDir(id), { recursive: true });
      this.deps.log.append(id, `install: ${id} ${entry.version} from ${entry.packageUrl}`);
      const swap = await this.prepareAndPublish(entry, staged);
      // One extension per role is on (autobyteus-661): another one already providing it leaves this one off.
      const holder = await this.otherProviderOf(id);
      await this.deps.store.update((states) => { states[id] = { enabled: !holder }; });
      this.deps.log.append(id, withLeftover(holder ? `install: ${id} ${entry.version} installed; left off: ${holder} already provides its role`
        : `install: ${id} ${entry.version} installed and turned on`, swap));
      installed = !holder;
    } catch (error) {
      this.installFailures.set(id, errorMessage(error));
      this.deps.log.append(id, `install failed: ${errorMessage(error)}`);
      await this.deps.installer.discard(staged).catch(() => undefined);
    } finally {
      await this.agentKitChanged.tell(id);
      this.operations.delete(id);
      this.busy.delete(id);
    }
    if (installed) this.starts.start(id);
  }

  private async runUpdate(entry: ExtensionCatalogEntry): Promise<void> {
    const { id } = entry;
    const staged = this.deps.store.stagedPackageDir(id);
    let stopped = true;
    try {
      this.starts.cancel(id);
      stopped = await this.unload(id);
      // The installed version stays, and its part loaded, not started again (DS-004 step 5): a later attempt stops it.
      if (!stopped) throw new ExtensionError("EXTENSION_STOP_FAILED", `${entry.name} could not be stopped`);
      this.deps.log.append(id, `update: to ${entry.version} from ${entry.packageUrl}`);
      const swap = await this.prepareAndPublish(entry, staged);
      this.deps.log.append(id, withLeftover(`update: ${id} ${entry.version} installed`, swap));
    } catch (error) {
      this.updateFailures.set(id, { version: entry.version, message: errorMessage(error) });
      this.deps.log.append(id, `update to ${entry.version} failed: ${errorMessage(error)}`);
      await this.deps.installer.discard(staged).catch(() => undefined);
    } finally {
      await this.agentKitChanged.tell(id);
      this.operations.delete(id);
      this.busy.delete(id);
    }
    if (stopped && (await this.deps.store.read())[id]?.enabled === true) this.starts.start(id);
  }

  /** Download and check into `package.new/`, the extension's own `install(ctx)` from there with progress, then publish. */
  private async prepareAndPublish(entry: ExtensionCatalogEntry, staged: string): Promise<PackageSwap> {
    const { id } = entry;
    await this.deps.installer.stage(entry, staged);
    this.deps.log.append(id, "package verified: its SHA-256 matches the signed list of extensions");
    const part = await this.deps.host.load(id, staged, this.deps.store.dataDir(id), entry, this.deps.store.shortDir(id));
    this.installingParts.set(id, part);
    try {
      await part.install((progress) => {
        const operation = this.operations.get(id);
        if (operation) this.operations.set(id, { ...operation, progress });
      });
    } finally {
      this.installingParts.delete(id);
    }
    return this.deps.installer.swapIn(staged, this.deps.store.packageDir(id));
  }

  private loadedPart(id: string): Promise<LoadedServerPart> {
    let loading = this.loaded.get(id);
    if (!loading) {
      loading = this.readInstalled(id).then((installed) => this.deps.host.load(id, this.deps.store.packageDir(id), this.deps.store.dataDir(id),
        installed.kind === "readable" ? installed.description : null, this.deps.store.shortDir(id)));
      loading.catch(() => undefined);
      this.loaded.set(id, loading);
    }
    return loading;
  }

  /**
   * Stops the server part (with `removing`, loading it first) after the `onStopping` listeners and forgets it, so the next
   * use imports the package anew. `false`: its stop failed or ran over the bound; it stays loaded (DS-004 step 5).
   */
  private async unload(id: string, removing = false): Promise<boolean> {
    this.starts.cancel(id);
    const part = await (removing ? this.loadedPart(id) : this.loaded.get(id))?.catch(() => null);
    if (part) await this.tellStopping(id);
    const stopped = !part || await part.stop(SERVER_PART_STOP_TIMEOUT_MS, removing)
      .then(() => true, (error) => (this.deps.log.append(id, `stop failed: ${errorMessage(error)}`), false));
    if (stopped) this.loaded.delete(id);
    return stopped;
  }

  private async tellStopping(id: string): Promise<void> {
    await this.stopping.tell(Object.freeze({ id, provides: (await this.installedDescription(id))?.provides ?? null }));
  }
}
