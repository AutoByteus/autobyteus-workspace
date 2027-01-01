import { randomBytes } from "node:crypto";
import {
  sameRootExecutionIdentity, type RootExecutionIdentity,
} from "../agent-collaboration/execution/domain/root-execution-identity.js";
import {
  EVALUATION_INSTANCE_LIMITS, EvaluationInstanceRefusal,
  type EvaluationInstanceLimits, type StartedEvaluationInstance,
} from "./evaluation-instance-calls.js";
import type { EvaluationInstanceCaller } from "./evaluation-instance-caller.js";
import { EvaluationInstanceClient } from "./evaluation-instance-client.js";
import { checkedPackages, fillInstance, type InstanceApi } from "./evaluation-instance-contents.js";
import { EvaluationInstanceFolder } from "./evaluation-instance-folder.js";
import type { EvaluationInstanceModelAccess } from "./evaluation-instance-model-access.js";
import {
  endLeftInstanceProcess, EvaluationInstanceProcess, freeLocalPort, localAddress, type InstanceProgram,
} from "./evaluation-instance-process.js";
import type { EvaluationInstanceRunRecords } from "./evaluation-instance-run-records.js";
import type { EvaluationInstanceSandbox } from "./evaluation-instance-sandbox.js";

/**
 * The evaluation instances of this node (autobyteus-927): whether one may start, who may stop it and when a forgotten
 * one goes, and the order of a start and of a removal. What runs is held in memory only: after a restart nothing left
 * is usable, only removed.
 */

export type InstanceProcessHandle = Pick<EvaluationInstanceProcess, "address" | "pid" | "ended" | "healthy" | "stop">;

export type EvaluationInstancesDependencies = Readonly<{
  nodeId: () => Promise<string>;
  /** This node takes its models from another node's relay. */
  isRelayed: () => boolean;
  caller: Pick<EvaluationInstanceCaller, "rootOf" | "hasEnded">;
  modelAccess: Pick<EvaluationInstanceModelAccess, "environment" | "keys">;
  runRecords: Pick<EvaluationInstanceRunRecords, "newestChange">;
  /** What runs this node, and so also an instance. */
  program: InstanceProgram;
  /** The app's release; `null` for a server run from source. */
  appVersion: string | null;
  /** What the instance runs in (autobyteus-1050). */
  sandbox: Pick<EvaluationInstanceSandbox, "prepare">;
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

const unavailable = (reason: string) => new EvaluationInstanceRefusal("EVALUATION_INSTANCE_UNAVAILABLE",
  `Evaluation instances are not available here: ${reason}.`);
const notFound = (instanceId: string) => new EvaluationInstanceRefusal("EVALUATION_INSTANCE_NOT_FOUND",
  `There is no evaluation instance '${instanceId}' that you started. It may already be removed.`);
const startFailed = (reason: string) => new EvaluationInstanceRefusal("EVALUATION_INSTANCE_START_FAILED", reason);

/** Settles when `work` does, or after `ms`; never rejects. */
const atMost = (work: Promise<unknown>, ms: number): Promise<void> => new Promise((resolve) => {
  const timer = setTimeout(resolve, Math.max(0, ms));
  const done = () => { clearTimeout(timer); resolve(); };
  work.then(done, done);
});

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
    if (this.closed) throw unavailable("this AutoByteus is closing");
    if (this.dependencies.isRelayed()) {
      throw unavailable("this AutoByteus takes its models from another node's relay, as one inside a computer does");
    }
    const root = await this.dependencies.caller.rootOf(runId);
    if (!root) {
      throw unavailable("your run has no conversation that could be stopped or deleted, as an application's agent has none");
    }
    const packages = checkedPackages(agentPackages);
    const nodeId = await this.dependencies.nodeId();
    // Checked and registered in one step, so calls at the same time can't pass the limit.
    if (this.instances.size >= this.limits.atOnce) throw this.full(root);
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

  /**
   * The refusal of a full node says what to do, and how many are the caller's conversation's: one that has none must
   * learn that waiting is the way, not that its test can't run.
   */
  private full(root: RootExecutionIdentity): EvaluationInstanceRefusal {
    const own = [...this.instances.values()].filter((each) => sameRootExecutionIdentity(each.root, root)).length;
    return new EvaluationInstanceRefusal("EVALUATION_INSTANCE_LIMIT_REACHED",
      `This node already has ${this.limits.atOnce} evaluation instances, ${own} of them from this conversation. `
      + "Stop one of those when its test is done. If you have none to stop, wait: the others go when their tests are done. "
      + "Try again every few minutes, for up to an hour, and tell the user that you are waiting. "
      + "A full node is no reason to give up the test.");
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
        folder.remove();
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
    const { env, antigravityScript, antigravityCommand } = dependencies.modelAccess.environment({
      address: localAddress(port), credential, electron: dependencies.program.electron,
      antigravityProgramFile: folder.antigravityProgram,
    });
    if (antigravityScript) folder.writeAntigravityProgram(antigravityScript);
    const sandbox = await dependencies.sandbox.prepare({
      folder, packages, env, programFiles: antigravityCommand ? [antigravityCommand] : [],
    });
    this.assertStarting(instance);
    const launch = dependencies.launch ?? ((input) => EvaluationInstanceProcess.start(input));
    const server = launch({
      program: dependencies.program, port, dataFolder: folder.dataFolder, logFile: folder.logFile, stopMs: limits.stopMs,
      ...("launcher" in sandbox ? { launcher: sandbox.launcher, env: { ...env, ...sandbox.env } } : { launcher: null, env }),
    });
    instance.process = server;
    if (server.pid !== undefined) folder.writeRecord({ pid: server.pid });
    void server.ended.then(() => { if (instance.state === "ready") void this.remove(instance); });
    await server.healthy(deadline);

    const api = (dependencies.connect ?? ((address, key) => new EvaluationInstanceClient(address, key)))(server.address, credential);
    const loaded = await fillInstance({
      api, read: await keysRead, packages, deadline, keyAnswerMs: limits.keyAnswerMs,
      assertStarting: () => this.assertStarting(instance),
    });

    if (await dependencies.caller.hasEnded(instance.root)) throw startFailed("The conversation that asked for the instance has ended.");
    this.assertStarting(instance);
    const answer: StartedEvaluationInstance = {
      instanceId: instance.id,
      address: server.address,
      answerFile: folder.answerFile,
      ...(dependencies.appVersion ? { appVersion: dependencies.appVersion } : {}),
      agentPackages: packages,
      credentialFile: folder.credentialFile,
      nodeJsProgram: folder.nodeJsProgram,
      memoryFolder: folder.memoryFolder,
      workFolder: folder.workFolder,
      ...("withoutSandbox" in sandbox ? { withoutSandbox: sandbox.withoutSandbox } : {}),
      ...loaded,
    };
    // After the last check, so a refused start leaves no answer to use.
    folder.writeAnswer(answer);
    instance.state = "ready";
    instance.readyAt = Date.now();
    return answer;
  }

  private assertStarting(instance: Instance): void {
    if (instance.state !== "starting") throw startFailed("The instance was removed while it started.");
  }

  /** The one way an instance goes: its process ends, then its folder. */
  private remove(instance: Instance): Promise<void> {
    instance.state = "removing";
    instance.removal ??= (async () => {
      try {
        await instance.process?.stop();
        instance.folder?.remove();
      } catch (error) {
        console.warn("EVALUATION_INSTANCE_NOT_REMOVED", { instanceId: instance.id, reason: String(error) });
      } finally {
        this.instances.delete(instance.id);
      }
    })();
    return instance.removal;
  }
}

/** The process binding the built-in tools find the instances through; not set without the Studio. */
let bound: EvaluationInstances | null = null;
export const setEvaluationInstances = (instances: EvaluationInstances | null): void => { bound = instances; };
export const findEvaluationInstances = (): EvaluationInstances | null => bound;
