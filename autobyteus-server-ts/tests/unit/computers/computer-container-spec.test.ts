/**
 * autobyteus-808 C-I, DS-008: a computer's container as it should be made (binds at their VM paths, a kept computer's
 * named volumes, a temporary node's anonymous ones), and when a kept computer's container still matches (`docker start`)
 * or must be rebuilt.
 */
import { describe, expect, it } from "vitest";
import { containerSpecOf, environmentOf, keptVolumesOf, matchesDesired } from "../../../src/computers/computer-container-spec.js";
import type { ComputerRecord } from "../../../src/computers/computer-records-store.js";

const record = (overrides: Partial<ComputerRecord> = {}): ComputerRecord => ({
  computerId: "cmp_0a1b2c3d4e", owner: { kind: "user", name: "Books", folders: ["Tax"] }, image: "autobyteus/autobyteus-server:1.6.0",
  workspaceFolder: "/Users/ann/.autobyteus/server-data/computers/cmp_0a1b2c3d4e/workspace", screenPort: 47_581,
  node: { port: 47_582, nodeId: "srv_books", runMemoryFolder: "/Users/ann/.autobyteus/server-data/computers/cmp_0a1b2c3d4e/run-memory" },
  applied: null, createdAt: "t", lastUsedAt: "t", state: "starting", ...overrides,
});
const tax = { name: "tax", vmPath: "/host/r/Users/ann/Tax", writable: false };
const offer = { AUTOBYTEUS_PROVIDER_RELAYS: "anthropic" };

describe("containerSpecOf", () => {
  it("a kept computer With AutoByteus: its four named volumes, binds at VM paths, a folder read-only unless Read, write", () => {
    const desired = { image: "autobyteus/autobyteus-server:1.6.1", folders: [tax, { name: "photos", vmPath: "/host/w/Volumes/Disk/Photos", writable: true }],
      environment: environmentOf(record(), "srv_host", offer) };
    const spec = containerSpecOf(record(), "srv_host", desired);
    expect(spec).toMatchObject({ image: "autobyteus/autobyteus-server:1.6.1", screenPort: 47_581, nodePort: 47_582, anonymousVolumes: [] });
    expect(spec.volumes).toEqual([
      { name: "autobyteus-cmp_0a1b2c3d4e-home", containerPath: "/home/vncuser" },
      { name: "autobyteus-cmp_0a1b2c3d4e-data", containerPath: "/home/autobyteus/data" },
      { name: "autobyteus-cmp_0a1b2c3d4e-root", containerPath: "/root" },
      { name: "autobyteus-cmp_0a1b2c3d4e-server-packages", containerPath: "/home/autobyteus/server-packages" },
    ]);
    expect(spec.mounts).toEqual([
      { vmPath: "/host/w/Users/ann/.autobyteus/server-data/computers/cmp_0a1b2c3d4e/workspace", containerPath: "/home/autobyteus/workspace", readOnly: false },
      { vmPath: "/host/w/Users/ann/.autobyteus/server-data/computers/cmp_0a1b2c3d4e/run-memory", containerPath: "/home/autobyteus/data/memory", readOnly: false },
      { vmPath: "/host/r/Users/ann/Tax", containerPath: "/home/autobyteus/shared/tax", readOnly: true },
      { vmPath: "/host/w/Volumes/Disk/Photos", containerPath: "/home/autobyteus/shared/photos", readOnly: false },
    ]);
    expect(spec.environment).toEqual({
      CHROMIUM_NO_SANDBOX: "1", AUTOBYTEUS_PROVIDER_RELAY_PEER: "srv_host", AUTOBYTEUS_PROVIDER_RELAYS: "anthropic",
      AUTOBYTEUS_TEMP_WORKSPACE_DIR: "/home/autobyteus/workspace", AUTOBYTEUS_SERVER_HOST: "http://127.0.0.1:47582",
    });
  });

  it("a plain kept computer has only its home volume; a temporary computer named volumes never, a temporary node anonymous ones", () => {
    const plain = record({ node: null });
    expect(keptVolumesOf(plain)).toEqual([{ name: "autobyteus-cmp_0a1b2c3d4e-home", containerPath: "/home/vncuser" }]);
    const desired = { image: "img", folders: [], environment: environmentOf(plain, "srv_host", {}) };
    expect(desired.environment).toEqual({ CHROMIUM_NO_SANDBOX: "1" });
    const temporaryNode = containerSpecOf(record({ owner: { kind: "run", runId: "run-1" } }), "srv_host", desired);
    expect(environmentOf({ ...plain, owner: { kind: "run", runId: "run-1" } }, "srv_host", {})).toEqual({ CHROMIUM_NO_SANDBOX: "1" });
    expect(temporaryNode.volumes).toEqual([]);
    expect(temporaryNode.anonymousVolumes).toEqual(["/home/autobyteus/data", "/root", "/home/autobyteus/server-packages"]);
    expect(containerSpecOf({ ...plain, owner: { kind: "run", runId: "run-1" } }, "srv_host", desired).anonymousVolumes).toEqual([]);
  });
});

describe("environmentOf (autobyteus-344 C-8)", () => {
  it("flags a temporary computer's node so it installs no agent runtimes; a kept computer's environment is unchanged", () => {
    const temporary = environmentOf(record({ owner: { kind: "run", runId: "run-1" } }), "srv_host", offer);
    expect(temporary).toMatchObject({ AUTOBYTEUS_TEMPORARY_COMPUTER: "1", AUTOBYTEUS_SERVER_HOST: "http://127.0.0.1:47582" });
    expect(environmentOf(record(), "srv_host", offer)).not.toHaveProperty("AUTOBYTEUS_TEMPORARY_COMPUTER");
  });
});

describe("matchesDesired", () => {
  const environment = { CHROMIUM_NO_SANDBOX: "1" };
  const applied = { folders: [tax, { name: "a", vmPath: "/host/w/a", writable: true }], environment };
  const desired = { image: "img:1", folders: [{ name: "a", vmPath: "/host/w/a", writable: true }, tax], environment: { ...environment } };

  it("matches the same image, folders in any order and environment", () => {
    expect(matchesDesired({ image: "img:1", applied }, desired)).toBe(true);
  });

  it("does not match a new image, a changed access or folder, a changed environment, or no applied spec", () => {
    expect(matchesDesired({ image: "img:0", applied }, desired)).toBe(false);
    expect(matchesDesired({ image: "img:1", applied }, { ...desired, folders: [{ ...tax, vmPath: "/host/w/Users/ann/Tax", writable: true }, desired.folders[0]!] })).toBe(false);
    expect(matchesDesired({ image: "img:1", applied }, { ...desired, folders: [tax] })).toBe(false);
    expect(matchesDesired({ image: "img:1", applied }, { ...desired, environment: { ...environment, AUTOBYTEUS_SERVER_HOST: "http://127.0.0.1:1" } })).toBe(false);
    expect(matchesDesired({ image: "img:1", applied: null }, desired)).toBe(false);
  });
});
