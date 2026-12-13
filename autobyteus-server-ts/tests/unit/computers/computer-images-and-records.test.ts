/**
 * autobyteus-739 data-contract §3.1, §3.2, §4: the image of each kind (the shipped base image pin for a plain computer;
 * the setting or this release's server image for one with AutoByteus) and the records file, read tolerantly.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { computerNodeImage, plainComputerImage } from "../../../src/computers/computer-images.js";
import { ComputerRecordsStore, type ComputerRecord } from "../../../src/computers/computer-records-store.js";

let root = "";
beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), "computer-images-")); });
afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

describe("plainComputerImage", () => {
  it("is the pinned default base image of this release's docker/system-level.json", () => {
    const shipped = JSON.parse(fs.readFileSync(new URL("../../../docker/system-level.json", import.meta.url), "utf8")) as { baseImages: { default: string } };
    expect(plainComputerImage()).toBe(`autobyteus/chrome-vnc@${shipped.baseImages.default}`);
  });

  it("is null when the pin is missing, unreadable or not a digest", () => {
    const file = path.join(root, "system-level.json");
    expect(plainComputerImage(file)).toBeNull();
    fs.writeFileSync(file, "not json");
    expect(plainComputerImage(file)).toBeNull();
    fs.writeFileSync(file, JSON.stringify({ baseImages: { default: "latest" } }));
    expect(plainComputerImage(file)).toBeNull();
    fs.writeFileSync(file, JSON.stringify({ baseImages: { default: `sha256:${"b".repeat(64)}` } }));
    expect(plainComputerImage(file)).toBe(`autobyteus/chrome-vnc@sha256:${"b".repeat(64)}`);
  });
});

describe("computerNodeImage", () => {
  it("is the setting when set, else this release's server image, else unknown", () => {
    const settings = (values: Record<string, string>) => (key: string) => values[key];
    expect(computerNodeImage(settings({ AUTOBYTEUS_COMPUTER_NODE_IMAGE: " local/server:739 ", AUTOBYTEUS_RELEASE_VERSION: "1.5.16" }))).toBe("local/server:739");
    expect(computerNodeImage(settings({ AUTOBYTEUS_RELEASE_VERSION: "1.5.16" }))).toBe("autobyteus/autobyteus-server:1.5.16");
    expect(computerNodeImage(settings({ AUTOBYTEUS_SANDBOX_IMAGE: "old/name" }))).toBeNull();
  });
});

describe("ComputerRecordsStore (autobyteus-808 C-B)", () => {
  const record = (overrides: Partial<ComputerRecord> = {}): ComputerRecord => ({
    computerId: "cmp_0a1b2c3d4e", owner: { kind: "run", runId: "run-1" }, image: "autobyteus/chrome-vnc@sha256:x",
    workspaceFolder: "/data/computers/cmp_0a1b2c3d4e/workspace", screenPort: 47_581, node: null,
    applied: { folders: [{ name: "tax", vmPath: "/host/r/Users/ann/Tax", writable: false }], environment: { CHROMIUM_NO_SANDBOX: "1" } },
    createdAt: "2026-12-07T12:00:00.000Z", lastUsedAt: "2026-12-07T12:00:00.000Z", state: "ready", ...overrides,
  });
  const kept = record({
    computerId: "cmp_1111111111", owner: { kind: "user", name: "Books", folders: ["AutoByteus-Shared", "Tax"] }, applied: null, state: "stopped",
    node: { port: 47_582, nodeId: "srv_books", runMemoryFolder: "/data/computers/cmp_1111111111/run-memory" },
  });
  const file = () => path.join(root, "computer-lists", "computers.json");

  it("writes computer-lists/computers.json, outside the computers folder the VM can write, and reads both owners back", async () => {
    const store = new ComputerRecordsStore(root);
    expect(await store.read()).toEqual([]);
    await store.write([record(), kept]);
    expect(JSON.parse(fs.readFileSync(file(), "utf8"))).toEqual({ computers: [record(), kept] });
    expect(fs.existsSync(path.join(root, "computers", "computers.json"))).toBe(false);
    expect(await store.read()).toEqual([record(), kept]);
  });

  it("leaves out an entry it cannot read (the released shape included) and keeps the others", async () => {
    fs.mkdirSync(path.dirname(file()));
    fs.writeFileSync(file(), JSON.stringify({ computers: [
      record(), { sandboxId: "sbx_old" },
      { ...record({ computerId: "cmp_4444444444" }), owner: undefined, createdByRunId: "run-1" },
      record({ computerId: "cmp_2222222222", state: "expired" as never }), record({ computerId: "cmp_3333333333", screenPort: 0 }),
      { ...kept, computerId: "cmp_5555555555", owner: { kind: "user", name: "Books" } },
      { ...kept, computerId: "cmp_6666666666", applied: { folders: [{ name: "x" }], environment: {} } },
      kept,
    ] }));
    expect((await new ComputerRecordsStore(root).read()).map((entry) => entry.computerId)).toEqual(["cmp_0a1b2c3d4e", "cmp_1111111111"]);
  });

  it("an unreadable file reads as no computers and is kept as it is until the next write", async () => {
    fs.mkdirSync(path.dirname(file()));
    fs.writeFileSync(file(), "{ broken");
    expect(await new ComputerRecordsStore(root).read()).toEqual([]);
    expect(fs.readFileSync(file(), "utf8")).toBe("{ broken");
  });
});
