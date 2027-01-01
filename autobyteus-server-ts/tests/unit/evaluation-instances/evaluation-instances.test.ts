import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAgentRootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { EvaluationInstanceFolder } from "../../../src/evaluation-instances/evaluation-instance-folder.js";
import type { InstanceApi } from "../../../src/evaluation-instances/evaluation-instance-contents.js";
import type { ModelKeys } from "../../../src/evaluation-instances/evaluation-instance-model-access.js";
import {
  EvaluationInstances, type EvaluationInstancesDependencies, type InstanceProcessHandle,
} from "../../../src/evaluation-instances/evaluation-instances.js";

/** The owner with the instance's server, its API and the node around it faked; its folders are real. */

const NODE_ID = "srv_unit";
const RUN = "run_builder";
const PID = 4_242;

type FakeServer = InstanceProcessHandle & { end: () => void; stopped: boolean };

const fakeServer = (address: string, healthy: () => Promise<void>): FakeServer => {
  let end!: () => void;
  const ended = new Promise<void>((resolve) => { end = resolve; });
  const server: FakeServer = {
    address, pid: PID, ended, end, stopped: false, healthy,
    stop: async () => { server.stopped = true; end(); },
  };
  return server;
};

let temporary: string;
let packageFolder: string;
let calls: string[];
let servers: FakeServer[];
let healthy: () => Promise<void>;
let api: InstanceApi;
let keys: ModelKeys;
let rootAnswers: (runId: string) => ReturnType<EvaluationInstancesDependencies["caller"]["rootOf"]>;
let ended: () => Promise<boolean>;
let changedAt: number;
let endedLeft: Array<{ pid: number; folder: string }>;
let launched: Array<Parameters<NonNullable<EvaluationInstancesDependencies["launch"]>>[0]>;
let prepared: Array<Parameters<EvaluationInstancesDependencies["sandbox"]["prepare"]>[0]>;
let sandbox: (folder: EvaluationInstanceFolder) => ReturnType<EvaluationInstancesDependencies["sandbox"]["prepare"]>;

const root = createAgentRootExecutionIdentity(RUN);
const secret = (value: string) => SecretValue.fromString(value);
const key = (keyring: string, name: string) => ({ keyring, name, label: `${name} key`, value: secret(`value-of-${keyring}`) });

const build = (overrides: Partial<EvaluationInstancesDependencies> = {}) => new EvaluationInstances({
  nodeId: async () => NODE_ID,
  isRelayed: () => false,
  caller: { rootOf: (runId) => rootAnswers(runId), hasEnded: () => ended() },
  modelAccess: {
    keys: async () => keys,
    environment: ({ address, credential }) => ({
      env: { AUTOBYTEUS_SERVER_HOST: address, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential },
      antigravityScript: null,
      antigravityCommand: null,
    }),
  },
  sandbox: { prepare: async (input) => { prepared.push(input); return await sandbox(input.folder); } },
  runRecords: { newestChange: async () => changedAt },
  program: { execPath: process.execPath, serverFile: "/unused/dist/app.js", electron: false },
  appVersion: "9.8.7",
  launch: (input) => {
    calls.push("launch");
    launched.push(input);
    const server = fakeServer(`http://127.0.0.1:${input.port}`, healthy);
    servers.push(server);
    return server;
  },
  connect: () => api,
  endLeft: async (pid, folder) => { endedLeft.push({ pid, folder }); },
  temporary,
  ...overrides,
});

const folders = () => EvaluationInstanceFolder.leftBy(NODE_ID, temporary);
/** The own temporary folders still there, of the instances whose sandbox was prepared; on the Mac they lie elsewhere. */
const temporaryFoldersLeft = () => prepared.map((each) => each.folder.temporaryFolder).filter((each) => fs.existsSync(each));
const code = (value: string) => expect.objectContaining({ code: value });
const unavailable = (reason: string) => expect.objectContaining(
  { code: "EVALUATION_INSTANCE_UNAVAILABLE", message: expect.stringContaining(reason) });

beforeEach(() => {
  temporary = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "evaluation-instances-test-")));
  packageFolder = path.join(temporary, "package");
  fs.mkdirSync(path.join(packageFolder, "agents"), { recursive: true });
  calls = []; servers = []; endedLeft = []; launched = []; prepared = [];
  sandbox = async (folder) => ({ launcher: folder.launcher, env: { TMPDIR: folder.temporaryFolder } });
  healthy = async () => undefined;
  keys = { keys: [], providers: [], notCopied: [] };
  rootAnswers = async () => root;
  ended = async () => false;
  changedAt = 0;
  let imported = false;
  api = {
    addKey: async (keyring) => { calls.push(`key:${keyring}`); return null; },
    addCustomProvider: async (provider) => { calls.push(`provider:${provider.name}`); return null; },
    importPackage: async (folder) => { calls.push(`import:${path.basename(folder)}`); imported = true; },
    definitions: async () => ({
      agents: [{ id: "built-in", name: "Built in" }, ...(imported ? [{ id: "checker", name: "Checker" }] : [])],
      teams: imported ? [{ id: "team", name: "Team", loadIssue: "team.md can't be read." }] : [],
      orgs: imported ? [{ id: "org", name: "Org", loadIssue: "org.md can't be read." }] : [],
    }),
  };
});

afterEach(() => {
  vi.useRealTimers();
  // An instance's temporary folder can lie outside `temporary`.
  for (const nodeId of [NODE_ID, "srv_other"]) {
    for (const folder of EvaluationInstanceFolder.leftBy(nodeId, temporary)) folder.remove();
  }
  fs.rmSync(temporary, { recursive: true, force: true });
});

describe("starting an evaluation instance", () => {
  it("answers where the instance is and only what the packages brought", async () => {
    const instances = build();
    const started = await instances.start(RUN, [packageFolder]);

    expect(started.instanceId).toMatch(/^ei_[0-9a-f]{10}$/);
    expect(started.address).toBe(servers[0]!.address);
    expect(started.agents).toEqual([{ id: "checker", name: "Checker" }]);
    expect(started.teams).toEqual([{ id: "team", name: "Team", loadIssue: "team.md can't be read." }]);
    expect(started.orgs).toEqual([{ id: "org", name: "Org", loadIssue: "org.md can't be read." }]);
    expect(started).not.toHaveProperty("keysNotCopied");
    expect(started.appVersion).toBe("9.8.7");
    expect(started.agentPackages).toEqual([packageFolder]);

    const [folder] = folders();
    expect(started.credentialFile).toBe(folder!.credentialFile);
    expect(started.memoryFolder).toBe(folder!.memoryFolder);
    expect(fs.statSync(folder!.root).mode & 0o777).toBe(0o700);
    expect(fs.statSync(folder!.credentialFile).mode & 0o777).toBe(0o600);
    expect(fs.readFileSync(folder!.credentialFile, "utf8")).toMatch(/^own_[A-Za-z0-9_-]{43}$/);
    expect(JSON.stringify(started)).not.toContain(fs.readFileSync(folder!.credentialFile, "utf8"));
    expect(folder!.readRecord()).toEqual({ pid: PID });
    await instances.close();
  });

  it("writes the whole answer into a file of the instance, for this user only, which goes with it", async () => {
    keys = { keys: [key("provider.deepseek.api-key", "DeepSeek")], providers: [], notCopied: [] };
    const instances = build();
    const started = await instances.start(RUN, [packageFolder]);

    const [folder] = folders();
    expect(started.answerFile).toBe(folder!.answerFile);
    expect(path.dirname(started.answerFile)).toBe(folder!.root);
    expect(fs.statSync(started.answerFile).mode & 0o777).toBe(0o600);
    const written = fs.readFileSync(started.answerFile, "utf8");
    expect(JSON.parse(written)).toEqual(started);
    expect(written).not.toContain(fs.readFileSync(folder!.credentialFile, "utf8"));
    expect(written).not.toContain("value-of-provider.deepseek.api-key");

    await instances.stop(RUN, started.instanceId);
    expect(fs.existsSync(started.answerFile)).toBe(false);
  });

  it("leaves the version out for a server run from source", async () => {
    const instances = build({ appVersion: null });
    const started = await instances.start(RUN, [packageFolder]);
    expect(started).not.toHaveProperty("appVersion");
    expect(JSON.parse(fs.readFileSync(started.answerFile, "utf8"))).not.toHaveProperty("appVersion");
    await instances.close();
  });

  it("is a failed start when the answer can't be written, and leaves nothing behind", async () => {
    api.definitions = async () => {
      const [folder] = folders();
      // A folder where the file belongs, so that the write fails.
      fs.mkdirSync(folder!.answerFile, { recursive: true });
      return { agents: [], teams: [], orgs: [] };
    };
    await expect(build().start(RUN, [packageFolder])).rejects.toEqual(code("EVALUATION_INSTANCE_START_FAILED"));
    expect(folders()).toEqual([]);
  });

  it("starts with a package that has only Agent Orgs, and names each folder as it will load it", async () => {
    const orgsOnly = path.join(temporary, "orgs-only");
    fs.mkdirSync(path.join(orgsOnly, "agent-orgs"), { recursive: true });
    const instances = build();
    const started = await instances.start(RUN, [`${orgsOnly}/`, packageFolder]);
    expect(started.agentPackages).toEqual([orgsOnly, packageFolder]);
    expect(started.orgs).toEqual([{ id: "org", name: "Org", loadIssue: "org.md can't be read." }]);
    expect(calls).toContain("import:orgs-only");
    await instances.close();
  });

  it("starts the server in the sandbox, answers the work folder and says nothing about the sandbox", async () => {
    const instances = build();
    const started = await instances.start(RUN, [packageFolder]);

    const [folder] = folders();
    expect(launched).toHaveLength(1);
    expect(launched[0]!.launcher).toBe(folder!.launcher);
    expect(launched[0]!.env).toMatchObject({ AUTOBYTEUS_SERVER_HOST: expect.any(String), TMPDIR: folder!.temporaryFolder });
    expect(prepared).toEqual([expect.objectContaining({
      packages: [packageFolder], programFiles: [], env: expect.not.objectContaining({ TMPDIR: folder!.temporaryFolder }),
    })]);
    expect(prepared[0]!.folder.root).toBe(folder!.root);
    expect(started.workFolder).toBe(folder!.workFolder);
    expect(fs.statSync(folder!.workFolder).mode & 0o777).toBe(0o700);
    expect(fs.statSync(folder!.temporaryFolder).isDirectory()).toBe(true);
    expect(started).not.toHaveProperty("withoutSandbox");
    await instances.close();
  });

  it("starts without a sandbox when none can be made, and says why", async () => {
    sandbox = async () => ({ withoutSandbox: "bwrap: not found" });
    const instances = build();
    const started = await instances.start(RUN, [packageFolder]);

    expect(started.withoutSandbox).toBe("bwrap: not found");
    expect(started.workFolder).toBe(folders()[0]!.workFolder);
    expect(launched[0]!.launcher).toBeNull();
    expect(launched[0]!.env).not.toHaveProperty("TMPDIR");
    await instances.close();
  });

  it("gives the sandbox the program an added Antigravity account runs", async () => {
    const instances = build({
      modelAccess: {
        keys: async () => keys,
        environment: () => ({ env: {}, antigravityScript: "#!/bin/sh\n", antigravityCommand: "/opt/agy" }),
      },
    });
    await instances.start(RUN, [packageFolder]);
    expect(prepared[0]!.programFiles).toEqual(["/opt/agy"]);
    await instances.close();
  });

  it("starts no server when the app closes while the sandbox is prepared", async () => {
    let instances!: EvaluationInstances;
    let closing: Promise<void> | undefined;
    sandbox = async () => { closing = instances.close(); return { withoutSandbox: "removed meanwhile" }; };
    instances = build();
    await expect(instances.start(RUN, [packageFolder])).rejects.toEqual(code("EVALUATION_INSTANCE_START_FAILED"));
    await closing;
    expect(servers).toEqual([]);
    expect(folders()).toEqual([]);
  });

  it("gives a program file that runs a script with this node's program", async () => {
    const instances = build();
    const started = await instances.start(RUN, [packageFolder]);
    const script = path.join(temporary, "say.mjs");
    fs.writeFileSync(script, "process.stdout.write(process.argv.slice(2).join(' '))");

    const { spawnSync } = await import("node:child_process");
    const ran = spawnSync(started.nodeJsProgram, [script, "it's", "one word"], { encoding: "utf8", env: {} });
    expect(ran.stdout).toBe("it's one word");
    await instances.close();
  });

  it.each([
    ["this node takes its models from another node's relay", { isRelayed: () => true }, "from another node's relay"],
    ["the agent has no conversation here", { caller: { rootOf: async () => null, hasEnded: async () => false } },
      "no conversation that could be stopped or deleted"],
  ])("refuses as not available, and says why, when %s", async (_why, overrides, reason) => {
    await expect(build(overrides).start(RUN, [packageFolder])).rejects.toEqual(unavailable(reason));
    expect(calls).toEqual([]);
    expect(folders()).toEqual([]);
  });

  it("refuses package folders that are no agent packages, before anything is made", async () => {
    const instances = build();
    const plain = path.join(temporary, "plain");
    fs.mkdirSync(plain);
    const file = path.join(temporary, "file");
    fs.writeFileSync(file, "");
    for (const wrong of [[], ["relative/package"], [path.join(temporary, "missing")], [file], [plain], [packageFolder, plain]]) {
      await expect(instances.start(RUN, wrong)).rejects.toEqual(code("EVALUATION_INSTANCE_PACKAGE_INVALID"));
    }
    // The refusal names the folder, whatever is wrong with it.
    for (const folder of ["relative/package", plain]) {
      await expect(instances.start(RUN, [folder])).rejects.toThrow(`'${folder}': Agent package`);
    }
    expect(calls).toEqual([]);
    expect(folders()).toEqual([]);
  });

  it("refuses the seventh instance, also when all are asked for at the same time", async () => {
    const instances = build();
    const answers = await Promise.allSettled(Array.from({ length: 8 }, () => instances.start(RUN, [packageFolder])));
    expect(answers.filter((answer) => answer.status === "fulfilled")).toHaveLength(6);
    for (const answer of answers.filter((each): each is PromiseRejectedResult => each.status === "rejected")) {
      expect(answer.reason).toEqual(code("EVALUATION_INSTANCE_LIMIT_REACHED"));
    }
    expect(folders()).toHaveLength(6);
    await instances.close();
  });

  it("tells a full node's caller how many are its conversation's, and that it waits when it has none", async () => {
    const roots: Record<string, string> = { [RUN]: RUN, run_reviewer: RUN, run_other: "run_other", run_third: "run_third" };
    rootAnswers = async (runId) => createAgentRootExecutionIdentity(roots[runId]!);
    const instances = build();
    for (const runId of [RUN, RUN, RUN, RUN, "run_other", "run_other"]) await instances.start(runId, [packageFolder]);
    const full = (own: number) => ({
      code: "EVALUATION_INSTANCE_LIMIT_REACHED",
      message: `This node already has 6 evaluation instances, ${own} of them from this conversation. `
        + "Stop one of those when its test is done. If you have none to stop, wait: the others go when their tests are done. "
        + "Try again every few minutes, for up to an hour, and tell the user that you are waiting. "
        + "A full node is no reason to give up the test.",
    });

    await expect(instances.start(RUN, [packageFolder])).rejects.toMatchObject(full(4));
    // Another run of the same conversation counts them too: the count is the conversation's, not the run's.
    await expect(instances.start("run_reviewer", [packageFolder])).rejects.toMatchObject(full(4));
    await expect(instances.start("run_other", [packageFolder])).rejects.toMatchObject(full(2));
    await expect(instances.start("run_third", [packageFolder])).rejects.toMatchObject(full(0));
    expect(folders()).toHaveLength(6);
    await instances.close();
  });

  it("refuses a package the instance can't load and leaves nothing behind", async () => {
    api.importPackage = async () => { throw new Error("agent.md has no name."); };
    await expect(build().start(RUN, [packageFolder])).rejects.toMatchObject({
      code: "EVALUATION_INSTANCE_PACKAGE_INVALID", message: expect.stringContaining("agent.md has no name."),
    });
    expect(servers[0]!.stopped).toBe(true);
    expect(folders()).toEqual([]);
    expect(prepared).toHaveLength(1);
    expect(temporaryFoldersLeft()).toEqual([]);
  });

  it("names the last log lines when the server does not come up, and leaves nothing behind", async () => {
    healthy = async () => {
      const [folder] = folders();
      fs.writeFileSync(folder!.logFile, "Migration 12 failed\n");
      throw new Error("The instance's server ended while starting.");
    };
    await expect(build().start(RUN, [packageFolder])).rejects.toMatchObject({
      code: "EVALUATION_INSTANCE_START_FAILED", message: expect.stringContaining("Migration 12 failed"),
    });
    expect(folders()).toEqual([]);
    expect(prepared).toHaveLength(1);
    expect(temporaryFoldersLeft()).toEqual([]);
  });

  it("is refused when it takes too long, and what it started is removed", async () => {
    healthy = () => new Promise<void>(() => undefined);
    const instances = build({ limits: { startMs: 150 } });
    const began = Date.now();
    await expect(instances.start(RUN, [packageFolder])).rejects.toEqual(code("EVALUATION_INSTANCE_START_FAILED"));
    expect(Date.now() - began).toBeLessThan(5_000);
    await vi.waitFor(() => expect(folders()).toEqual([]));
    expect(prepared).toHaveLength(1);
    expect(temporaryFoldersLeft()).toEqual([]);
    expect(servers[0]!.stopped).toBe(true);
  });

  it("does nothing more for a start that was already refused, when a slow step ends later", async () => {
    let answerKeys!: () => void;
    const slowKeys = new Promise<ModelKeys>((resolve) => { answerKeys = () => resolve(keys); });
    const instances = build({
      limits: { startMs: 100 },
      modelAccess: {
        keys: () => slowKeys,
        environment: () => ({ env: {}, antigravityScript: null, antigravityCommand: null }),
      },
    });
    await expect(instances.start(RUN, [packageFolder])).rejects.toEqual(code("EVALUATION_INSTANCE_START_FAILED"));
    keys = { keys: [key("provider.openai.api-key", "OpenAI")], providers: [], notCopied: [] };
    answerKeys();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(calls).toEqual(["launch"]);
    expect(servers[0]!.stopped).toBe(true);
    expect(folders()).toEqual([]);
  });

  it("starts no server when the app closes while it prepares one", async () => {
    let instances!: EvaluationInstances;
    let closing: Promise<void> | undefined;
    instances = build({
      modelAccess: {
        keys: async () => keys,
        environment: () => {
          closing = instances.close();
          return { env: {}, antigravityScript: null, antigravityCommand: null };
        },
      },
    });
    await expect(instances.start(RUN, [packageFolder])).rejects.toEqual(code("EVALUATION_INSTANCE_START_FAILED"));
    await closing;
    expect(servers).toEqual([]);
    expect(folders()).toEqual([]);
  });

  it("is refused when the conversation ended while it started", async () => {
    ended = async () => true;
    await expect(build().start(RUN, [packageFolder])).rejects.toEqual(code("EVALUATION_INSTANCE_START_FAILED"));
    expect(servers[0]!.stopped).toBe(true);
    expect(folders()).toEqual([]);
  });
});

describe("the keys of an instance", () => {
  it("puts keys in one after another, then loads the packages, then asks the providers that answer slowly", async () => {
    keys = {
      keys: [key("provider.qwen.api-key", "Qwen"), key("provider.openai.api-key", "OpenAI"), key("provider.xai.api-key", "xAI")],
      providers: [{ name: "My provider", baseUrl: "http://localhost:1", apiKey: secret("value-of-custom") }],
      notCopied: [{ key: "Mistral", reason: "It could not be read." }],
    };
    api.addKey = async (keyring, given) => {
      calls.push(`key:${keyring}`);
      expect(given.value).toBe(`value-of-${keyring}`);
      if (keyring === "provider.xai.api-key") return "The provider refused this key.";
      if (keyring === "provider.qwen.api-key") throw Object.assign(new Error("late"), { name: "TimeoutError" });
      return null;
    };
    const instances = build();
    const started = await instances.start(RUN, [packageFolder]);

    expect(calls).toEqual([
      "launch", "key:provider.openai.api-key", "key:provider.xai.api-key", "import:package",
      "key:provider.qwen.api-key", "provider:My provider",
    ]);
    expect(started.keysNotCopied).toEqual([
      { key: "Mistral", reason: "It could not be read." },
      { key: "xAI", reason: "The provider refused this key." },
      { key: "Qwen", reason: "Not confirmed in time; the key may work." },
    ]);
    expect(JSON.stringify(started)).not.toContain("value-of-");
    await instances.close();
  });
});

describe("removing an instance", () => {
  const started = async (instances: EvaluationInstances) => (await instances.start(RUN, [packageFolder])).instanceId;

  it("is stopped by the run that started it: process and folder go", async () => {
    const instances = build();
    const instanceId = await started(instances);

    await expect(instances.stop("run_other", instanceId)).rejects.toEqual(code("EVALUATION_INSTANCE_NOT_FOUND"));
    await expect(instances.stop(RUN, "ei_0000000000")).rejects.toEqual(code("EVALUATION_INSTANCE_NOT_FOUND"));
    expect(folders()).toHaveLength(1);
    expect(servers[0]!.stopped).toBe(false);
    const { root: folderRoot, temporaryFolder } = folders()[0]!;

    await instances.stop(RUN, instanceId);
    expect(servers[0]!.stopped).toBe(true);
    expect(folders()).toEqual([]);
    expect([fs.existsSync(folderRoot), fs.existsSync(temporaryFolder)]).toEqual([false, false]);
    await expect(instances.stop(RUN, instanceId)).rejects.toEqual(code("EVALUATION_INSTANCE_NOT_FOUND"));
  });

  it("goes when its server ends by itself", async () => {
    const instances = build();
    await started(instances);
    servers[0]!.end();
    await vi.waitFor(() => expect(folders()).toEqual([]));
  });

  it("goes when two sweeps in a row find the conversation ended", async () => {
    let isEnded = false;
    ended = async () => isEnded;
    changedAt = Date.now() + 1_000;
    const instances = build();
    await started(instances);

    isEnded = true;
    await instances.sweep();
    isEnded = false;
    await instances.sweep();
    isEnded = true;
    await instances.sweep();
    expect(folders()).toHaveLength(1);
    await instances.sweep();
    await vi.waitFor(() => expect(folders()).toEqual([]));
  });

  it("stays while the question about its conversation fails", async () => {
    const instances = build();
    await started(instances);
    ended = async () => { throw new Error("history unreadable"); };
    await instances.sweep();
    await instances.sweep();
    expect(folders()).toHaveLength(1);
    await instances.close();
  });

  it("goes when nothing was written in it for the idle time, not before", async () => {
    const instances = build({ limits: { idleMs: 60_000 } });
    await started(instances);
    const now = Date.now();
    vi.useFakeTimers({ toFake: ["Date"] });

    vi.setSystemTime(now + 61_000);
    changedAt = now + 30_000;
    await instances.sweep();
    expect(folders()).toHaveLength(1);

    vi.setSystemTime(now + 91_000);
    await instances.sweep();
    await vi.waitFor(() => expect(folders()).toEqual([]));
  });

  it("all go when the app closes, and a closed app starts none", async () => {
    const instances = build();
    await started(instances);
    await started(instances);
    await instances.close();
    expect(servers.map((server) => server.stopped)).toEqual([true, true]);
    expect(folders()).toEqual([]);
    await expect(instances.start(RUN, [packageFolder])).rejects.toEqual(unavailable("this AutoByteus is closing"));
  });

  it("does not hold up a closing app for an instance that will not end", async () => {
    const instances = build({ limits: { closeMs: 100 } });
    await started(instances);
    servers[0]!.stop = () => new Promise<void>(() => undefined);
    const began = Date.now();
    await instances.close();
    expect(Date.now() - began).toBeLessThan(2_000);
  });

  it("removes at the next start what an earlier run of this node left, and nothing of another node", async () => {
    const left = EvaluationInstanceFolder.create(NODE_ID, "ei_1111111111", temporary);
    left.writeRecord({ pid: 123 });
    const neverStarted = EvaluationInstanceFolder.create(NODE_ID, "ei_2222222222", temporary);
    const leftTemporary = [left.temporaryFolder, neverStarted.temporaryFolder];
    const foreign = EvaluationInstanceFolder.create("srv_other", "ei_3333333333", temporary);

    const instances = build();
    await instances.sweepAtStart();

    expect(endedLeft).toEqual([{ pid: 123, folder: left.root }]);
    expect(fs.existsSync(left.root)).toBe(false);
    expect(fs.existsSync(neverStarted.root)).toBe(false);
    expect(leftTemporary.map((each) => fs.existsSync(each))).toEqual([false, false]);
    expect(fs.existsSync(foreign.root)).toBe(true);
    await instances.close();
  });
});
