/**
 * autobyteus-808: the user's kept computers through `ComputerManager` (DS-007…DS-016, C-B, C-E, C-F) with the real
 * engine, Shared folders list and records store, and a scripted Docker. Covers New computer (started, or made stopped
 * when 4 run), the start sequence (`docker start` when the container matches, else a rebuild with the named volumes),
 * Stop, Edit, Delete, the start generations (Stop and Delete end a start in flight; it writes nothing more), the access
 * code, idleness, the engine's stops and removal, the node's start, and agents' use by name.
 * autobyteus-27 SR-036: Stop during the pause between two pairing attempts ends the start at once.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ComputerPairing } from "../../../src/computers/computer-pairing.js";
import { readAccessCode } from "../../../src/node-access/domain/access-code.js";
import { RemoteCollaborationSettingsError } from "../../../src/remote-collaboration/domain/remote-collaboration-settings-error.js";
import {
  APP_RUN, CALLER, HOST, MINUTE, NODE_IMAGE, PLAIN_IMAGE, deferred, harness as harnessIn, listen, plain, refusalOf,
  type Harness,
} from "./computer-manager-harness.js";

let root = "";
const harness = (overrides: Parameters<typeof harnessIn>[1] = {}) => harnessIn(fs.realpathSync(root), overrides);
const vmWrite = (folder: string) => `/host/w${folder}`;
const vmRead = (folder: string) => `/host/r${folder}`;

/** A kept computer made and started, answered once it is ready. */
const made = async (h: Harness, name: string, kind: "plain" | "autobyteus" = "plain", folders: string[] = []) => {
  const item = await h.manager.createKept({ name, kind, folders });
  await vi.waitFor(async () => expect((await h.recordOf(item.computerId))?.state).toBe("ready"));
  return item.computerId;
};
const stateOf = async (h: Harness, computerId: string) => (await h.recordOf(computerId))?.state;
const containerCalls = (h: Harness, computerId: string) => h.calls.filter((call) => call.endsWith(` ${computerId}`)).map((call) => call.split(" ")[0]);

beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), "computer-kept-")); });
afterEach(() => { vi.useRealTimers(); fs.rmSync(root, { recursive: true, force: true }); });

describe("New computer and its first start (DS-007, DS-008)", () => {
  it("a plain computer: a stopped record, then a rebuild with its home volume and its listed folders at their VM paths", async () => {
    const h = harness();
    const tax = h.folder("Documents", "Tax 2025");
    await h.folders.add({ path: tax, name: "Tax 2025" });
    const item = await h.manager.createKept({ name: "Books", kind: "plain", folders: ["AutoByteus-Shared", "Tax 2025"] });
    expect(item).toMatchObject({ kind: "plain", owner: { kind: "user", name: "Books" }, folders: ["AutoByteus-Shared", "Tax 2025"] });
    await vi.waitFor(async () => expect(await stateOf(h, item.computerId)).toBe("ready"));
    const record = (await h.recordOf(item.computerId))!;
    const sharedRoot = path.join(fs.realpathSync(h.home), "AutoByteus-Shared");
    expect(record).toMatchObject({
      owner: { kind: "user", name: "Books", folders: ["AutoByteus-Shared", "Tax 2025"] },
      image: PLAIN_IMAGE,
      applied: {
        folders: [{ name: "autobyteus-shared", vmPath: vmWrite(sharedRoot), writable: false }, { name: "tax-2025", vmPath: vmRead(tax), writable: false }],
        environment: { CHROMIUM_NO_SANDBOX: "1" },
      },
    });
    // The first start: the container that may exist is removed first (`applied` null), then made with its volume.
    expect(containerCalls(h, item.computerId)).toEqual(["rm", "run"]);
    const spec = h.started[0]!;
    expect(spec.volumes).toEqual([{ name: `autobyteus-${item.computerId}-home`, containerPath: "/home/vncuser" }]);
    expect(spec.anonymousVolumes).toEqual([]);
    expect(spec.mounts).toEqual([
      { vmPath: vmWrite(record.workspaceFolder), containerPath: "/home/autobyteus/workspace", readOnly: false },
      { vmPath: vmWrite(sharedRoot), containerPath: "/home/autobyteus/shared/autobyteus-shared", readOnly: true },
      { vmPath: vmRead(tax), containerPath: "/home/autobyteus/shared/tax-2025", readOnly: true },
    ]);
    expect(h.readiness.waitForBrowser).toHaveBeenCalledWith(item.computerId, undefined, expect.any(AbortSignal));
    expect(fs.statSync(record.workspaceFolder).isDirectory()).toBe(true);
  });

  it("With AutoByteus: four named volumes, paired on its first start under its name, relayed; no ready announcement", async () => {
    const h = harness();
    const events = listen(h.manager);
    const computerId = await made(h, "Research", "autobyteus");
    const spec = h.started[0]!;
    expect(spec.image).toBe(NODE_IMAGE);
    expect(spec.volumes.map((volume) => volume.name)).toEqual(["home", "data", "root", "server-packages"].map((part) => `autobyteus-${computerId}-${part}`));
    expect(spec.environment).toMatchObject({ AUTOBYTEUS_PROVIDER_RELAY_PEER: HOST });
    expect(h.pairing.pair).toHaveBeenCalledWith(expect.anything(), "Research", expect.any(AbortSignal));
    expect((await h.recordOf(computerId))?.node?.nodeId).toBe("srv_Research");
    expect(events).toEqual([]);
  });

  it("refuses an invalid or taken name (any case), a folder not in the list, and a ninth computer; made stopped when 4 run", async () => {
    const h = harness();
    expect((await refusalOf(h.manager.createKept({ name: "a/b", kind: "plain", folders: [] }))).code).toBe("COMPUTER_NAME_INVALID");
    expect((await refusalOf(h.manager.createKept({ name: "Books", kind: "plain", folders: ["Taxes"] }))).code).toBe("COMPUTER_SHARED_FOLDER_NOT_LISTED");
    await made(h, "Books");
    expect((await refusalOf(h.manager.createKept({ name: "books", kind: "plain", folders: [] }))).code).toBe("COMPUTER_NAME_TAKEN");
    for (const name of ["Zwei", "Drei", "Vier"]) await made(h, name);
    // 4 run: a temporary computer is refused, and a stopped one does not start.
    expect((await refusalOf(h.manager.create(CALLER, plain()))).code).toBe("COMPUTER_LIMIT_REACHED");
    const [first] = (await h.manager.list()).computers;
    await h.manager.deleteKept(first!.computerId);
    const zwei = (await h.manager.list()).computers[0]!.computerId;
    await h.manager.stopKept(zwei);
    await h.manager.create(CALLER, plain());
    await h.manager.create(CALLER, plain());
    const item = await h.manager.createKept({ name: "Fünf", kind: "plain", folders: [] });
    expect(item).toMatchObject({ state: "stopped", note: { code: "createdStopped" } });
    expect((await refusalOf(h.manager.startKept(item.computerId))).code).toBe("COMPUTER_LIMIT_REACHED");
    // autobyteus-910: 8 stay (2 temporary ones run beside them, which do not count).
    for (const name of ["Sechs", "Sieben", "Acht", "Neun"]) await h.manager.createKept({ name, kind: "plain", folders: [] });
    expect((await refusalOf(h.manager.createKept({ name: "Zehn", kind: "plain", folders: [] }))).code).toBe("COMPUTER_KEPT_LIMIT_REACHED");
    expect((await h.records.read()).filter((record) => record.owner.kind === "user")).toHaveLength(8);
    expect((await h.manager.list()).limits).toEqual({ running: 4, kept: 8 });
  });

  it("folders that cannot be made: the error, no computer and nothing on disk (autobyteus-910)", async () => {
    const h = harness();
    const computers = path.join(h.dataDir, "computers");
    fs.mkdirSync(computers, { recursive: true });
    fs.chmodSync(computers, 0o500);
    try {
      await expect(h.manager.createKept({ name: "Books", kind: "autobyteus", folders: [] })).rejects.toThrow(/EACCES/);
    } finally {
      fs.chmodSync(computers, 0o700);
    }
    expect(await h.records.read()).toEqual([]);
    expect(fs.readdirSync(computers)).toEqual([]);
    expect(h.calls).toEqual([]);
    expect((await made(h, "Books"))).toMatch(/^cmp_/);
  });
});

describe("Stop and start again (DS-008, DS-009)", () => {
  it("Stop stops its container and keeps it; the engine stops with the last running computer; Start uses `docker start`", async () => {
    const h = harness();
    const computerId = await made(h, "Books");
    const item = await h.manager.stopKept(computerId);
    expect(item.state).toBe("stopped");
    await vi.waitFor(() => expect(h.calls.slice(-3)).toEqual([`stop ${computerId}`, "disconnect", "engine-stop"]));
    expect(h.removed).toEqual([computerId]);

    await h.manager.startKept(computerId);
    await vi.waitFor(async () => expect(await stateOf(h, computerId)).toBe("ready"));
    expect(containerCalls(h, computerId)).toEqual(["rm", "run", "stop", "start"]);
    // The engine's start kept its container and volumes (`keep`).
    expect(h.removed).toEqual([computerId]);
  });

  it("a changed folder access, a removed folder or a new image rebuilds it with the same volumes; Edit applies at the next start", async () => {
    const h = harness();
    const tax = h.folder("Tax");
    await h.folders.add({ path: tax, name: "Tax" });
    const computerId = await made(h, "Books", "plain", ["Tax"]);
    await h.manager.stopKept(computerId);
    await h.folders.setAccess("Tax", true);
    await h.manager.startKept(computerId);
    await vi.waitFor(async () => expect(await stateOf(h, computerId)).toBe("ready"));
    expect(containerCalls(h, computerId)).toEqual(["rm", "run", "stop", "rm", "run"]);
    expect(h.started[1]!.volumes).toEqual(h.started[0]!.volumes);
    expect((await h.recordOf(computerId))?.applied?.folders).toEqual([{ name: "tax", vmPath: vmWrite(tax), writable: true }]);

    // Removed from the list: the computer forgets it at once, and loses it at its next start.
    await h.folders.remove("Tax");
    await vi.waitFor(async () => expect((await h.recordOf(computerId))?.owner).toEqual({ kind: "user", name: "Books", folders: [] }));
    expect((await h.recordOf(computerId))?.applied?.folders).toHaveLength(1);
    await h.manager.restartKept(computerId);
    await vi.waitFor(async () => expect((await h.recordOf(computerId))?.applied?.folders).toEqual([]));
  });

  it("a listed folder missing at its start is left out and said; ports taken by another program move it; its peer follows", async () => {
    const h = harness();
    const gone = h.folder("Gone");
    await h.folders.add({ path: gone, name: "Gone" });
    const computerId = await made(h, "Research", "autobyteus", ["Gone"]);
    await h.manager.stopKept(computerId);
    fs.rmSync(gone, { recursive: true });
    const before = (await h.recordOf(computerId))!;
    let port = 50_000;
    const moved = harness({ scripted: h.docker, shared: { home: h.home, dataDir: h.dataDir }, peers: h.peerDirectory,
      portFree: async () => false, freePort: async () => (port += 1) });
    await moved.manager.startKept(computerId);
    await vi.waitFor(async () => expect(await stateOf(moved, computerId)).toBe("ready"));
    const after = (await h.recordOf(computerId))!;
    expect(after.screenPort).not.toBe(before.screenPort);
    expect(after.node!.port).not.toBe(before.node!.port);
    expect(after.node!.nodeId).toBe(before.node!.nodeId);
    expect(moved.pairing.pair).not.toHaveBeenCalled();
    expect(moved.pairing.waitUntilAnswering).toHaveBeenCalledWith(`http://127.0.0.1:${after.node!.port}`, expect.any(Number), expect.any(AbortSignal));
    expect(h.peerDirectory.changeAddress).toHaveBeenCalledWith(before.node!.nodeId, `http://127.0.0.1:${after.node!.port}`);
    expect((await moved.manager.list()).computers[0]).toMatchObject({ note: { code: "foldersLeftOut", names: ["Gone"] }, appliedFolders: [] });
  });

  it("a start that fails leaves it stopped with the reason as its note", async () => {
    const h = harness();
    h.readiness.waitForBrowser.mockRejectedValueOnce(new Error("Chromium never answered"));
    const item = await h.manager.createKept({ name: "Books", kind: "plain", folders: [] });
    await vi.waitFor(async () => expect((await h.manager.list()).computers[0]).toMatchObject({
      state: "stopped", note: { code: "startFailed", message: "Books could not start: Chromium never answered" },
    }));
    expect(containerCalls(h, item.computerId).at(-1)).toBe("stop");
  });
});

describe("a stop closes the browser first (autobyteus-910 DS-006)", () => {
  type Stop = (h: Harness, computerId: string) => Promise<unknown>;
  const closingAt = (h: Harness) => h.docker.exec.mock.calls.flatMap(([computerId, argv], at) =>
    (argv[0] === "node" ? [{ computerId, at: h.docker.exec.mock.invocationCallOrder[at]! }] : []));

  it.each<[string, Stop]>([
    ["the user's Stop", (h, computerId) => h.manager.stopKept(computerId)],
    ["an agent's stop", (h, computerId) => h.manager.stopIn(CALLER, { computerId })],
    ["the idle stop", async (h) => { h.clock.now += 30 * MINUTE; await h.manager.removeIdle(); }],
    ["Restart", (h, computerId) => h.manager.restartKept(computerId)],
  ])("%s: the browser is closed, then the container stops", async (_name, stop) => {
    const h = harness();
    const computerId = await made(h, "Books");
    await stop(h, computerId);
    await vi.waitFor(() => expect(h.docker.stop).toHaveBeenCalledWith(computerId));
    expect(closingAt(h).map((closing) => closing.computerId)).toEqual([computerId]);
    expect(closingAt(h)[0]!.at).toBeLessThan(h.docker.stop.mock.invocationCallOrder[0]!);
  });

  const unclosed = { exitCode: 1 as number | null, stdout: "", stderr: "DevTools did not answer", truncated: false, timedOut: false };
  it.each<[string, () => Promise<typeof unclosed>, string]>([
    ["fails", async () => unclosed, "DevTools did not answer"],
    ["runs out of time", async () => ({ ...unclosed, exitCode: null, stderr: "", timedOut: true }), "did not answer within 10 s"],
    ["cannot be run", async () => { throw new Error("no such container"); }, "no such container"],
  ])("when the closing %s, the computer stops all the same, with a warning", async (_name, outcome, said) => {
    const h = harness();
    const computerId = await made(h, "Books");
    const warned = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    h.docker.exec.mockImplementationOnce(outcome);
    expect((await h.manager.stopKept(computerId)).state).toBe("stopped");
    expect(h.docker.stop).toHaveBeenCalledWith(computerId);
    const lines = warned.mock.calls.map((call) => call.join(" ")).filter((line) => line.includes("was not closed before its stop"));
    warned.mockRestore();
    expect(lines).toEqual([expect.stringContaining(said)]);
  });
});

describe("start generations (C-B, review notes 4–5)", () => {
  it("Stop during a start ends it in its browser wait: nothing more written, its container stopped, START_INTERRUPTED", async () => {
    const h = harness();
    const computerId = await made(h, "Books");
    await h.manager.stopKept(computerId);
    const browser = deferred();
    let signal: AbortSignal | undefined;
    h.readiness.waitForBrowser.mockImplementationOnce(async (_id, _deadline, given) => {
      signal = given;
      await new Promise<void>((resolve, reject) => {
        given?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
        void browser.promise.then(resolve);
      });
    });
    // Its refusal is taken at once: the stop below ends the start before the test awaits it.
    const running = refusalOf(h.manager.runIn(CALLER, { computerName: "books" }, ["ls"], null));
    await vi.waitFor(() => expect(signal).toBeDefined());
    await h.manager.stopKept(computerId);
    expect(signal!.aborted).toBe(true);
    const refusal = await running;
    expect(refusal.code).toBe("COMPUTER_START_INTERRUPTED");
    expect(await stateOf(h, computerId)).toBe("stopped");
    // No command ran. The one closing is the first Stop's: a starting computer has no login to keep (DS-006).
    expect(h.execs.map((exec) => exec.argv[0])).toEqual(["node"]);
    expect(containerCalls(h, computerId).slice(-2)).toEqual(["stop", "stop"]);
  });

  it("Stop during the pause between two pairing attempts ends the start at once, with no further attempt (autobyteus-27)", async () => {
    const h = harness();
    const missed = vi.fn(async () => {
      throw new RemoteCollaborationSettingsError("PEER_PAIRING_REFUSED", "missed", { refusedCode: "PAIR_ADDRESS_UNREACHABLE" });
    });
    // The real retry over a computer's node that keeps missing this node.
    const real = new ComputerPairing({ docker: {} as never, pairing: { pair: missed }, discovery: {} as never, hostNodeId: async () => HOST });
    h.pairing.connect.mockResolvedValueOnce({ baseUrl: "http://127.0.0.1:1", graphql: vi.fn(async () => ({ createPairingGrant: { grant: "g" } })) } as never);
    h.pairing.pair.mockImplementationOnce((session: unknown, name: string, signal?: AbortSignal) => real.pair(session as never, name, signal));
    // With `setTimeout` faked and never advanced, only the abort can end the pause: a Stop that waited it out would hang.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const item = await h.manager.createKept({ name: "Research", kind: "autobyteus", folders: [] });
    await vi.waitFor(() => expect(missed).toHaveBeenCalledTimes(1));
    // The start is in the pause before its second attempt.
    await vi.waitFor(() => expect(vi.getTimerCount()).toBe(1));
    await h.manager.stopKept(item.computerId);
    expect(await stateOf(h, item.computerId)).toBe("stopped");
    expect((await h.recordOf(item.computerId))?.node?.nodeId).toBeNull();
    expect(missed).toHaveBeenCalledTimes(1);
    expect(containerCalls(h, item.computerId).at(-1)).toBe("stop");
  });

  it("Delete during a start's image download ends it and removes the record; the workspace stays", async () => {
    const h = harness();
    h.docker.images.delete(PLAIN_IMAGE);
    const pull = deferred();
    let pulling: AbortSignal | undefined;
    h.docker.pullImage.mockImplementationOnce(async (_image, _progress, signal) => {
      pulling = signal;
      await new Promise<void>((resolve, reject) => {
        signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
        void pull.promise.then(resolve);
      });
    });
    const item = await h.manager.createKept({ name: "Books", kind: "plain", folders: [] });
    await vi.waitFor(() => expect(pulling).toBeDefined());
    const record = (await h.recordOf(item.computerId))!;
    await h.manager.deleteKept(item.computerId);
    expect(pulling!.aborted).toBe(true);
    expect(await h.records.read()).toEqual([]);
    expect(h.started).toEqual([]);
    expect(fs.existsSync(record.workspaceFolder)).toBe(true);
    // Deleting it again, or one that is gone, is fine.
    await expect(h.manager.deleteKept(item.computerId)).resolves.toBeUndefined();
  });
});

describe("Delete, Edit and the access code (DS-010, DS-011, DS-012)", () => {
  it("Delete of a running computer removes its container, its volumes and its peer; of a stopped one with the engine stopped, only its record", async () => {
    const h = harness();
    const running = await made(h, "Research", "autobyteus");
    const stopped = await made(h, "Books");
    await h.manager.stopKept(stopped);
    await h.manager.deleteKept(running);
    expect(h.calls.filter((call) => call.startsWith("rm-volume "))).toEqual(
      ["home", "data", "root", "server-packages"].map((part) => `rm-volume autobyteus-${running}-${part}`));
    expect(h.peers()).toEqual([]);
    await vi.waitFor(() => expect(h.calls.at(-1)).toBe("engine-stop"));
    const before = h.calls.length;
    await h.manager.deleteKept(stopped);
    expect(h.calls.slice(before)).toEqual([]);
    expect(await h.records.read()).toEqual([]);
  });

  it("Edit renames it (and its peer) and changes its folders; a taken name or a folder not listed is refused", async () => {
    const h = harness();
    const research = await made(h, "Research", "autobyteus");
    await made(h, "Books");
    expect((await h.manager.editKept(research, { name: "Studies" })).owner).toEqual({ kind: "user", name: "Studies" });
    expect(h.peerDirectory.rename).toHaveBeenCalledWith("srv_Research", "Studies");
    expect((await refusalOf(h.manager.editKept(research, { name: "BOOKS" }))).code).toBe("COMPUTER_NAME_TAKEN");
    expect((await refusalOf(h.manager.editKept(research, { folders: ["Nope"] }))).code).toBe("COMPUTER_SHARED_FOLDER_NOT_LISTED");
    expect((await h.manager.editKept(research, { folders: ["AutoByteus-Shared"] })).folders).toEqual(["AutoByteus-Shared"]);
    expect(await stateOf(h, research)).toBe("ready");
  });

  it("an access code of a running computer With AutoByteus names its node at 127.0.0.1:<port>; otherwise refused", async () => {
    const h = harness();
    const research = await made(h, "Research", "autobyteus");
    const books = await made(h, "Books");
    const record = (await h.recordOf(research))!;
    expect(readAccessCode(await h.manager.accessCode(research))).toMatchObject({
      nodeId: "srv_Research", address: `127.0.0.1:${record.node!.port}`, setupCode: "ABCD-EFGH",
    });
    expect((await refusalOf(h.manager.accessCode(books))).code).toBe("COMPUTER_NOT_FOUND");
    await h.manager.stopKept(research);
    expect((await refusalOf(h.manager.accessCode(research))).code).toBe("COMPUTER_NOT_READY");
  });
});

describe("idleness, the engine's stops and the node's start (DS-014, DS-016)", () => {
  it("unused for 30 minutes: a kept computer is stopped, never removed", async () => {
    const h = harness();
    const computerId = await made(h, "Books");
    h.clock.now += 30 * MINUTE;
    await h.manager.removeIdle();
    expect(await stateOf(h, computerId)).toBe("stopped");
    expect(h.removed).toEqual([computerId]);
  });

  it("the provider stops (Off, Update, Remove): kept computers become stopped, temporary ones are removed; a start in flight ends", async () => {
    const h = harness();
    const ready = await made(h, "Books");
    const browser = deferred();
    h.readiness.waitForBrowser.mockImplementationOnce(async () => { await browser.promise; });
    const starting = (await h.manager.createKept({ name: "Research", kind: "plain", folders: [] })).computerId;
    await vi.waitFor(() => expect(h.readiness.waitForBrowser).toHaveBeenCalledTimes(2));
    const temporary = await h.manager.create(CALLER, plain());
    await h.manager.engineStopping();
    browser.resolve();
    expect(await stateOf(h, ready)).toBe("stopped");
    await vi.waitFor(async () => expect(await stateOf(h, starting)).toBe("stopped"));
    expect(await h.recordOf(temporary.computerId)).toBeUndefined();
    expect((await h.manager.list()).computers.find((computer) => computer.computerId === starting)?.note).toBeNull();
  });

  it("Restart now: temporary computers removed, kept ones stopped, the engine stopped once", async () => {
    const h = harness();
    const kept = await made(h, "Books");
    const temporary = await h.manager.create(CALLER, plain());
    const events = listen(h.manager);
    await h.manager.restartEngine();
    expect(await stateOf(h, kept)).toBe("stopped");
    expect(await h.recordOf(temporary.computerId)).toBeUndefined();
    expect(events.map((event) => event.type === "removed" && event.reason)).toEqual(["computer_engine_stopped"]);
    expect(h.role.stop).toHaveBeenCalledTimes(1);
  });

  it("the node's start: kept computers stopped and kept with their peers; one a Delete left removing is dropped", async () => {
    const h = harness();
    const ready = await made(h, "Research", "autobyteus");
    const deleting = await made(h, "Books");
    await h.records.write((await h.records.read()).map((record) => (record.computerId === deleting ? { ...record, state: "removing" as const } : record)));
    const restarted = harness({ scripted: h.docker, shared: { home: h.home, dataDir: h.dataDir }, peers: h.peerDirectory });
    await restarted.manager.sweepAtStart();
    expect((await h.records.read()).map((record) => [record.computerId, record.state])).toEqual([[ready, "stopped"]]);
    expect(h.peers().map((peer) => peer.name)).toEqual(["Research"]);
  });

  it("the engine was removed: kept computers and their peers are forgotten; workspaces stay; never rejects", async () => {
    const h = harness();
    const computerId = await made(h, "Research", "autobyteus");
    const record = (await h.recordOf(computerId))!;
    await h.manager.engineStopping();
    await expect(h.manager.engineRemoved()).resolves.toBeUndefined();
    expect(await h.records.read()).toEqual([]);
    expect(h.peers()).toEqual([]);
    expect(fs.existsSync(record.workspaceFolder)).toBe(true);
  });
});

describe("agents and kept computers (C-F, DS-013)", () => {
  it("an agent lists them and runs in one by name, which starts it; it never destroys one; an application's agents do not see them", async () => {
    const h = harness();
    const computerId = await made(h, "Books");
    await h.manager.stopKept(computerId);
    expect(await h.manager.listUsable(CALLER)).toEqual({
      computers: [{ computerId, name: "Books", kind: "plain", state: "stopped", temporary: false, folders: [] }],
    });
    expect(await h.manager.listUsable(APP_RUN)).toEqual({ computers: [] });
    expect(await h.manager.runIn(CALLER, { computerName: " books " }, ["ls"], null)).toMatchObject({ exitCode: 0 });
    expect(await stateOf(h, computerId)).toBe("ready");
    expect((await refusalOf(h.manager.destroy(CALLER, computerId))).message).toBe("Books is the user's computer: only the user deletes it.");
    expect((await refusalOf(h.manager.runIn(APP_RUN, { computerName: "Books" }, ["ls"], null))).code).toBe("COMPUTER_NOT_YOURS");
    expect((await refusalOf(h.manager.runIn(CALLER, { computerName: "Nope" }, ["ls"], null))).code).toBe("COMPUTER_NOT_FOUND");
  });

  it("the user's Close removes a temporary computer of his own run, not an application's; the list labels its run", async () => {
    const h = harness();
    const own = await h.manager.create(CALLER, plain());
    const app = await h.manager.create(APP_RUN, plain());
    expect((await h.manager.list()).computers.map((computer) => computer.owner)).toEqual([
      { kind: "run", runId: CALLER.runId, agentName: `agent of ${CALLER.runId}`, conversation: null, application: null },
      { kind: "run", runId: APP_RUN.runId, agentName: `agent of ${APP_RUN.runId}`, conversation: null, application: null },
    ]);
    const events = listen(h.manager);
    await h.manager.closeTemporary(own.computerId);
    expect(events.map((event) => event.type === "removed" && event.reason)).toEqual(["closed_by_user"]);
    expect((await refusalOf(h.manager.closeTemporary(app.computerId))).code).toBe("COMPUTER_NOT_YOURS");
    expect((await refusalOf(h.manager.closeTemporary("cmp_none"))).code).toBe("COMPUTER_NOT_FOUND");
  });
});
