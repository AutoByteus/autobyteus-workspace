import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { bindProcessFileShares, FileShares, processFileShares, type SharesCall } from "../../../src/file-shares/file-shares.js";

/**
 * autobyteus-834: what core knows about file shares: the list the extension tells, kept for when it cannot speak; whether
 * a path is in a share; whether a share can be used now, and the sentence the chat shows when it cannot (REQ-011).
 */
const roots: string[] = [];
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
  vi.restoreAllMocks();
});

const skillLinksDir = "/Volumes/autobyteus-files/.skills";
const connected = (state = "connected") => ({ from: { nodeId: "srv_desktop", name: "desktop" }, name: "projects",
  path: "/Volumes/autobyteus-files/projects", folder: null, state });
const own = (state = "ok") => ({ from: null, name: "media", path: "/Volumes/autobyteus-files/media", folder: "/Users/me/media", state });
const IN_CONNECTED = "/Volumes/autobyteus-files/projects/site";

const setup = async (shares: readonly object[] = [own(), connected()]) => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "file-shares-"));
  roots.push(dataDir);
  let call: () => Promise<SharesCall> = async () => ({ answer: { skillLinksDir, shares } });
  const fileShares = new FileShares({ shares: () => call(), ownNodeId: async () => "srv_studio", dataDir,
    timing: { answerMs: 100, waitMs: 200, askAgainMs: 20 } });
  await fileShares.changed({ skillLinksDir, shares });
  const answers = (next: readonly object[]) => { call = async () => ({ answer: { skillLinksDir, shares: next } }); };
  return { dataDir, fileShares, answers, calls: (next: () => Promise<SharesCall>) => { call = next; } };
};

describe("FileShares: what is in a share", () => {
  it("finds a path by the shared path, and the own share by its real folder too", async () => {
    const { fileShares } = await setup();
    expect(await fileShares.shareOf(`${IN_CONNECTED}/a.txt`)).toEqual({
      sharedFolder: { nodeId: "srv_desktop", name: "projects" }, inside: "site/a.txt", sharedPath: `${IN_CONNECTED}/a.txt` });
    expect(await fileShares.shareOf("/Users/me/media/clip.mp4")).toEqual({
      sharedFolder: { nodeId: "srv_studio", name: "media" }, inside: "clip.mp4", sharedPath: "/Volumes/autobyteus-files/media/clip.mp4" });
    expect(await fileShares.shareOf("/Users/me/other/clip.mp4")).toBeNull();
    expect(await fileShares.shareOf("/Volumes/autobyteus-files/projects-2/a")).toBeNull();
    expect(await fileShares.sharedPathOf({ nodeId: "srv_studio", name: "media" })).toBe("/Volumes/autobyteus-files/media");
    expect(await fileShares.sharedPathOf({ nodeId: "srv_other", name: "media" })).toBeNull();
  });

  it("keeps the list without states, for the next start of the node, and ends the shares when the extension is removed", async () => {
    const { dataDir, fileShares } = await setup();
    const file = path.join(dataDir, "file-shares", "known-shares.json");
    const stored = JSON.parse(await fs.readFile(file, "utf8"));
    const { state: _own, ...knownOwn } = own();
    const { state: _connected, ...knownConnected } = connected();
    expect(stored).toEqual({ skillLinksDir, shares: [knownOwn, knownConnected] });
    expect((await fs.stat(file)).mode & 0o777).toBe(0o600);
    const again = new FileShares({ shares: async () => ({ unavailable: "noAnswer" }), ownNodeId: async () => "srv_studio", dataDir });
    expect((await again.shareOf(IN_CONNECTED))?.sharedFolder.name).toBe("projects");

    await fileShares.removed();
    expect(await fileShares.shareOf(IN_CONNECTED)).toBeNull();
    expect(await fileShares.skillLinksDir()).toBe(skillLinksDir);
  });

  it("does not take an answer it cannot read", async () => {
    const { fileShares } = await setup();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    for (const bad of [null, { shares: [] }, { skillLinksDir, shares: [{ ...own(), path: "relative" }] },
      { skillLinksDir, shares: [{ ...own(), name: "a/b" }] }, { skillLinksDir, shares: [{ ...connected(), state: "ok" }] }]) {
      await fileShares.changed(bad);
    }
    expect(warn).toHaveBeenCalledTimes(5);
    expect((await fileShares.shareOf(IN_CONNECTED))?.sharedFolder.name).toBe("projects");
  });

  it("tells every listener after the new list is known, also when one of them fails", async () => {
    const { fileShares } = await setup();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const seen: unknown[] = [];
    fileShares.onChanged(() => { throw new Error("no"); });
    const stop = fileShares.onChanged(async () => { seen.push(await fileShares.shareOf(IN_CONNECTED)); });
    await fileShares.changed({ skillLinksDir, shares: [] });
    expect(seen).toEqual([null]);
    expect(warn).toHaveBeenCalledOnce();
    stop();
    await fileShares.changed({ skillLinksDir, shares: [connected()] });
    expect(seen).toHaveLength(1);
  });
});

describe("FileShares: whether a share can be used now", () => {
  it("lists the shares with their states, and none when the extension cannot say", async () => {
    const t = await setup();
    expect(await t.fileShares.list()).toEqual([
      { computer: null, name: "media", path: "/Volumes/autobyteus-files/media", state: "ok" },
      { computer: "desktop", name: "projects", path: "/Volumes/autobyteus-files/projects", state: "connected" },
    ]);
    for (const unavailable of ["notInstalled", "off", "updating"] as const) {
      t.calls(async () => ({ unavailable }));
      expect(await t.fileShares.list()).toEqual([]);
    }
  });

  it.each([
    ["connecting", "coming", "“projects” on desktop isn’t connected yet. Try again in a moment."],
    ["unreachable", "away", "“projects” on desktop can’t be reached. Check that it is on and connected, then try again."],
    ["off", "away", "Shared File System is off on desktop. Turn it on there to use “projects”, then try again."],
    ["diskAway", "away", "The disk of “projects” isn’t connected to desktop. Connect it, then try again."],
    ["notAllowedThere", "away", "desktop isn’t allowed to use the disk of “projects”. Open Shared File System there to allow it, then try again."],
    ["notAllowedHere", "away", "This computer isn’t allowed to use “projects”. Open Shared File System to allow it, then try again."],
    ["ended", "away", "“projects” is no longer shared by desktop."],
  ])("a connected share that is %s", async (state, expected, sentence) => {
    const t = await setup();
    t.answers([connected(state)]);
    expect(await t.fileShares.availability(IN_CONNECTED)).toEqual({ state: expected, sentence });
  });

  it.each([
    ["starting", "coming", "“media” on this computer isn’t connected yet. Try again in a moment."],
    ["diskAway", "away", "The disk of “media” isn’t connected to this computer. Connect it, then try again."],
    ["notAllowed", "away", "This computer isn’t allowed to use the disk of “media”. Open Shared File System to allow it, then try again."],
    ["folderGone", "away", "The folder of “media” isn’t there any more. Put it back, then try again."],
  ])("the own share that is %s", async (state, expected, sentence) => {
    const t = await setup();
    t.answers([own(state)]);
    expect(await t.fileShares.availability("/Volumes/autobyteus-files/media")).toEqual({ state: expected, sentence });
    // The real folder of the own share is an ordinary folder.
    expect(await t.fileShares.availability("/Users/me/media")).toEqual({ state: "outside" });
  });

  it("says why when the extension on this computer cannot speak", async () => {
    const t = await setup();
    t.calls(async () => ({ unavailable: "off" }));
    expect(await t.fileShares.availability(IN_CONNECTED)).toEqual({ state: "away",
      sentence: "Shared File System is off on this computer. Turn it on to use “projects”, then try again." });
    t.calls(async () => ({ unavailable: "updating" }));
    expect(await t.fileShares.availability(IN_CONNECTED)).toEqual({ state: "coming",
      sentence: "Shared File System is being updated on this computer. Try again in a moment." });
    t.calls(() => new Promise<SharesCall>(() => undefined));
    expect(await t.fileShares.availability(IN_CONNECTED)).toEqual({ state: "away",
      sentence: "Shared File System doesn’t work on this computer, so “projects” can’t be used. See Settings → Extensions." });
    t.calls(async () => ({ unavailable: "notInstalled" }));
    expect(await t.fileShares.availability(IN_CONNECTED)).toEqual({ state: "outside" });
  });

  it("asks nothing for a folder outside every share", async () => {
    const t = await setup();
    const shares = vi.fn(async (): Promise<SharesCall> => ({ unavailable: "noAnswer" }));
    t.calls(shares);
    expect(await t.fileShares.availability("/Users/me/work")).toEqual({ state: "outside" });
    expect(await t.fileShares.unavailable("/Users/me/work")).toBeNull();
    expect(shares).not.toHaveBeenCalled();
  });

  it("a start waits for a share that is coming, and takes the sentence when it does not come in time or is away", async () => {
    const t = await setup();
    let asked = 0;
    t.calls(async () => ({ answer: { skillLinksDir, shares: [connected(++asked < 3 ? "connecting" : "connected")] } }));
    expect(await t.fileShares.unavailable(IN_CONNECTED)).toBeNull();
    expect(asked).toBe(3);
    t.answers([connected("connecting")]);
    const started = Date.now();
    expect(await t.fileShares.unavailable(IN_CONNECTED)).toContain("isn’t connected yet");
    expect(Date.now() - started).toBeGreaterThanOrEqual(200);
    asked = 0;
    t.calls(async () => { asked += 1; return { answer: { skillLinksDir, shares: [connected("unreachable")] } }; });
    expect(await t.fileShares.unavailable(IN_CONNECTED)).toContain("can’t be reached");
    expect(asked).toBe(1);
  });
});

describe("the process's file shares", () => {
  it("are what the host gave; without a host they are refused", async () => {
    const before = processFileShares();
    bindProcessFileShares(null);
    expect(() => processFileShares()).toThrow("No host gave this process its file shares.");
    bindProcessFileShares(before);
    expect(processFileShares()).toBe(before);
  });
});
