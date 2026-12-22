/**
 * autobyteus-910: what agents do with computers that stay, through `ComputerManager` with the real engine, Shared folders
 * list and records store, and a scripted Docker. `create_computer` with a name (DS-001): a plain computer in the user's
 * list, and what a creation that does not finish leaves. `stop_computer` (DS-002…DS-004): refused while the computer
 * starts or a command runs or waits in it, so an agent's stop never ends a command.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComputerRecordSteps } from "../../../src/computers/computer-record-steps.js";
import {
  APP_RUN, CALLER, OTHER, deferred, harness as harnessIn, named, plain, refusalOf, type Harness,
} from "./computer-manager-harness.js";

let root = "";
const harness = (overrides: Parameters<typeof harnessIn>[1] = {}) => harnessIn(fs.realpathSync(root), overrides);
const NAME = "Marketing computer";
const STAYS = "It stays in the user's list, stopped: run_in_computer starts it when it is needed.";
const RAN = { exitCode: 0 as number | null, stdout: "done\n", stderr: "", truncated: false, timedOut: false };

const made = async (h: Harness, name = NAME) => (await h.manager.create(CALLER, named(name))).computerId;
const stateOf = async (h: Harness, computerId: string) => (await h.recordOf(computerId))?.state;
const containerCalls = (h: Harness, computerId: string) => h.calls.filter((call) => call.endsWith(` ${computerId}`)).map((call) => call.split(" ")[0]);
const madeFolders = (h: Harness) => {
  const folder = path.join(h.dataDir, "computers");
  return fs.existsSync(folder) ? fs.readdirSync(folder) : [];
};
/** The one record, once a creation in flight has written it. */
const writtenId = async (h: Harness) => {
  await vi.waitFor(async () => expect(await h.records.read()).toHaveLength(1));
  return (await h.records.read())[0]!.computerId;
};
const stepsOf = (h: Harness) => (h.manager as unknown as { steps: ComputerRecordSteps }).steps;
const commandsOf = (h: Harness) => (h.manager as unknown as { commands: ReadonlyMap<string, number> }).commands;
/** Holds the records' steps: every step asked for now runs after `resolve`, in the order asked. */
const holdSteps = (h: Harness) => {
  const gate = deferred();
  void stepsOf(h).step(async () => { await gate.promise; return { value: undefined }; });
  return gate;
};
/** Holds the next wait for the computer's browser; a Stop or Delete ends it, as the real wait ends. */
const holdBrowser = (h: Harness) => {
  const browser = deferred();
  h.readiness.waitForBrowser.mockImplementationOnce(async (_id, _deadline, signal) => {
    await new Promise<void>((resolve, reject) => {
      signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
      void browser.promise.then(resolve);
    });
  });
  return browser;
};
/** Holds the next command inside the computer. */
const holdExec = (h: Harness) => {
  const exec = deferred<typeof RAN>();
  h.docker.exec.mockImplementationOnce(() => exec.promise);
  return exec;
};

beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), "computer-agent-kept-")); });
afterEach(() => { vi.restoreAllMocks(); fs.rmSync(root, { recursive: true, force: true }); });

describe("create_computer with a name (DS-001)", () => {
  it("makes a plain computer that stays, ready when the call returns; another run uses it by name, also after the node restarts", async () => {
    const h = harness();
    const tax = h.folder("Documents", "Tax 2025");
    await h.folders.add({ path: tax, name: "Tax 2025" });
    const created = await h.manager.create(CALLER, named(NAME, ["tax-2025"]));
    expect(created).toEqual({
      computerId: created.computerId,
      name: NAME,
      workspaceFolder: path.join(h.dataDir, "computers", created.computerId, "workspace"),
      sharedFolders: [{ name: "tax-2025", pathInComputer: "/home/autobyteus/shared/tax-2025", access: "read" }],
      node: null,
    });
    expect(fs.statSync(created.workspaceFolder).isDirectory()).toBe(true);
    expect(await h.recordOf(created.computerId)).toMatchObject({ owner: { kind: "user", name: NAME, folders: ["Tax 2025"] }, node: null, state: "ready" });
    expect(h.started[0]!.volumes).toEqual([{ name: `autobyteus-${created.computerId}-home`, containerPath: "/home/vncuser" }]);
    expect(await h.manager.listUsable(OTHER)).toEqual({
      computers: [{ computerId: created.computerId, name: NAME, kind: "plain", state: "running", temporary: false, folders: ["Tax 2025"] }],
    });

    const restarted = harness({ scripted: h.docker, shared: { home: h.home, dataDir: h.dataDir }, peers: h.peerDirectory });
    await restarted.manager.sweepAtStart();
    expect(await stateOf(restarted, created.computerId)).toBe("stopped");
    expect(await restarted.manager.runIn(OTHER, { computerName: "marketing computer" }, ["ls"], null)).toMatchObject({ exitCode: 0 });
    // The same container and volumes: `docker start`, nothing made again.
    expect(containerCalls(h, created.computerId).at(-1)).toBe("start");
    expect(h.started).toHaveLength(1);
  });

  it("takes a listed folder in either writing of its name, and AutoByteus-Shared, each with its access", async () => {
    const h = harness();
    await h.folders.add({ path: h.folder("Tax 2025"), name: "Tax 2025" });
    await h.folders.setAccess("Tax 2025", true);
    const created = await h.manager.create(CALLER, named(NAME, ["Tax 2025", "autobyteus-shared"]));
    expect(created.sharedFolders.map((folder) => [folder.name, folder.access])).toEqual([["tax-2025", "read, write"], ["autobyteus-shared", "read"]]);
    expect((await h.recordOf(created.computerId))?.owner).toMatchObject({ folders: ["Tax 2025", "AutoByteus-Shared"] });
  });

  it("refuses a ninth computer for the agent and the user, and with 4 running writes nothing (AC-007)", async () => {
    const h = harness();
    for (let index = 1; index <= 4; index += 1) await made(h, `Computer ${index}`);
    const full = await refusalOf(h.manager.create(CALLER, named("Fifth")));
    expect(full.code).toBe("COMPUTER_LIMIT_REACHED");
    expect(full.message).toBe("4 computers are running, the most at a time, so none was created. Stop one that is no longer needed "
      + "(stop_computer; destroy_computer for a temporary one of yours), or ask the user to stop one.");
    expect((await refusalOf(h.manager.create(CALLER, plain()))).message).toBe(full.message);
    expect(await h.records.read()).toHaveLength(4);
    expect(madeFolders(h)).toHaveLength(4);

    for (let index = 5; index <= 8; index += 1) await h.manager.createKept({ name: `Computer ${index}`, kind: "plain", folders: [] });
    const ninth = "8 computers stay on this node, the most there can be: one must be deleted first, in Settings → Extensions → Computer Engine.";
    for (const refused of [await refusalOf(h.manager.create(CALLER, named("Ninth"))), await refusalOf(h.manager.createKept({ name: "Ninth", kind: "plain", folders: [] }))]) {
      expect(refused.code).toBe("COMPUTER_KEPT_LIMIT_REACHED");
      expect(refused.message).toBe(ninth);
    }
    expect(await h.records.read()).toHaveLength(8);
    expect(madeFolders(h)).toHaveLength(8);
  });

  it("refuses what it cannot make, saying what to do; nothing is recorded, made or started (AC-005)", async () => {
    const h = harness();
    const tax = h.folder("Tax");
    const gone = h.folder("Gone");
    await h.folders.add({ path: tax, name: "Tax" });
    await h.folders.add({ path: gone, name: "Gone" });
    fs.rmSync(gone, { recursive: true });
    h.folder("AutoByteus-Shared", "Articles");
    await made(h, "Books");
    h.folder("Fresh");
    await h.folders.add({ path: path.join(fs.realpathSync(h.home), "Fresh"), name: "Fresh" });
    const records = await h.records.read();
    const [folders, containers] = [madeFolders(h), h.started.length];
    const refusedWith = async (name: string, sharedFolders: Array<{ name: string; path?: string }>, code: string, message: string | RegExp) => {
      const refusal = await refusalOf(h.manager.create(CALLER, { name, sharedFolders: sharedFolders as never, autobyteus: null }));
      expect([refusal.code, name], refusal.message).toEqual([code, name]);
      expect(refusal.message).toMatch(message);
    };
    await refusedWith("BOOKS", [], "COMPUTER_NAME_TAKEN", /^A computer named BOOKS already exists: use that one, or choose another name\.$/);
    await refusedWith("a/b", [], "COMPUTER_NAME_INVALID", /1 to 40 letters/);
    await refusedWith("By path", [{ path: tax, name: "tax" }], "COMPUTER_SHARED_FOLDER_INVALID",
      /^A computer that stays gets whole listed folders by \{name\}, without path\. For a folder inside a listed one, give the listed folder's name/);
    await refusedWith("Subfolder", [{ name: "articles" }], "COMPUTER_SHARED_FOLDER_INVALID",
      /^'articles' is a folder inside AutoByteus-Shared, and a computer that stays gets whole listed folders only: give \{name: "autobyteus-shared"\}/);
    await refusedWith("Unlisted", [{ name: "Invoices" }], "COMPUTER_SHARED_FOLDER_NOT_LISTED", /^No shared folder is named 'Invoices'\. Ask the user to add it/);
    await refusedWith("Waiting", [{ name: "Fresh" }], "COMPUTER_SHARED_FOLDER_PENDING", /is not usable yet/);
    await refusedWith("Missing", [{ name: "Gone" }], "COMPUTER_SHARED_FOLDER_INVALID", /cannot be used/);
    await refusedWith("Twice", [{ name: "Tax" }, { name: "tax" }], "COMPUTER_SHARED_FOLDER_INVALID", /used twice/);
    expect(await h.records.read()).toEqual(records);
    expect([madeFolders(h), h.started.length]).toEqual([folders, containers]);
  });

  it("an application's agents create only temporary computers, and a run that ended creates nothing (AC-004, AC-006e)", async () => {
    const h = harness();
    const app = await refusalOf(h.manager.create(APP_RUN, named(NAME)));
    expect([app.code, app.message]).toEqual(["COMPUTER_NOT_YOURS", "An application's agents create only temporary computers: leave out name."]);
    const ended = harness({ isRunActive: () => false });
    expect((await refusalOf(ended.manager.create(CALLER, named(NAME)))).code).toBe("COMPUTER_RUN_ENDED");
    for (const each of [h, ended]) {
      expect(await each.records.read()).toEqual([]);
      expect(madeFolders(each)).toEqual([]);
      expect(each.started).toEqual([]);
    }
  });
});

describe("a named creation that does not finish (AC-006)", () => {
  it("a start that fails, an engine that does not start or folders that cannot be made: nothing is left, the place is free (a)", async () => {
    const h = harness();
    // Another computer keeps the engine running, so the failed one's container and volume go at once.
    await h.manager.create(CALLER, plain());
    h.readiness.waitForBrowser.mockRejectedValueOnce(new Error("Chromium never answered"));
    const failed = await refusalOf(h.manager.create(CALLER, named(NAME)));
    expect([failed.code, failed.message]).toEqual(["COMPUTER_START_FAILED", `${NAME} could not start: Chromium never answered`]);
    const computerId = h.started[1]!.computerId;
    expect(containerCalls(h, computerId).slice(-2)).toEqual(["stop", "rm"]);
    expect(h.calls).toContain(`rm-volume autobyteus-${computerId}-home`);
    expect(await h.records.read()).toHaveLength(1);
    expect(madeFolders(h)).toHaveLength(1);

    const stopped = harness();
    stopped.role.start.mockRejectedValueOnce(new Error("the machine did not boot"));
    expect((await refusalOf(stopped.manager.create(CALLER, named(NAME)))).message).toContain("the machine did not boot");
    expect(await stopped.records.read()).toEqual([]);
    expect(madeFolders(stopped)).toEqual([]);

    const computers = path.join(h.dataDir, "computers");
    fs.chmodSync(computers, 0o500);
    try {
      await expect(h.manager.create(CALLER, named(NAME))).rejects.toThrow(/EACCES/);
    } finally {
      fs.chmodSync(computers, 0o700);
    }
    expect(await h.records.read()).toHaveLength(1);
    expect(madeFolders(h)).toHaveLength(1);
    // The name and the place are free again.
    expect((await h.manager.create(CALLER, named(NAME))).name).toBe(NAME);
  });

  it("another computer takes the last running place first: refused as at the creation, nothing left", async () => {
    const h = harness();
    for (let index = 0; index < 3; index += 1) await h.manager.create(CALLER, plain());
    const kept = (h.manager as unknown as { kept: { start: (...args: unknown[]) => Promise<unknown> } }).kept;
    const start = kept.start.bind(kept);
    vi.spyOn(kept, "start").mockImplementationOnce(async (...args) => {
      await h.manager.create(OTHER, plain());
      return start(...args);
    });
    const refusal = await refusalOf(h.manager.create(CALLER, named(NAME)));
    expect([refusal.code, refusal.message.startsWith("4 computers are running, the most at a time, so none was created.")])
      .toEqual(["COMPUTER_LIMIT_REACHED", true]);
    expect((await h.records.read()).map((record) => record.owner.kind)).toEqual(["run", "run", "run", "run"]);
    expect(madeFolders(h)).toHaveLength(4);
  });

  it("the user's Stop during its start: it stays, stopped, and the refusal says how to start it (b)", async () => {
    const h = harness();
    holdBrowser(h);
    const creating = refusalOf(h.manager.create(CALLER, named(NAME)));
    const computerId = await writtenId(h);
    await vi.waitFor(() => expect(h.readiness.waitForBrowser).toHaveBeenCalled());
    await h.manager.stopKept(computerId);
    const refusal = await creating;
    expect(refusal.code).toBe("COMPUTER_START_INTERRUPTED");
    expect(refusal.message).toBe(`${NAME} was stopped or deleted while it was starting. ${STAYS}`);
    expect(await stateOf(h, computerId)).toBe("stopped");
    expect(madeFolders(h)).toEqual([computerId]);
  });

  it("the engine stops during its start: it stays, stopped, and the refusal says so (b)", async () => {
    const h = harness();
    const browser = holdBrowser(h);
    const creating = refusalOf(h.manager.create(CALLER, named(NAME)));
    const computerId = await writtenId(h);
    await vi.waitFor(() => expect(h.readiness.waitForBrowser).toHaveBeenCalled());
    await h.manager.engineStopping();
    browser.resolve();
    expect((await creating).message).toBe(`The Computer Engine stopped while ${NAME} was starting: start it again. ${STAYS}`);
    expect(await stateOf(h, computerId)).toBe("stopped");
  });

  it("the user's Delete during its start: it no longer exists, also while its container is still being removed (c)", async () => {
    const h = harness();
    holdBrowser(h);
    const creating = refusalOf(h.manager.create(CALLER, named(NAME)));
    const computerId = await writtenId(h);
    await vi.waitFor(() => expect(h.readiness.waitForBrowser).toHaveBeenCalled());
    // The start's own removal for its rebuild came before; this holds the Delete's.
    const removal = deferred();
    h.docker.remove.mockImplementationOnce(async () => { await removal.promise; });
    const deleting = h.manager.deleteKept(computerId);
    const refusal = await creating;
    expect(refusal.message).toBe(`${NAME} was stopped or deleted while it was starting. It no longer exists.`);
    expect(await stateOf(h, computerId)).toBe("removing");
    removal.resolve();
    await deleting;
    expect(await h.records.read()).toEqual([]);
  });

  it("the user deletes it as the creation finishes: COMPUTER_NOT_FOUND, while the record is still being removed", async () => {
    const h = harness();
    const kept = (h.manager as unknown as { kept: { remaining: (computerId: string) => Promise<unknown> } }).kept;
    const remaining = kept.remaining.bind(kept);
    const removal = deferred();
    let deleting: Promise<void> | undefined;
    vi.spyOn(kept, "remaining").mockImplementationOnce(async (computerId) => {
      h.docker.remove.mockImplementationOnce(async () => { await removal.promise; });
      deleting = h.manager.deleteKept(computerId);
      await vi.waitFor(async () => expect(await stateOf(h, computerId)).toBe("removing"));
      return remaining(computerId);
    });
    const refusal = await refusalOf(h.manager.create(CALLER, named(NAME)));
    expect(refusal.code).toBe("COMPUTER_NOT_FOUND");
    expect(refusal.message).toContain("in the user's list on this node.");
    removal.resolve();
    await deleting;
    expect(await h.records.read()).toEqual([]);
  });

  it("AutoByteus closes during its start: the node's next start lists it stopped (d)", async () => {
    const h = harness();
    holdBrowser(h);
    void h.manager.create(CALLER, named(NAME)).catch(() => undefined);
    const computerId = await writtenId(h);
    await vi.waitFor(() => expect(h.readiness.waitForBrowser).toHaveBeenCalled());
    const restarted = harness({ scripted: h.docker, shared: { home: h.home, dataDir: h.dataDir }, peers: h.peerDirectory });
    await restarted.manager.sweepAtStart();
    expect((await restarted.manager.list()).computers).toEqual([expect.objectContaining({ computerId, state: "stopped" })]);
  });
});

describe("stop_computer (DS-002, AC-002)", () => {
  it("stops a computer that stays by name or ID and answers it as listed; a stopped one succeeds; the next command starts it", async () => {
    const h = harness();
    const computerId = await made(h);
    const stopped = { computerId, name: NAME, kind: "plain", state: "stopped", temporary: false, folders: [] };
    expect(await h.manager.stopIn(OTHER, { computerName: " marketing computer " })).toEqual(stopped);
    expect(await stateOf(h, computerId)).toBe("stopped");
    expect(await h.manager.stopIn(CALLER, { computerId })).toEqual(stopped);
    expect(containerCalls(h, computerId).filter((call) => call === "stop")).toHaveLength(1);
    // Kept: its container and volumes stay, and the next command starts that container.
    expect(h.calls.some((call) => call.startsWith("rm-volume "))).toBe(false);
    await h.manager.runIn(CALLER, { computerId }, ["ls"], null);
    expect(containerCalls(h, computerId).at(-1)).toBe("start");
    expect(await stateOf(h, computerId)).toBe("ready");
  });

  it("refuses a temporary one, another run's and, for an application's agent, the user's; nothing changes (AC-004)", async () => {
    const h = harness();
    const computerId = await made(h);
    const own = (await h.manager.create(CALLER, plain())).computerId;
    const records = await h.records.read();
    const temporary = await refusalOf(h.manager.stopIn(CALLER, { computerId: own }));
    expect([temporary.code, temporary.message]).toEqual(["COMPUTER_ARGUMENT_INVALID",
      `Computer ${own} is temporary: destroy it with destroy_computer when you are done. Only a computer created with a name can be stopped and used again.`]);
    expect((await refusalOf(h.manager.stopIn(OTHER, { computerId: own }))).code).toBe("COMPUTER_NOT_YOURS");
    expect((await refusalOf(h.manager.stopIn(APP_RUN, { computerName: NAME }))).code).toBe("COMPUTER_NOT_YOURS");
    expect((await refusalOf(h.manager.stopIn(APP_RUN, { computerId }))).code).toBe("COMPUTER_NOT_YOURS");
    expect((await refusalOf(h.manager.stopIn(CALLER, { computerName: "Nope" }))).code).toBe("COMPUTER_NOT_FOUND");
    expect(await h.records.read()).toEqual(records);
    expect(h.calls.filter((call) => call.startsWith("stop "))).toEqual([]);
  });
});

describe("an agent's stop never ends a command (DS-003, DS-004, AC-003)", () => {
  const inUse = { code: "COMPUTER_IN_USE", message: `A command is running in ${NAME}: nothing was stopped. Try again when it has ended.` };

  it("is refused until every command ended; the user's Stop is not refused", async () => {
    const h = harness();
    const computerId = await made(h);
    const first = holdExec(h);
    const second = holdExec(h);
    const running = [h.manager.runIn(CALLER, { computerId }, ["one"], null), h.manager.runIn(OTHER, { computerName: NAME }, ["two"], null)];
    await vi.waitFor(() => expect(h.docker.exec).toHaveBeenCalledTimes(2));
    expect(await refusalOf(h.manager.stopIn(OTHER, { computerId }))).toMatchObject(inUse);
    // A refused stop closes no browser.
    expect(h.execs.filter((exec) => exec.argv[0] === "node")).toEqual([]);
    first.resolve(RAN);
    await Promise.race(running);
    expect(await refusalOf(h.manager.stopIn(OTHER, { computerId }))).toMatchObject(inUse);
    expect(await stateOf(h, computerId)).toBe("ready");
    second.resolve(RAN);
    expect(await Promise.all(running)).toEqual([expect.objectContaining({ stdout: "done\n" }), expect.objectContaining({ stdout: "done\n" })]);
    expect(commandsOf(h).size).toBe(0);
    expect((await h.manager.stopIn(OTHER, { computerId })).state).toBe("stopped");

    // The user's Stop during a command, as before.
    const third = holdExec(h);
    const last = h.manager.runIn(CALLER, { computerId }, ["three"], null);
    // Waited for by name: the agent's stop before it closed a browser, which is an exec too.
    await vi.waitFor(() => expect(h.docker.exec.mock.calls.at(-1)?.[1]).toContain("three"));
    expect(await stateOf(h, computerId)).toBe("ready");
    await h.manager.stopKept(computerId);
    expect(await stateOf(h, computerId)).toBe("stopped");
    third.resolve(RAN);
    await last;
  });

  it("is refused while it starts, also when a command waits for that start", async () => {
    const h = harness();
    const computerId = await made(h);
    await h.manager.stopIn(CALLER, { computerId });
    const browser = holdBrowser(h);
    const running = h.manager.runIn(CALLER, { computerId }, ["ls"], null);
    await vi.waitFor(async () => expect(await stateOf(h, computerId)).toBe("starting"));
    expect(await refusalOf(h.manager.stopIn(OTHER, { computerId }))).toMatchObject({
      code: "COMPUTER_IN_USE", message: `${NAME} is starting: nothing was stopped. Try again when it runs.`,
    });
    browser.resolve();
    expect(await running).toMatchObject({ exitCode: 0 });
    expect(await stateOf(h, computerId)).toBe("ready");
  });

  it("a command counts before its record step: a stop queued around it is refused and the command runs, in both orders", async () => {
    for (const first of ["command", "stop"] as const) {
      const h = harness();
      const computerId = await made(h);
      const update = vi.spyOn(stepsOf(h), "update");
      const gate = holdSteps(h);
      const command = () => h.manager.runIn(CALLER, { computerId }, ["ls"], null);
      const stop = () => refusalOf(h.manager.stopIn(OTHER, { computerId }));
      let running: ReturnType<typeof command>;
      let stopping: ReturnType<typeof stop>;
      if (first === "command") {
        running = command();
        await vi.waitFor(() => expect(commandsOf(h).get(computerId)).toBe(1));
        stopping = stop();
        await vi.waitFor(() => expect(update).toHaveBeenCalled());
      } else {
        stopping = stop();
        await vi.waitFor(() => expect(update).toHaveBeenCalled());
        running = command();
        await vi.waitFor(() => expect(commandsOf(h).get(computerId)).toBe(1));
      }
      gate.resolve();
      expect((await stopping).code, first).toBe("COMPUTER_IN_USE");
      expect(await running, first).toMatchObject({ exitCode: 0 });
      expect(await stateOf(h, computerId)).toBe("ready");
      update.mockRestore();
    }
  });

  it("a command after the stop claimed the computer is refused and never runs in it", async () => {
    const h = harness();
    const computerId = await made(h);
    const halt = deferred();
    h.docker.stop.mockImplementationOnce(async () => { await halt.promise; });
    const stopping = h.manager.stopIn(OTHER, { computerId });
    await vi.waitFor(async () => expect(await stateOf(h, computerId)).toBe("stopping"));
    const refusal = await refusalOf(h.manager.runIn(CALLER, { computerId }, ["ls"], null));
    expect([refusal.code, refusal.message]).toEqual(["COMPUTER_NOT_READY", `Computer ${computerId} is stopping.`]);
    halt.resolve();
    expect((await stopping).state).toBe("stopped");
    // Only the stop's own closing of the browser: the command never ran.
    expect(h.execs.map((exec) => exec.argv[0])).toEqual(["node"]);
    expect(commandsOf(h).size).toBe(0);
  });

  it("a command that fails counts no longer", async () => {
    const h = harness();
    const computerId = await made(h);
    h.docker.exec.mockRejectedValueOnce(new Error("exec broke"));
    await expect(h.manager.runIn(CALLER, { computerId }, ["ls"], null)).rejects.toThrow("exec broke");
    expect(commandsOf(h).size).toBe(0);
    expect((await h.manager.stopIn(CALLER, { computerId })).state).toBe("stopped");
  });

  it("the user deletes it while the agent's stop runs: COMPUTER_NOT_FOUND, while the record is still being removed", async () => {
    const h = harness();
    const computerId = await made(h);
    const halt = deferred();
    const removal = deferred();
    h.docker.stop.mockImplementationOnce(async () => { await halt.promise; });
    const stopping = refusalOf(h.manager.stopIn(OTHER, { computerId }));
    await vi.waitFor(() => expect(h.docker.stop).toHaveBeenCalled());
    h.docker.remove.mockImplementationOnce(async () => { await removal.promise; });
    const deleting = h.manager.deleteKept(computerId);
    await vi.waitFor(async () => expect(await stateOf(h, computerId)).toBe("removing"));
    halt.resolve();
    expect((await stopping).code).toBe("COMPUTER_NOT_FOUND");
    expect(await stateOf(h, computerId)).toBe("removing");
    removal.resolve();
    await deleting;
  });

  it("the user deletes it before a command's step: COMPUTER_NOT_FOUND, and nothing runs", async () => {
    const h = harness();
    const computerId = await made(h);
    const removal = deferred();
    h.docker.remove.mockImplementationOnce(async () => { await removal.promise; });
    const gate = holdSteps(h);
    const deleting = h.manager.deleteKept(computerId);
    const running = refusalOf(h.manager.runIn(CALLER, { computerName: NAME }, ["ls"], null));
    await vi.waitFor(() => expect(commandsOf(h).get(computerId)).toBe(1));
    gate.resolve();
    const refusal = await running;
    expect([refusal.code, refusal.message.startsWith(`There is no computer ${NAME} on this node`)]).toEqual(["COMPUTER_NOT_FOUND", true]);
    expect(await stateOf(h, computerId)).toBe("removing");
    removal.resolve();
    await deleting;
    expect(h.execs).toEqual([]);
  });
});
