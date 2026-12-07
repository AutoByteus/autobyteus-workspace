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

describe("ComputerRecordsStore", () => {
  const record = (overrides: Partial<ComputerRecord> = {}): ComputerRecord => ({
    computerId: "cmp_0a1b2c3d4e", image: "autobyteus/chrome-vnc@sha256:x", workspaceFolder: "/data/computers/cmp_0a1b2c3d4e/workspace",
    screenPort: 47_581, node: null, createdAt: "2026-12-07T12:00:00.000Z", lastUsedAt: "2026-12-07T12:00:00.000Z",
    createdByRunId: "run-1", state: "ready", ...overrides,
  });

  it("writes computers/computers.json and reads both kinds back; a missing file is empty", async () => {
    const store = new ComputerRecordsStore(root);
    expect(await store.read()).toEqual([]);
    const withNode = record({ computerId: "cmp_1111111111", node: { port: 47_582, nodeId: null, runMemoryFolder: "/data/computers/cmp_1111111111/run-memory" } });
    await store.write([record(), withNode]);
    expect(JSON.parse(fs.readFileSync(path.join(root, "computers", "computers.json"), "utf8"))).toEqual({ computers: [record(), withNode] });
    expect(await store.read()).toEqual([record(), withNode]);
  });

  it("leaves out an entry it cannot read and keeps the others", async () => {
    fs.mkdirSync(path.join(root, "computers"));
    fs.writeFileSync(path.join(root, "computers", "computers.json"), JSON.stringify({ computers: [
      record(), { sandboxId: "sbx_old" }, record({ computerId: "cmp_2222222222", state: "expired" as never }), record({ computerId: "cmp_3333333333", screenPort: 0 }),
    ] }));
    expect((await new ComputerRecordsStore(root).read()).map((entry) => entry.computerId)).toEqual(["cmp_0a1b2c3d4e"]);
  });
});
