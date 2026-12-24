import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { composeFileShares } from "../../../src/compositions/file-shares-composition.js";
import { ExtensionError } from "../../../src/extensions/domain/extension-error.js";
import { bindProcessFileShares, processFileShares } from "../../../src/file-shares/file-shares.js";

/** autobyteus-834: a host's file shares: the role's action at each use, the run folder check, and the end at removal. */
const roots: string[] = [];
const before = processFileShares();
afterEach(async () => {
  bindProcessFileShares(before);
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});

const skillLinksDir = "/Volumes/autobyteus-files/.skills";
const share = { from: { nodeId: "srv_desktop", name: "desktop" }, name: "projects", path: "/Volumes/autobyteus-files/projects", folder: null, state: "unreachable" };

const setup = async (input: { extensions?: "none" } = {}) => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "file-shares-composition-"));
  roots.push(dataDir);
  let removed: ((extension: { description: { provides: string } }) => void) | null = null;
  const extensions = {
    enabledProvider: vi.fn(async (): Promise<string | null> => "shared-file-system"),
    installedProvider: vi.fn(async (): Promise<string | null> => "shared-file-system"),
    callAction: vi.fn(async (): Promise<unknown> => ({ skillLinksDir, shares: [share] })),
    onRemoved: vi.fn((listener: (extension: { description: { provides: string } }) => void) => { removed = listener; return () => undefined; }),
  };
  let check: { unavailable(folder: string): Promise<string | null> } | null = null;
  const shares = composeFileShares({ extensions: input.extensions === "none" ? null : extensions as never, ownNodeId: async () => "srv_studio",
    workspaces: { useRunFolderCheck: (given) => { check = given; } }, dataDir });
  return { shares, extensions, unavailable: (folder: string) => check!.unavailable(folder), remove: (provides: string) => removed!({ description: { provides } }) };
};

describe("composeFileShares", () => {
  it("gives the process its shares and the workspace manager its check, asking the role's extension at each use", async () => {
    const t = await setup();
    expect(processFileShares()).toBe(t.shares);
    expect(await t.shares.list()).toMatchObject([{ name: "projects", state: "unreachable" }]);
    expect(t.extensions.callAction).toHaveBeenCalledWith("shared-file-system", "shares", { json: {}, bytes: null });
    await t.shares.changed({ skillLinksDir, shares: [share] });
    expect(await t.unavailable(`${share.path}/site`)).toContain("can’t be reached");
  });

  it("tells off, being updated and broken apart from not installed", async () => {
    const t = await setup();
    await t.shares.changed({ skillLinksDir, shares: [share] });
    const availability = () => t.shares.availability(share.path);
    t.extensions.enabledProvider.mockResolvedValue(null);
    expect(await availability()).toMatchObject({ sentence: expect.stringContaining("is off on this computer") });
    t.extensions.installedProvider.mockResolvedValue(null);
    expect(await availability()).toEqual({ state: "outside" });
    t.extensions.enabledProvider.mockResolvedValue("shared-file-system");
    for (const [code, sentence] of [["EXTENSION_BUSY", "being updated"], ["EXTENSION_OFF", "is off on this computer"], ["EXTENSION_FAILED", "doesn’t work"]]) {
      t.extensions.callAction.mockRejectedValueOnce(new ExtensionError(code as never, "no"));
      expect(await availability()).toMatchObject({ sentence: expect.stringContaining(sentence!) });
    }
  });

  it("ends the shares when the extension that provides them is removed, and no other", async () => {
    const t = await setup();
    await t.shares.changed({ skillLinksDir, shares: [share] });
    t.remove("computer-engine");
    expect(await t.shares.shareOf(share.path)).not.toBeNull();
    t.remove("shared-file-system");
    await vi.waitFor(async () => expect(await t.shares.shareOf(share.path)).toBeNull());
  });

  it("has no shares on a host without extensions", async () => {
    const t = await setup({ extensions: "none" });
    expect(await t.shares.list()).toEqual([]);
    expect(await t.unavailable(share.path)).toBeNull();
  });
});
