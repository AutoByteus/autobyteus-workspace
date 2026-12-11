/**
 * autobyteus-770 DS-002, DS-003, DS-004, DS-006: `ComputerEngine`, core's view of the engine computers run in, with a
 * scripted role and Docker. One queue: a start runs once while the engine runs, connects Docker to the role's answer and
 * removes the containers this node left in it (logging and going on when that fails); a removal waits for a start in
 * flight and runs only while the engine runs; a stop disconnects and asks the provider, logging a failure; `forget`
 * disconnects without asking it.
 */
import { describe, expect, it, vi } from "vitest";
import { ComputerEngine } from "../../../src/computers/computer-engine.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";

const HOST = "srv_host";
const ENDPOINT = { dockerCommand: "/engine/bin/docker", dockerHost: "unix:///engine/sock/docker.sock", dockerConfig: "/engine/docker-config" };
const FOLDERS = [{ path: "/Users", writable: false }, { path: "/Users/me/.autobyteus/computers", writable: true }];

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

  it("starts once with the host folders, connects Docker, then removes the containers this node left in it", async () => {
    const h = scripted();
    h.docker.listHostComputers.mockImplementationOnce(async (hostNodeId) => { h.calls.push(`list ${hostNodeId}`); return ["cmp_old1", "cmp_old2"]; });
    await Promise.all([h.engine.ensureRunning(), h.engine.ensureRunning()]);
    expect(h.role.start).toHaveBeenCalledWith(FOLDERS);
    expect(h.calls).toEqual(["start 2", `connect ${ENDPOINT.dockerHost}`, `list ${HOST}`, "rm cmp_old1", "rm cmp_old2"]);
  });

  it("a leftover pass that fails is logged: the listing, or one removal; the engine runs", async () => {
    const h = scripted();
    h.docker.listHostComputers.mockRejectedValueOnce(new Error("daemon busy"));
    await expect(h.engine.ensureRunning()).resolves.toBeUndefined();
    await h.engine.whenRunning(async () => { h.calls.push("op"); });
    expect(h.calls.at(-1)).toBe("op");

    const other = scripted();
    other.docker.listHostComputers.mockResolvedValueOnce(["cmp_a", "cmp_b"]);
    other.docker.remove.mockImplementationOnce(async () => { throw new Error("rm failed"); });
    await expect(other.engine.ensureRunning()).resolves.toBeUndefined();
    expect(other.docker.remove).toHaveBeenCalledTimes(2);
  });

  it("a start that fails rejects as the role did, connects nothing, and the next one tries again", async () => {
    const h = scripted();
    const refusal = new ComputerRefusal("COMPUTER_START_FAILED", "The Computer Engine could not start: no space");
    h.role.start.mockRejectedValueOnce(refusal);
    await expect(h.engine.ensureRunning()).rejects.toBe(refusal);
    expect(h.docker.connect).not.toHaveBeenCalled();
    await h.engine.whenRunning(async () => { h.calls.push("op"); });
    expect(h.calls).toEqual([]);
    await h.engine.ensureRunning();
    expect(h.role.start).toHaveBeenCalledTimes(2);
  });

  it("whenRunning waits for a start in flight; a stopped engine skips the operation", async () => {
    const h = scripted();
    const gate = deferred();
    h.role.start.mockImplementationOnce(async () => { await gate.promise; h.calls.push("start"); return ENDPOINT; });
    const starting = h.engine.ensureRunning();
    const removal = h.engine.whenRunning(async () => { h.calls.push("rm cmp_1"); });
    await Promise.resolve();
    expect(h.calls).toEqual([]);
    gate.resolve();
    await Promise.all([starting, removal]);
    expect(h.calls).toEqual(["start", `connect ${ENDPOINT.dockerHost}`, `list ${HOST}`, "rm cmp_1"]);

    await h.engine.stop();
    await h.engine.whenRunning(async () => { h.calls.push("rm cmp_2"); });
    expect(h.calls.slice(-2)).toEqual(["disconnect", "stop"]);
  });

  it("stop disconnects, asks the provider and logs a failure; the next start starts again (stop during start: in call order)", async () => {
    const h = scripted();
    const starting = h.engine.ensureRunning();
    const stopping = h.engine.stop();
    await Promise.all([starting, stopping]);
    expect(h.calls).toEqual(["start 2", `connect ${ENDPOINT.dockerHost}`, `list ${HOST}`, "disconnect", "stop"]);

    h.role.stop.mockRejectedValueOnce(new Error("EXTENSION_BUSY"));
    await expect(h.engine.stop()).resolves.toBeUndefined();
    await h.engine.ensureRunning();
    expect(h.role.start).toHaveBeenCalledTimes(2);
  });

  it("forget disconnects without asking the provider, after a start in flight", async () => {
    const h = scripted();
    const starting = h.engine.ensureRunning();
    await h.engine.forget();
    await starting;
    expect(h.calls).toEqual(["start 2", `connect ${ENDPOINT.dockerHost}`, `list ${HOST}`, "disconnect"]);
    expect(h.role.stop).not.toHaveBeenCalled();
    await h.engine.whenRunning(async () => { h.calls.push("op"); });
    expect(h.calls.at(-1)).toBe("disconnect");
  });
});
