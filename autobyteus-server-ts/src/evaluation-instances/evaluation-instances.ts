import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { providerSecretId } from "autobyteus-ts/secrets/vault/provider-secret-id.js";
import type { RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import {
  EVALUATION_INSTANCE_LIMITS, EvaluationInstanceRefusal,
  type EvaluationInstanceLimits, type KeyNotCopied, type LoadedDefinition, type StartedEvaluationInstance,
} from "./evaluation-instance-calls.js";
import type { EvaluationInstanceCaller } from "./evaluation-instance-caller.js";
import { EvaluationInstanceClient } from "./evaluation-instance-client.js";
import { EvaluationInstanceFolder } from "./evaluation-instance-folder.js";
import type { EvaluationInstanceModelAccess, ModelKeys } from "./evaluation-instance-model-access.js";
import {
  endLeftInstanceProcess, EvaluationInstanceProcess, freeLocalPort, localAddress, type InstanceProgram,
} from "./evaluation-instance-process.js";
import type { EvaluationInstanceRunRecords } from "./evaluation-instance-run-records.js";
import { vendorFoldersOf, type VendorChatRemoval } from "./vendor-chat-removal.js";

/**
 * The evaluation instances of this node (autobyteus-927): whether one may start, who may stop it and when a forgotten
 * one goes, and the order of a start and of a removal. What runs is held in memory only: after a restart nothing left
 * is usable, only removed.
 */

export type InstanceProcessHandle = Pick<EvaluationInstanceProcess, "address" | "pid" | "ended" | "healthy" | "stop">;
export type InstanceApi = Pick<EvaluationInstanceClient, "addKey" | "addCustomProvider" | "importPackage" | "definitions">;

export type EvaluationInstancesDependencies = Readonly<{
  nodeId: () => Promise<string>;
  /** This node takes its models from another node's relay. */
  isRelayed: () => boolean;
  caller: Pick<EvaluationInstanceCaller, "rootOf" | "hasEnded">;
  modelAccess: Pick<EvaluationInstanceModelAccess, "environment" | "keys">;
  runRecords: Pick<EvaluationInstanceRunRecords, "chats" | "newestChange">;
  vendorChats: Pick<VendorChatRemoval, "remove">;
  /** What runs this node, and so also an instance. */
  program: InstanceProgram;
  launch?: (input: Parameters<typeof EvaluationInstanceProcess.start>[0]) => InstanceProcessHandle;
  connect?: (address: string, credential: string) => InstanceApi;
  endLeft?: typeof endLeftInstanceProcess;
  /** Where instance folders are made; the computer's temporary folder. */
  temporary?: string;
  limits?: Partial<EvaluationInstanceLimits>;
}>;

type Instance = {
  readonly id: string;
  /** The agent run that started it; only that run stops it. */
  readonly runId: string;
  readonly root: RootExecutionIdentity;
  state: "starting" | "ready" | "removing";
  folder?: EvaluationInstanceFolder;
  process?: InstanceProcessHandle;
  readyAt: number;
  /** Sweeps in a row that found its conversation ended. */
  endedSweeps: number;
  removal?: Promise<void>;
};

const QWEN_KEYRING: string = providerSecretId("QWEN", "apiKey");
const PACKAGE_FOLDERS = ["agents", "agent-teams"];

const unavailable = () => new EvaluationInstanceRefusal("EVALUATION_INSTANCE_UNAVAILABLE",
  "Evaluation instances are not available here.");
const notFound = (instanceId: string) => new EvaluationInstanceRefusal("EVALUATION_INSTANCE_NOT_FOUND",
  `There is no evaluation instance '${instanceId}' that you started. It may already be removed.`);
const startFailed = (reason: string) => new EvaluationInstanceRefusal("EVALUATION_INSTANCE_START_FAILED", reason);
const invalidPackage = (reason: string) => new EvaluationInstanceRefusal("EVALUATION_INSTANCE_PACKAGE_INVALID", reason);

const isFolder = (target: string): boolean => {
  try { return fs.statSync(target).isDirectory(); }
  catch { return false; }
};

const checkedPackages = (folders: readonly string[]): string[] => {
  if (!folders.length) throw invalidPackage("Give at least one agent package folder.");
  return folders.map((folder) => {
    if (!path.isAbsolute(folder)) throw invalidPackage(`'${folder}' is not an absolute path.`);
    if (!isFolder(folder)) throw invalidPackage(`'${folder}' is not a folder.`);
    if (!PACKAGE_FOLDERS.some((name) => isFolder(path.join(folder, name)))) {
      throw invalidPackage(`'${folder}' is not an agent package: it has no 'agents' or 'agent-teams' folder.`);
    }
    return path.resolve(folder);
  });
};

const newSince = (before: readonly LoadedDefinition[], after: readonly LoadedDefinition[]): LoadedDefinition[] => {
  const known = new Set(before.map((definition) => definition.id));
  return after.filter((definition) => !known.has(definition.id));
};

/** Settles when `work` does, or after `ms`; never rejects. */
const atMost = (work: Promise<unknown>, ms: number): Promise<void> => new Promise((resolve) => {
  const timer = setTimeout(resolve, Math.max(0, ms));
  const done = () => { clearTimeout(timer); resolve(); };
  work.then(done, done);
});

/** Why the instance did not take a key: its reason, or that no answer came. */
const reasonOf = (work: Promise<string | null>): Promise<string | null> => work.catch((error: unknown) =>
  (error as Error)?.name === "TimeoutError" ? "Not confirmed in time; the key may work." : "The instance did not answer.");

export class EvaluationInstances {
  private readonly instances = new Map<string, Instance>();
  private readonly limits: EvaluationInstanceLimits;
  private sweepTimer: NodeJS.Timeout | null = null;
  private sweeping = false;
  private closed = false;

  constructor(private readonly dependencies: EvaluationInstancesDependencies) {
    this.limits = { ...EVALUATION_INSTANCE_LIMITS, ...dependencies.limits };
  }

  async start(runId: string, agentPackages: readonly string[]): Promise<StartedEvaluationInstance> {
    if (this.closed || this.dependencies.isRelayed()) throw unavailable();
    const root = await this.dependencies.caller.rootOf(runId);
    if (!root) throw unavailable();
    const packages = checkedPackages(agentPackages);
    const nodeId = await this.dependencies.nodeId();
    // Checked and registered in one step, so calls at the same time can't pass the limit.
    if (this.instances.size >= this.limits.atOnce) {
      throw new EvaluationInstanceRefusal("EVALUATION_INSTANCE_LIMIT_REACHED",
        `This node already has ${this.limits.atOnce} evaluation instances. Stop one first.`);
    }
    const instance: Instance = {
      id: `ei_${randomBytes(5).toString("hex")}`, runId, root, state: "starting", readyAt: 0, endedSweeps: 0,
    };
    this.instances.set(instance.id, instance);

    const deadline = Date.now() + this.limits.startMs;
    const work = this.bringUp(instance, nodeId, packages, deadline);
    let timer: NodeJS.Timeout | undefined;
    const expired = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(startFailed(
        `The instance was not ready within ${this.limits.startMs / 1000} seconds.`)), this.limits.startMs);
    });
    try {
      return await Promise.race([work, expired]);
    } catch (error) {
      work.catch(() => undefined);
      const log = instance.folder?.logTail();
      const removal = this.remove(instance);
      // A refused start leaves nothing behind; the answer waits for that, but never past the time a start may take.
      await atMost(removal, deadline - Date.now());
      if (error instanceof EvaluationInstanceRefusal && error.code !== "EVALUATION_INSTANCE_START_FAILED") throw error;
      const reason = error instanceof Error ? error.message : String(error);
      throw startFailed(log ? `${reason}\nThe last lines of the instance's log:\n${log}` : reason);
    } finally {
      clearTimeout(timer);
    }
  }

  async stop(runId: string, instanceId: string): Promise<void> {
    const instance = this.instances.get(instanceId);
    if (!instance || instance.runId !== runId || instance.state === "starting") throw notFound(instanceId);
    await this.remove(instance);
  }

  /** At the app's start: removes what an earlier run of this server left, and begins to look for forgotten instances. */
  async sweepAtStart(): Promise<void> {
    if (this.closed) return;
    this.sweepTimer ??= setInterval(() => void this.sweep(), this.limits.sweepMs);
    this.sweepTimer.unref();
    const nodeId = await this.dependencies.nodeId();
    const left = EvaluationInstanceFolder.leftBy(nodeId, this.dependencies.temporary)
      .filter((folder) => !this.instances.has(folder.instanceId));
    await Promise.all(left.map(async (folder) => {
      try {
        const record = folder.readRecord();
        if (record) await (this.dependencies.endLeft ?? endLeftInstanceProcess)(record.pid, folder.root, this.limits.stopMs);
        await this.clear(folder);
      } catch (error) {
        console.warn("EVALUATION_INSTANCE_NOT_REMOVED", { instanceId: folder.instanceId, reason: String(error) });
      }
    }));
  }

  /** Every minute: removes an instance whose conversation has ended, or in which nothing was written for long. */
  async sweep(): Promise<void> {
    if (this.sweeping || this.closed) return;
    this.sweeping = true;
    try {
      await Promise.all([...this.instances.values()].filter((instance) => instance.state === "ready").map(async (instance) => {
        try {
          let ended = false;
          try { ended = await this.dependencies.caller.hasEnded(instance.root); }
          catch (error) { console.warn("EVALUATION_INSTANCE_CONVERSATION_UNKNOWN", { instanceId: instance.id, reason: String(error) }); }
          instance.endedSweeps = ended ? instance.endedSweeps + 1 : 0;
          const changed = await this.dependencies.runRecords.newestChange(instance.folder!.memoryFolder);
          const idle = Date.now() - Math.max(changed, instance.readyAt) >= this.limits.idleMs;
          // Twice in a row: a conversation reads as ended for a moment while it is changed.
          if ((instance.endedSweeps >= 2 || idle) && instance.state === "ready") void this.remove(instance);
        } catch (error) {
          console.warn("EVALUATION_INSTANCE_NOT_CHECKED", { instanceId: instance.id, reason: String(error) });
        }
      }));
    } finally {
      this.sweeping = false;
    }
  }

  /** The app closes: all instances are removed at once; what is left after the limit goes at the next start. */
  async close(): Promise<void> {
    this.closed = true;
    if (this.sweepTimer) clearInterval(this.sweepTimer);
    this.sweepTimer = null;
    await atMost(Promise.all([...this.instances.values()].map((instance) => this.remove(instance))), this.limits.closeMs);
  }

  private async bringUp(instance: Instance, nodeId: string, packages: readonly string[], deadline: number): Promise<StartedEvaluationInstance> {
    const { dependencies, limits } = this;
    const folder = EvaluationInstanceFolder.create(nodeId, instance.id, dependencies.temporary);
    instance.folder = folder;
    const credential = `own_${randomBytes(32).toString("base64url")}`;
    folder.writeCredential(credential);
    folder.writeNodeJsProgram(dependencies.program);

    // Read while the server starts.
    const keysRead = dependencies.modelAccess.keys();
    keysRead.catch(() => undefined);

    const port = await freeLocalPort();
    const { env, antigravityScript, antigravityHome } = dependencies.modelAccess.environment({
      address: localAddress(port), credential, electron: dependencies.program.electron,
      antigravityProgramFile: folder.antigravityProgram,
    });
    if (antigravityScript) folder.writeAntigravityProgram(antigravityScript);
    this.assertStarting(instance);
    const launch = dependencies.launch ?? ((input) => EvaluationInstanceProcess.start(input));
    const server = launch({
      program: dependencies.program, port, dataFolder: folder.dataFolder, logFile: folder.logFile, env, stopMs: limits.stopMs,
    });
    instance.process = server;
    if (server.pid !== undefined) folder.writeRecord({ pid: server.pid, vendorFolders: vendorFoldersOf(env, antigravityHome) });
    void server.ended.then(() => { if (instance.state === "ready") void this.remove(instance); });
    await server.healthy(deadline);

    const api = (dependencies.connect ?? ((address, key) => new EvaluationInstanceClient(address, key)))(server.address, credential);
    const loaded = await this.load(instance, api, await keysRead, packages, deadline);

    if (await dependencies.caller.hasEnded(instance.root)) throw startFailed("The conversation that asked for the instance has ended.");
    this.assertStarting(instance);
    instance.state = "ready";
    instance.readyAt = Date.now();
    return {
      instanceId: instance.id,
      address: server.address,
      credentialFile: folder.credentialFile,
      nodeJsProgram: folder.nodeJsProgram,
      memoryFolder: folder.memoryFolder,
      ...loaded,
    };
  }

  /**
   * Puts the keys in and loads the packages. The instance's Key Vault makes one change after another and asks Qwen
   * inside its turn, so a key that asks a provider comes after the packages and waits behind no other.
   */
  private async load(
    instance: Instance, api: InstanceApi, read: ModelKeys, packages: readonly string[], deadline: number,
  ): Promise<Pick<StartedEvaluationInstance, "agents" | "teams" | "keysNotCopied">> {
    const notCopied: KeyNotCopied[] = [...read.notCopied];
    const left = () => Math.max(1, deadline - Date.now());
    const keyLimit = () => Math.min(this.limits.keyAnswerMs, left());
    const add = async (key: ModelKeys["keys"][number]) => {
      const reason = await reasonOf(api.addKey(key.keyring, {
        label: key.label, value: key.value.revealToTrustedConsumer(), baseUrl: key.baseUrl, servingConfig: key.servingConfig,
      }, keyLimit()));
      if (reason) notCopied.push({ key: key.name, reason });
    };

    for (const key of read.keys.filter(({ keyring }) => keyring !== QWEN_KEYRING)) {
      this.assertStarting(instance);
      await add(key);
    }

    const before = await api.definitions(left());
    for (const folder of packages) {
      this.assertStarting(instance);
      await api.importPackage(folder, left()).catch((error: unknown) => {
        if ((error as Error)?.name === "TimeoutError") throw error;
        throw invalidPackage(`'${folder}' can't be loaded: ${(error as Error)?.message ?? String(error)}`);
      });
    }
    const after = await api.definitions(left());

    await Promise.all([
      ...read.keys.filter(({ keyring }) => keyring === QWEN_KEYRING).map(add),
      ...read.providers.map(async (provider) => {
        const reason = await reasonOf(api.addCustomProvider(
          { name: provider.name, baseUrl: provider.baseUrl, apiKey: provider.apiKey.revealToTrustedConsumer() }, keyLimit()));
        if (reason) notCopied.push({ key: provider.name, reason });
      }),
    ]);

    return {
      agents: newSince(before.agents, after.agents),
      teams: newSince(before.teams, after.teams),
      ...(notCopied.length ? { keysNotCopied: notCopied } : {}),
    };
  }

  private assertStarting(instance: Instance): void {
    if (instance.state !== "starting") throw startFailed("The instance was removed while it started.");
  }

  /** The one way an instance goes: its process ends, then its test chats, then its folder. */
  private remove(instance: Instance): Promise<void> {
    instance.state = "removing";
    instance.removal ??= (async () => {
      try {
        await instance.process?.stop();
        if (instance.folder) await this.clear(instance.folder);
      } catch (error) {
        console.warn("EVALUATION_INSTANCE_NOT_REMOVED", { instanceId: instance.id, reason: String(error) });
      } finally {
        this.instances.delete(instance.id);
      }
    })();
    return instance.removal;
  }

  private async clear(folder: EvaluationInstanceFolder): Promise<void> {
    const record = folder.readRecord();
    if (record) {
      try {
        await this.dependencies.vendorChats.remove(
          folder.instanceId, await this.dependencies.runRecords.chats(folder.memoryFolder), record.vendorFolders);
      } catch (error) {
        console.warn("EVALUATION_INSTANCE_CHATS_LEFT", { instanceId: folder.instanceId, reason: String(error) });
      }
    }
    folder.remove();
  }
}

/** The process binding the built-in tools find the instances through; not set without the Studio. */
let bound: EvaluationInstances | null = null;
export const setEvaluationInstances = (instances: EvaluationInstances | null): void => { bound = instances; };
export const findEvaluationInstances = (): EvaluationInstances | null => bound;
