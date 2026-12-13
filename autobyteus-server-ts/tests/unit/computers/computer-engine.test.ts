/**
 * autobyteus-770 DS-002, DS-003, DS-004, DS-006: `ComputerEngine`, core's view of the engine computers run in, with a
 * scripted role and Docker. One queue: a start runs once while the engine runs, connects Docker to the role's answer and
 * removes the containers this node left in it (logging and going on when that fails); a removal waits for a start in
 * flight and runs only while the engine runs; a stop disconnects and asks the provider, logging a failure. `release`
 * (SR-008/SR-009) acts at once, outside the queue: a removal after it skips at once, a start of the older epoch never
 * connects (rejected after the provider answers, or before it is asked), and a queued removal of that epoch is skipped.
 * autobyteus-808 DS-002: a start keeps the kept computers' containers and labelled volumes (`keep`) and removes the rest,
 * remembers the folders its VM got (`applied`, null while not running), and `isRunning` counts a start pending.
 */
import { describe, expect, it, vi } from "vitest";
import { ComputerEngine } from "../../../src/computers/computer-engine.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";
import type { HostFolder } from "../../../src/computers/computer-folders.js";

const HOST = "srv_host";
const ENDPOINT = { dockerCommand: "/engine/bin/docker", dockerHost: "unix:///engine/sock/docker.sock", dockerConfig: "/engine/docker-config" };
const FOLDERS = [
  { path: "/Users/me/AutoByteus-Shared", writable: true, mountPoint: "/host/w/Users/me/AutoByteus-Shared" },
  { path: "/Users/me/.autobyteus/computers", writable: true, mountPoint: "/host/w/Users/me/.autobyteus/computers" },
];

const deferred = <T = void>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((settle) => { resolve = settle; });
  return { promise, resolve };
};

const scripted = () => {
  const calls: string[] = [];
  const role = {
    unavailable: vi.fn(async () => null as ComputerRefusal | null),
    start: vi.fn(async (folders: readonly unknown[]) => { calls.push(`start ${folders.length}`); return ENDPOINT; }),
    stop: vi.fn(async () => { calls.push("stop"); }),
  };
  const docker = {
    connect: vi.fn((endpoint: typeof ENDPOINT) => { calls.push(`connect ${endpoint.dockerHost}`); }),
    disconnect: vi.fn(() => { calls.push("disconnect"); }),
    listHostComputers: vi.fn(async (hostNodeId: string) => { calls.push(`list ${hostNodeId}`); return [] as string[]; }),
    remove: vi.fn(async (computerId: string) => { calls.push(`rm ${computerId}`); }),
    listHostVolumes: vi.fn(async (hostNodeId: string) => { calls.push(`volumes ${hostNodeId}`); return [] as Array<{ name: string; computerId: string }>; }),
    removeVolume: vi.fn(async (name: string) => { calls.push(`rm-volume ${name}`); }),
  };
  const engine = new ComputerEngine({ role, docker, hostFolders: async () => FOLDERS, hostNodeId: async () => HOST });
  return { engine, role, docker, calls };
};

describe("ComputerEngine", () => {
  it("availability is the role's refusal", async () => {
    const h = scripted();
    expect(await h.engine.availability()).toBeNull();
    const refusal = new ComputerRefusal("COMPUTER_ENGINE_UNAVAILABLE", "install it");
    h.role.unavailable.mockResolvedValueOnce(refusal);
    expect(await h.engine.availability()).toBe(refusal);
  });

  it("starts once with the host folders, connects Docker, then removes what this node left in it except the kept computers'", async () => {
    const h = scripted();
    h.docker.listHostComputers.mockImplementationOnce(async (hostNodeId) => { h.calls.push(`list ${hostNodeId}`); return ["cmp_old1", "cmp_kept", "cmp_old2"]; });
    h.docker.listHostVolumes.mockImplementationOnce(async (hostNodeId) => {
      h.calls.push(`volumes ${hostNodeId}`);
      return [{ name: "autobyteus-cmp_kept-home", computerId: "cmp_kept" }, { name: "autobyteus-cmp_gone-home", computerId: "cmp_gone" }];
    });
    expect(h.engine.applied()).toBeNull();
    expect(h.engine.isRunning()).toBe(false);
    const starting = Promise.all([h.engine.ensureRunning(["cmp_kept"]), h.engine.ensureRunning(["cmp_kept"])]);
    expect(h.engine.isRunning()).toBe(true);
    await starting;
    expect(h.role.start).toHaveBeenCalledWith(FOLDERS);
    expect(h.calls).toEqual(["start 2", `connect ${ENDPOINT.dockerHost}`, `list ${HOST}`, "rm cmp_old1", "rm cmp_old2", `volumes ${HOST}`,
      "rm-volume autobyteus-cmp_gone-home"]);
    expect(h.engine.applied()).toEqual(FOLDERS);
    await h.engine.stop();
    expect(h.engine.applied()).toBeNull();
    expect(h.engine.isRunning()).toBe(false);
  });

  it("a leftover pass that fails is logged: the listing, or one removal; the engine runs", async () => {
    const h = scripted();
    h.docker.listHostComputers.mockRejectedValueOnce(new Error("daemon busy"));
    await expect(h.engine.ensureRunning([])).resolves.toBeUndefined();
    await h.engine.whenRunning(async () => { h.calls.push("op"); });
    expect(h.calls.at(-1)).toBe("op");

    const other = scripted();
    other.docker.listHostComputers.mockResolvedValueOnce(["cmp_a", "cmp_b"]);
    other.docker.remove.mockImplementationOnce(async () => { throw new Error("rm failed"); });
    await expect(other.engine.ensureRunning([])).resolves.toBeUndefined();
    expect(other.docker.remove).toHaveBeenCalledTimes(2);
  });

  it("a start that fails rejects as the role did, connects nothing, stops the provider, and the next one tries again", async () => {
    const h = scripted();
    const refusal = new ComputerRefusal("COMPUTER_START_FAILED", "The Computer Engine could not start: no space");
    h.role.start.mockRejectedValueOnce(refusal);
    await expect(h.engine.ensureRunning([])).rejects.toBe(refusal);
    expect(h.docker.connect).not.toHaveBeenCalled();
    // CRR-003 CR-6: the machine a failed start may have booted is stopped.
    expect(h.calls).toEqual(["stop"]);
    await h.engine.whenRunning(async () => { h.calls.push("op"); });
    expect(h.calls).toEqual(["stop"]);
    await h.engine.ensureRunning([]);
    expect(h.role.start).toHaveBeenCalledTimes(2);
  });

  it("CRR-003 CR-6: after a failed start nothing counts as applied, and the next start passes the folders as they are now", async () => {
    const h = scripted();
    let folders: readonly HostFolder[] = FOLDERS.slice(0, 1);
    const engine = new ComputerEngine({ role: h.role, docker: h.docker, hostFolders: async () => folders, hostNodeId: async () => HOST });
    h.role.start.mockRejectedValueOnce(new ComputerRefusal("COMPUTER_START_FAILED", "Docker in the virtual machine did not answer"));
    h.role.stop.mockRejectedValueOnce(new Error("EXTENSION_BUSY"));
    // A stop that fails is logged; the start still rejects with its own reason.
    await expect(engine.ensureRunning([])).rejects.toMatchObject({ message: "Docker in the virtual machine did not answer" });
    expect(h.role.stop).toHaveBeenCalledTimes(1);
    expect([engine.applied(), engine.isRunning()]).toEqual([null, false]);
    folders = FOLDERS;
    await engine.ensureRunning([]);
    expect(h.role.start).toHaveBeenLastCalledWith(FOLDERS);
    expect(engine.applied()).toEqual(FOLDERS);
  });

  it("a start that fails after a release does not stop the provider: its own stop is stopping it", async () => {
    const h = scripted();
    const gate = deferred();
    h.role.start.mockImplementationOnce(async () => { await gate.promise; throw new Error("cancelled"); });
    const starting = h.engine.ensureRunning([]).catch((error: unknown) => error);
    await vi.waitFor(() => expect(h.role.start).toHaveBeenCalledTimes(1));
    h.engine.release();
    gate.resolve();
    expect(await starting).toMatchObject({ message: "cancelled" });
    expect(h.role.stop).not.toHaveBeenCalled();
  });

  it("whenRunning waits for a start in flight, also the one at the queue's head (note 9); a stopped engine skips the operation", async () => {
    const h = scripted();
    const gate = deferred();
    h.role.start.mockImplementationOnce(async () => { await gate.promise; h.calls.push("start"); return ENDPOINT; });
    const starting = h.engine.ensureRunning([]);
    const removal = h.engine.whenRunning(async () => { h.calls.push("rm cmp_1"); });
    await Promise.resolve();
    expect(h.calls).toEqual([]);
    gate.resolve();
    await Promise.all([starting, removal]);
    expect(h.calls).toEqual(["start", `connect ${ENDPOINT.dockerHost}`, `list ${HOST}`, `volumes ${HOST}`, "rm cmp_1"]);

    await h.engine.stop();
    await h.engine.whenRunning(async () => { h.calls.push("rm cmp_2"); });
    expect(h.calls.slice(-2)).toEqual(["disconnect", "stop"]);
  });

  it("stop disconnects, asks the provider and logs a failure; the next start starts again (stop during start: in call order)", async () => {
    const h = scripted();
    const starting = h.engine.ensureRunning([]);
    const stopping = h.engine.stop();
    await Promise.all([starting, stopping]);
    expect(h.calls).toEqual(["start 2", `connect ${ENDPOINT.dockerHost}`, `list ${HOST}`, `volumes ${HOST}`, "disconnect", "stop"]);

    h.role.stop.mockRejectedValueOnce(new Error("EXTENSION_BUSY"));
    await expect(h.engine.stop()).resolves.toBeUndefined();
    await h.engine.ensureRunning([]);
    expect(h.role.start).toHaveBeenCalledTimes(2);
  });

  it("release acts at once during a start: whenRunning skips without the queue, and the start does not connect", async () => {
    const h = scripted();
    const gate = deferred<typeof ENDPOINT>();
    h.role.start.mockImplementationOnce(async () => gate.promise);
    const starting = h.engine.ensureRunning([]);
    const removal = vi.fn(async () => { h.calls.push("rm cmp_1"); });
    await vi.waitFor(() => expect(h.role.start).toHaveBeenCalledTimes(1));
    h.engine.release();
    expect(h.calls).toEqual(["disconnect"]);
    // The start in flight still holds the queue; the removal does not wait for it.
    await expect(h.engine.whenRunning(removal)).resolves.toBeUndefined();
    expect(removal).not.toHaveBeenCalled();
    gate.resolve(ENDPOINT);
    const refusal = await starting.catch((error: unknown) => error);
    expect(refusal).toBeInstanceOf(ComputerRefusal);
    expect(refusal).toMatchObject({
      code: "COMPUTER_ENGINE_UNAVAILABLE", message: "The Computer Engine was turned off, updated or removed while it started.",
    });
    expect(h.docker.connect).not.toHaveBeenCalled();
    expect(h.role.stop).not.toHaveBeenCalled();
  });

  it("queued items of an older epoch: a removal is skipped, a start rejected without asking the provider; the next epoch starts", async () => {
    const h = scripted();
    const gate = deferred<typeof ENDPOINT>();
    h.role.start.mockImplementationOnce(async () => gate.promise);
    const first = h.engine.ensureRunning([]);
    const removal = vi.fn(async () => { h.calls.push("rm cmp_1"); });
    const queuedRemoval = h.engine.whenRunning(removal);
    const second = h.engine.ensureRunning([]);
    await vi.waitFor(() => expect(h.role.start).toHaveBeenCalledTimes(1));
    h.engine.release();
    gate.resolve(ENDPOINT);
    await expect(first).rejects.toMatchObject({ code: "COMPUTER_ENGINE_UNAVAILABLE" });
    await expect(queuedRemoval).resolves.toBeUndefined();
    await expect(second).rejects.toMatchObject({ code: "COMPUTER_ENGINE_UNAVAILABLE" });
    expect(removal).not.toHaveBeenCalled();
    expect(h.role.start).toHaveBeenCalledTimes(1);
    expect(h.docker.connect).not.toHaveBeenCalled();

    await h.engine.ensureRunning([]);
    expect(h.role.start).toHaveBeenCalledTimes(2);
    expect(h.docker.connect).toHaveBeenCalledTimes(1);
    await h.engine.whenRunning(removal);
    expect(removal).toHaveBeenCalledTimes(1);
  });

  it("released while the host folders resolve: the provider is not asked", async () => {
    const h = scripted();
    const folders = deferred<typeof FOLDERS>();
    const engine = new ComputerEngine({ role: h.role, docker: h.docker, hostFolders: () => folders.promise, hostNodeId: async () => HOST });
    const starting = engine.ensureRunning([]);
    engine.release();
    folders.resolve(FOLDERS);
    await expect(starting).rejects.toMatchObject({ code: "COMPUTER_ENGINE_UNAVAILABLE" });
    expect(h.role.start).not.toHaveBeenCalled();
  });

  it("release of a running engine: disconnected at once without asking the provider; removals skip", async () => {
    const h = scripted();
    await h.engine.ensureRunning([]);
    h.engine.release();
    expect(h.calls.at(-1)).toBe("disconnect");
    expect(h.role.stop).not.toHaveBeenCalled();
    await h.engine.whenRunning(async () => { h.calls.push("op"); });
    expect(h.calls.at(-1)).toBe("disconnect");
  });
});
