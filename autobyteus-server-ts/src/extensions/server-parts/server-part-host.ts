import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { ExtensionProgress, ExtensionTextTranslations, ExtensionTurnOffWarning } from "../domain/extension-item.js";
import type { ExtensionDescription } from "../domain/extension-description.js";
import { errorMessage } from "../domain/extension-error.js";

/** `status()` that does not answer within this time counts as failed: one extension never holds up the list. */
export const SERVER_PART_STATUS_TIMEOUT_MS = 5_000;
/** At node shutdown each server part gets this long to stop. */
export const SERVER_PART_STOP_TIMEOUT_MS = 5_000;

/** What a tool handler receives (contract 8): the run that calls, under its agent's name when it can be read, and the arguments. */
export type ServerPartToolInput = Readonly<{
  run: Readonly<{ id: string; agentName: string | null }>;
  arguments: Record<string, unknown>;
}>;

/** What an action receives (contract §4): the JSON body, or the bytes of an audio body. */
export type ServerPartActionInput = Readonly<{ json: unknown; bytes: Uint8Array | null }>;

/**
 * The computer a network provider runs on (contract 6): its name, whether the node is in a container, whether it runs in
 * the Windows app (in WSL, in either network mode), and its local network (`id` empty when the network cannot be told
 * apart from another; `null` in a container or without one).
 */
export type PrivateNetworkHost = Readonly<{
  name: string; runsInContainer: boolean; inWindowsApp: boolean;
  localNetwork: Readonly<{ id: string; address: string }> | null;
}>;

/**
 * Given only to the extension that provides `private-network` (autobyteus-661, contract §4 optional field): where its
 * network program hands connections over to this node, and the node's own port. Read when used: both are known once
 * the node listens. Contract 6: the computer it runs on, and a word that the owner removed one of its devices.
 * Contract 9: a word that a code was made for a phone, and which phones' AutoByteus is connected to this node.
 */
export type PrivateNetworkContext = Readonly<{
  callerSocketPath: string | null; nodePort: number | null;
  host(): Promise<PrivateNetworkHost>;
  deviceRemoved(device: string): Promise<void>;
  phoneAdded(device: string): Promise<void>;
  connectedPhones(): Promise<string[]>;
}>;

/** The node's side of that context: it learns which extension speaks of a device. */
export type PrivateNetworkAccess = Readonly<
  Omit<PrivateNetworkContext, "deviceRemoved" | "phoneAdded" | "connectedPhones"> & {
    deviceRemoved(provider: string, device: string): Promise<void>;
    phoneAdded(provider: string, device: string): Promise<void>;
    connectedPhones(provider: string): Promise<string[]>;
  }
>;

/**
 * Given only to a routed network provider (autobyteus-736 C-1, contract version 2): the VPNs this computer is on, as
 * core reads them (the extension never classifies interfaces), and `changed()` to tell core to read admission again now.
 */
export type HostNetworkContext = Readonly<{
  vpns(): Promise<readonly Readonly<{ interface: string; address: string; range: string | null; acceptedRanges: readonly string[] }>[]>;
  changed(): void;
}>;

/** One of the owner's other nodes, as an extension sees it (contract 5). */
export type OwnNodeRef = Readonly<{ nodeId: string; name: string }>;

/**
 * Given only to the `shared-file-system` role (autobyteus-834, contract 5): the same extension on the owner's other
 * nodes. The node reaches them; the part never sees an address, a key or a byte of a stream.
 */
export type OwnNodesContext = Readonly<{
  list(): Promise<OwnNodeRef[]>;
  ask(nodeId: string, input: unknown): Promise<unknown>;
  open(nodeId: string, input: unknown, to: Readonly<{ socketPath: string; firstLine?: string }>): Promise<unknown>;
}>;

/** Which computer a call means (contract 10): its ID, or the name of one of the user's computers. */
export type ComputerSelection = Readonly<{ computerId: string }> | Readonly<{ computerName: string }>;

/**
 * Given only to the `computer-engine` role (contract 10): the node's computers, for the run that called the tool. The
 * node decides everything about them; the host only hands the answers on.
 */
export type ComputersContext = Readonly<{
  create(runId: string, input: Readonly<{
    /** `null`: temporary. A name: it stays, and `autobyteus` is null. */
    name: string | null;
    sharedFolders: readonly Readonly<{ name: string; path?: string }>[];
    autobyteus: Readonly<{ agentPackages: readonly string[] }> | null;
  }>): Promise<unknown>;
  runIn(runId: string, computer: ComputerSelection, argv: readonly string[], timeoutSeconds: number | null): Promise<unknown>;
  stop(runId: string, computer: ComputerSelection): Promise<unknown>;
  destroy(runId: string, computerId: string): Promise<unknown>;
  list(runId: string): Promise<unknown>;
}>;

/** One stream as the part holds it (contract 5). */
export type ServerPartConnection = Readonly<{ ended: Promise<string>; end(): void }>;

/** What `fromOwnNode.open` answers: the socket the stream joins, or its refusal. */
export type ServerPartStreamAnswer =
  | Readonly<{ output: unknown; to: Readonly<{ socketPath: string; firstLine?: string }>; joined?(connection: ServerPartConnection): void }>
  | Readonly<{ refused: unknown }>;

type Context = Readonly<{
  dir: string; platform: string; log(line: string): void; privateNetwork?: PrivateNetworkContext; hostNetwork?: HostNetworkContext;
  /** A short folder for sockets (the part creates it): the `computer-engine` (autobyteus-770) and `shared-file-system` roles. */
  shortDir?: string;
  ownNodes?: OwnNodesContext;
  /** The `shared-file-system` role (contract 5): a share was added or removed. It never rejects. */
  sharesChanged?(): Promise<void>;
  /** The `computer-engine` role (contract 10). */
  computers?: ComputersContext;
}>;
type InstallContext = Context & Readonly<{ progress(progress: ExtensionProgress): void }>;

/** `removing`: the extension is being removed and will not run again (autobyteus-60); an older part ignores it. */
type StopOptions = Readonly<{ removing: boolean }>;

/** The default export of `server/index.mjs` (contract §4). */
type ServerPartModule = {
  install(ctx: InstallContext): Promise<void>;
  start?: (ctx: Context) => Promise<void>;
  status(ctx: Context): Promise<{ ready: boolean; message: string }>;
  stop(ctx: Context, options: StopOptions): Promise<void>;
  actions: Record<string, (ctx: Context, input: ServerPartActionInput) => Promise<unknown>>;
  /** Contract 8: one handler for each tool the description declares. */
  agentTools?: Record<string, (ctx: Context, input: ServerPartToolInput) => Promise<unknown>>;
  /** The `shared-file-system` role (contract 5): calls of the same extension on an own node. */
  fromOwnNode?: {
    ask(ctx: Context, from: OwnNodeRef, input: unknown): Promise<unknown>;
    open(ctx: Context, from: OwnNodeRef, input: unknown): Promise<unknown>;
  };
};

export type ServerPartStatus = Readonly<{
  ready: boolean; message: string;
  messageTranslations: ExtensionTextTranslations | null; turnOffWarning: ExtensionTurnOffWarning | null;
  needsSetup: boolean; removeWarning: ExtensionTurnOffWarning | null;
}>;

/** One loaded server part, with its context bound. Everything the extension throws comes back as an `Error`. */
export type LoadedServerPart = Readonly<{
  hasStart: boolean;
  install(progress: (progress: ExtensionProgress) => void): Promise<void>;
  start(): Promise<void>;
  status(): Promise<ServerPartStatus>;
  stop(timeoutMs?: number, removing?: boolean): Promise<void>;
  /** Only the module's own `actions` keys (an inherited name such as `constructor` is not an action). */
  hasAction(name: string): boolean;
  call(name: string, input: ServerPartActionInput): Promise<unknown>;
  /** Runs one declared tool; only the module's own `agentTools` keys. */
  callAgentTool(name: string, input: ServerPartToolInput): Promise<unknown>;
  /** Whether it takes calls from own nodes (the `shared-file-system` role). */
  takesOwnNodes: boolean;
  askFromOwnNode(from: OwnNodeRef, input: unknown): Promise<unknown>;
  openFromOwnNode(from: OwnNodeRef, input: unknown): Promise<ServerPartStreamAnswer>;
}>;

export class ServerPartLoadError extends Error {}

/** What of a description decides how its part is loaded. */
type LoadedDescription = Pick<ExtensionDescription, "provides" | "networkKind" | "agentTools">;

const isFunction = (value: unknown): value is (...args: never[]) => unknown => typeof value === "function";

/** Runs a call into extension code; a value that is not an `Error` is wrapped, so callers always get a message. */
const contained = async <T>(call: () => Promise<T>): Promise<T> => {
  try {
    return await call();
  } catch (error) {
    throw error instanceof Error ? error : new Error(String(error));
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Whether the module has its own handler of a tool (an inherited name such as `constructor` is not one). */
const hasToolHandler = (module: Partial<ServerPartModule> | null | undefined, name: string): boolean => {
  const handlers = module?.agentTools;
  return isRecord(handlers) && Object.hasOwn(handlers, name) && isFunction(handlers[name]);
};

/** The locales with a text; `null` when there is none. Other fields are not the reader's business (contract: tolerant). */
const textTranslationsOf = (value: unknown): ExtensionTextTranslations | null => {
  const entries = isRecord(value) ? Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string") : [];
  return entries.length ? Object.fromEntries(entries) : null;
};

/** `turnOffWarning` and `removeWarning` have one shape. */
const warningOf = (value: unknown): ExtensionTurnOffWarning | null =>
  isRecord(value) && typeof value.text === "string" && value.text
    ? { text: value.text, translations: textTranslationsOf(value.translations) } : null;

const streamAnswerOf = (value: unknown): ServerPartStreamAnswer => {
  if (isRecord(value) && "refused" in value) return { refused: value.refused };
  const to = isRecord(value) && isRecord(value.to) ? value.to : null;
  if (!isRecord(value) || !to || typeof to.socketPath !== "string" || !to.socketPath
    || (to.firstLine !== undefined && (typeof to.firstLine !== "string" || /[\r\n]/.test(to.firstLine)))
    || (value.joined !== undefined && !isFunction(value.joined))) {
    throw new Error("fromOwnNode.open() did not answer { output, to, joined? } or { refused }");
  }
  const joined = value.joined as ((connection: ServerPartConnection) => void) | undefined;
  return {
    output: value.output, to: { socketPath: to.socketPath, ...(typeof to.firstLine === "string" ? { firstLine: to.firstLine } : {}) },
    ...(joined ? { joined: (connection: ServerPartConnection) => { joined.call(value, connection); } } : {}),
  };
};

const bounded = <T>(promise: Promise<T>, timeoutMs: number, what: string): Promise<T> => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`${what} did not answer within ${timeoutMs / 1000} seconds`)), timeoutMs);
  timer.unref?.();
  promise.then(resolve, reject).finally(() => clearTimeout(timer));
});

/**
 * The Server Part Host: the boundary between AutoByteus and an extension's code. It imports a package's
 * `server/index.mjs` (each load with its own counter in the URL, so an update or a Remove + Install gets fresh module
 * state), checks its shape, prepares its folder, builds the extension's context (`dir`, `platform`, `log`, and
 * `progress` while installing) and calls it. `start` and `stop` call the module at once, so it sees them in the order
 * they were asked.
 */
export class ServerPartHost {
  private loads = 0;

  constructor(private readonly deps: Readonly<{
    platform: string;
    log(id: string, line: string): void;
    /** The node's end of the private network, for the extension that provides it. */
    privateNetwork?(): PrivateNetworkAccess;
    /** The computer's VPNs, for a routed network provider. */
    hostNetwork?: HostNetworkContext;
    /** The extension's own nodes, for the `shared-file-system` role. */
    ownNodes?(id: string): OwnNodesContext;
    /** Core's list of file shares, for the same role: `read` asks the part's `shares` action now. */
    sharesChanged?(read: () => Promise<unknown>): Promise<void>;
    /** The node's computers, for the `computer-engine` role. */
    computers?(): ComputersContext;
  }>) {}

  /**
   * `description`: the package's own (its role and network kind decide which optional context fields it gets, and a
   * declared tool without a handler of its name keeps it from loading);
   * `shortDir`: the extension's short folder, given as `ctx.shortDir` only to the `computer-engine` role (SR-007).
   */
  async load(id: string, packageDir: string, dataDir: string,
    description: LoadedDescription | null = null, shortDir: string | null = null): Promise<LoadedServerPart> {
    const url = pathToFileURL(path.join(packageDir, "server", "index.mjs"));
    url.search = `?load=${++this.loads}`;
    let part: unknown;
    try {
      part = ((await import(url.href)) as { default?: unknown }).default;
    } catch (error) {
      throw new ServerPartLoadError(`server/index.mjs could not be loaded: ${errorMessage(error)}`);
    }
    const module = part as Partial<ServerPartModule> | null | undefined;
    const missing = [
      !isFunction(module?.install) && "install",
      !isFunction(module?.status) && "status",
      !isFunction(module?.stop) && "stop",
      (typeof module?.actions !== "object" || module.actions === null) && "actions",
      module?.start !== undefined && !isFunction(module.start) && "start",
      description?.provides === "shared-file-system"
        && !(isFunction(module?.fromOwnNode?.ask) && isFunction(module?.fromOwnNode?.open)) && "fromOwnNode",
      ...(description?.agentTools ?? []).map((tool) => !hasToolHandler(module, tool.name) && `agentTools.${tool.name}`),
    ].filter(Boolean);
    if (!module || missing.length) {
      throw new ServerPartLoadError(`server/index.mjs does not export what an extension needs: ${missing.join(", ") || "a default export"}`);
    }
    // ctx.dir is ready before anything is called, so `start` and `stop` reach the module in the order they are asked:
    // a stop right after a start can never overtake it (autobyteus-661 T-4 CR-001).
    try {
      await fs.mkdir(dataDir, { recursive: true });
    } catch (error) {
      throw new ServerPartLoadError(`its folder could not be prepared: ${errorMessage(error)}`);
    }
    return this.bind(id, module as ServerPartModule, dataDir, description, shortDir);
  }

  private bind(id: string, module: ServerPartModule, dataDir: string, description: LoadedDescription | null,
    shortDir: string | null): LoadedServerPart {
    const base: Record<string, unknown> = { dir: dataDir, platform: this.deps.platform, log: (line: string) => this.deps.log(id, String(line)) };
    const ownNodesRole = description?.provides === "shared-file-system";
    if ((description?.provides === "computer-engine" || ownNodesRole) && shortDir) base.shortDir = shortDir;
    const { privateNetwork, hostNetwork, ownNodes, sharesChanged, computers } = this.deps;
    if (description?.provides === "computer-engine" && computers) {
      // Read at each call: the computers are composed after the extensions.
      base.computers = Object.freeze<ComputersContext>({
        create: (runId, input) => computers().create(runId, input),
        runIn: (runId, computer, argv, timeoutSeconds) => computers().runIn(runId, computer, argv, timeoutSeconds),
        stop: (runId, computer) => computers().stop(runId, computer),
        destroy: (runId, computerId) => computers().destroy(runId, computerId),
        list: (runId) => computers().list(runId),
      });
    }
    if (ownNodesRole && sharesChanged) {
      // Asked of the module itself, not through the gate of page actions: also while the extension is being updated.
      base.sharesChanged = () => sharesChanged(() => contained(async () => module.actions.shares!(ctx, { json: {}, bytes: null })))
        .catch((error: unknown) => this.deps.log(id, `the list of shares was not taken: ${errorMessage(error)}`));
    }
    if (ownNodesRole && ownNodes) {
      // Bound to this extension's id, and read at each call: the channel is composed beside the extensions.
      base.ownNodes = Object.freeze({
        list: () => ownNodes(id).list(),
        ask: (nodeId: string, input: unknown) => ownNodes(id).ask(nodeId, input),
        open: (nodeId: string, input: unknown, to: Parameters<OwnNodesContext["open"]>[2]) => ownNodes(id).open(nodeId, input, to),
      });
    }
    if (description?.provides === "private-network" && privateNetwork) {
      Object.defineProperty(base, "privateNetwork", {
        get: () => {
          const access = privateNetwork();
          return Object.freeze({
            ...access,
            deviceRemoved: (device: unknown) => privateNetwork().deviceRemoved(id, String(device)),
            phoneAdded: (device: unknown) => privateNetwork().phoneAdded(id, String(device)),
            connectedPhones: () => privateNetwork().connectedPhones(id),
          });
        },
        enumerable: true,
      });
    }
    if (description?.provides === "private-network" && description.networkKind === "routed" && hostNetwork) {
      base.hostNetwork = Object.freeze({ vpns: () => hostNetwork.vpns(), changed: () => hostNetwork.changed() });
    }
    const ctx = Object.freeze(base) as Context;
    const ensureDir = () => fs.mkdir(dataDir, { recursive: true });
    return Object.freeze({
      hasStart: isFunction(module.start),
      install: (progress) => contained(async () => {
        await ensureDir();
        await module.install(Object.freeze({
          ...ctx,
          progress: (value: ExtensionProgress) => progress({
            message: String(value?.message ?? ""),
            percent: typeof value?.percent === "number" && Number.isFinite(value.percent)
              ? Math.max(0, Math.min(100, Math.round(value.percent))) : null,
          }),
        }));
      }),
      // Nothing is awaited before the module is called: `start` and `stop` reach it in call order.
      start: () => contained(async () => {
        await module.start?.(ctx);
      }),
      status: () => contained(async () => {
        const status = await bounded(module.status(ctx), SERVER_PART_STATUS_TIMEOUT_MS, "status()");
        if (typeof status?.ready !== "boolean" || typeof status.message !== "string") {
          throw new Error("status() did not answer { ready, message }");
        }
        const { messageTranslations, turnOffWarning, needsSetup, removeWarning } = status as Partial<Record<keyof ServerPartStatus, unknown>>;
        return { ready: status.ready, message: status.message, messageTranslations: textTranslationsOf(messageTranslations),
          turnOffWarning: warningOf(turnOffWarning), needsSetup: needsSetup === true, removeWarning: warningOf(removeWarning) };
      }),
      stop: (timeoutMs, removing = false) => contained(async () => {
        const stopping = module.stop(ctx, Object.freeze({ removing }));
        await (timeoutMs === undefined ? stopping : bounded(stopping, timeoutMs, "stop()"));
      }),
      hasAction: (name) => Object.hasOwn(module.actions, name) && isFunction(module.actions[name]),
      call: (name, input) => contained(async () => {
        if (!Object.hasOwn(module.actions, name) || !isFunction(module.actions[name])) throw new Error(`${name} is not an action`);
        await ensureDir();
        return module.actions[name]!(ctx, input);
      }),
      callAgentTool: (name, input) => contained(async () => {
        if (!hasToolHandler(module, name)) throw new Error(`${name} is not a tool`);
        await ensureDir();
        return module.agentTools![name]!(ctx, input);
      }),
      takesOwnNodes: ownNodesRole,
      askFromOwnNode: (from, input) => contained(async () => {
        await ensureDir();
        return module.fromOwnNode!.ask(ctx, from, input);
      }),
      openFromOwnNode: (from, input) => contained(async () => {
        await ensureDir();
        return streamAnswerOf(await module.fromOwnNode!.open(ctx, from, input));
      }),
    });
  }
}
