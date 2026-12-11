import path from "node:path";
import { ExtensionError } from "../extensions/domain/extension-error.js";
import type { ExtensionRole } from "../extensions/domain/extension-description.js";
import type { ExtensionItem, ExtensionList } from "../extensions/domain/extension-item.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import type { ComputerEngineEndpoint } from "./computer-docker.js";
import type { HostFolder } from "./computer-folders.js";
import { ComputerRefusal } from "./computer-refusal.js";

const ROLE: ExtensionRole = "computer-engine";

/** The refusal texts (autobyteus-770 C-3); agents relay them, the skill `autobyteus-computers` lists the codes. */
const TEXT = Object.freeze({
  notInstalled: "Computers need the Computer Engine: install it in Settings → Extensions.",
  off: "The Computer Engine is turned off: turn it on in Settings → Extensions.",
  installing: "The Computer Engine is being installed: try again when it is ready.",
  updating: "The Computer Engine is being updated or removed: try again when it is ready.",
  failed: (reason: string) => `The Computer Engine failed: ${reason.replace(/[.\s]+$/, "")}. Install it again in Settings → Extensions.`,
  cannotRead: "Computers need the Computer Engine, and the list of extensions cannot be read now: try again when this computer is online.",
  container: "Computers are not available on this node: it runs in Docker, where the Computer Engine cannot run a virtual machine.",
  platform: (platform: string) => `Computers are not available on this computer: the Computer Engine has no build for ${platform}.`,
  newerAutoByteus: "Computers need a newer AutoByteus: this Computer Engine needs it.",
  notOffered: "Computers are not available on this node: the list of extensions does not offer the Computer Engine.",
  couldNotStart: (reason: string) => `The Computer Engine could not start: ${reason}`,
});

const unavailable = (message: string) => new ComputerRefusal("COMPUTER_ENGINE_UNAVAILABLE", message);
const notSupported = (message: string) => new ComputerRefusal("COMPUTER_PLATFORM_NOT_SUPPORTED", message);

const providerItem = (list: ExtensionList): ExtensionItem | null => list.extensions.find((item) => item.provides === ROLE) ?? null;

/** The refusal for the provider's extension item when no provider is on (C-3 step 4). */
const refusalOf = (item: ExtensionItem, platform: string): ComputerRefusal => {
  switch (item.state) {
    case "notInstalled": return unavailable(TEXT.notInstalled);
    case "installing": return unavailable(TEXT.installing);
    case "installed":
    case "updating": return unavailable(TEXT.off);
    case "failed": return unavailable(TEXT.failed(item.failureMessage ?? "it cannot be read"));
    case "notAvailableHere":
      if (item.notAvailableReason === "newerAutoByteus") return notSupported(TEXT.newerAutoByteus);
      if (item.notAvailableReason === "container") return notSupported(TEXT.container);
      return notSupported(TEXT.platform(platform));
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const absolute = (value: unknown): value is string => typeof value === "string" && path.isAbsolute(value);

/** `start`'s answer read strictly (C-2): absolute paths, and a `unix://` socket at an absolute path. */
const endpointOf = (answer: unknown): ComputerEngineEndpoint | null => {
  if (!isRecord(answer) || !absolute(answer.dockerCommand) || !absolute(answer.dockerConfig)) return null;
  if (typeof answer.dockerHost !== "string" || !answer.dockerHost.startsWith("unix://") || !absolute(answer.dockerHost.slice("unix://".length))) return null;
  return Object.freeze({ dockerCommand: answer.dockerCommand, dockerHost: answer.dockerHost, dockerConfig: answer.dockerConfig });
};

/**
 * The `computer-engine` role of this node (autobyteus-770 C-2, C-3): the extension that is on and provides it, resolved
 * at every call through the Extension Manager (core never imports the extension), its actions `start` and `stop`, and
 * the refusal when no provider is on, decided from the provider's extension item.
 */
export class ComputerEngineRole {
  constructor(private readonly extensions: Pick<ExtensionManager, "enabledProvider" | "callAction" | "list" | "roleUnavailableHere">) {}

  /**
   * Why computers cannot run here now, or `null` when a provider is on (`start` may still refuse). In this order: a node
   * in a container (no catalog needed) → a provider that is on → the provider's item from the list in memory, else from
   * one catalog fetch → its state → no item: not offered when the list is verified, else the list cannot be read now.
   */
  async unavailable(): Promise<ComputerRefusal | null> {
    if (this.extensions.roleUnavailableHere(ROLE) === "container") return notSupported(TEXT.container);
    if (await this.extensions.enabledProvider(ROLE)) return null;
    let list = await this.extensions.list({ refreshCatalog: false });
    let item = providerItem(list);
    if (!item) {
      list = await this.extensions.list({ refreshCatalog: true });
      item = providerItem(list);
    }
    if (item) return refusalOf(item, list.platform);
    return list.catalog === "verified" ? notSupported(TEXT.notOffered) : unavailable(TEXT.cannotRead);
  }

  /**
   * Starts the engine with the folders its virtual machine shares, and returns where its Docker answers. A provider
   * turned off, removed or busy (an Update or Remove running) refuses with `COMPUTER_ENGINE_UNAVAILABLE`; a failed start or
   * an answer this node does not read with `COMPUTER_START_FAILED`.
   */
  async start(hostFolders: readonly HostFolder[]): Promise<ComputerEngineEndpoint> {
    const id = await this.extensions.enabledProvider(ROLE);
    if (!id) throw (await this.unavailable()) ?? unavailable(TEXT.off);
    let answer: unknown;
    try {
      answer = await this.extensions.callAction(id, "start", { json: { hostFolders }, bytes: null });
    } catch (error) {
      throw this.startRefusal(error);
    }
    const endpoint = endpointOf(answer);
    if (!endpoint) throw new ComputerRefusal("COMPUTER_START_FAILED", TEXT.couldNotStart("it answered start in a form this node does not read."));
    return endpoint;
  }

  /** Stops the engine (every container in it stops with it); with no provider on there is nothing to stop. */
  async stop(): Promise<void> {
    const id = await this.extensions.enabledProvider(ROLE);
    if (id) await this.extensions.callAction(id, "stop", { json: {}, bytes: null });
  }

  private startRefusal(error: unknown): ComputerRefusal {
    if (error instanceof ExtensionError) {
      if (error.code === "EXTENSION_BUSY") return unavailable(TEXT.updating);
      if (error.code === "EXTENSION_OFF") return unavailable(TEXT.off);
      if (error.code === "EXTENSION_NOT_INSTALLED") return unavailable(TEXT.notInstalled);
    }
    return new ComputerRefusal("COMPUTER_START_FAILED", TEXT.couldNotStart(error instanceof Error ? error.message : String(error)));
  }
}
