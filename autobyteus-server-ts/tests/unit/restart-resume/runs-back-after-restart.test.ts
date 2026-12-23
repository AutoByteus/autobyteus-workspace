import { afterEach, describe, expect, it, vi } from "vitest";
import { RunsBackAfterRestart } from "../../../src/restart-resume/runs-back-after-restart.js";

/**
 * autobyteus-834: the runs of the previous session come back at once, except those that work in a shared folder: they
 * wait until it can be used. For each group the woken runs go first, then the idle ones.
 */
afterEach(() => { vi.restoreAllMocks(); });

const root = (rootRunId: string) => ({ rootSubjectKind: "agent" as const, rootRunId });
const woken = (rootRunId: string) => ({ root: root(rootRunId), agentRunId: rootRunId }) as never;
const SHARED = "/Volumes/autobyteus-files/projects/site";

const setup = (options: { folders?: Record<string, string[]> } = {}) => {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  const folders: Record<string, string[]> = options.folders ?? { local: ["/Users/me/work"], mixed: ["/Users/me/work", SHARED], shared: [SHARED] };
  let state: "outside" | "usable" | "coming" | "away" = "away";
  const calls: string[] = [];
  const names = (roots: readonly { rootRunId: string }[]) => roots.map((item) => item.rootRunId).join(",");
  let running = ["shared", "local"].map(root);
  const restorer = {
    pending: () => running,
    restore: vi.fn(async (runs = running) => { calls.push(`restore ${names(runs)}`); }),
    leave: vi.fn((runs: readonly { rootRunId: string }[], reason: string) => { calls.push(`leave ${names(runs)}: ${reason}`); }),
  };
  const resumer = {
    resumeAfterRestart: vi.fn(async (previous: { recorded: number; updateEntries: readonly { root: { rootRunId: string } }[] }) => {
      calls.push(`resume ${previous.recorded}: ${names(previous.updateEntries.map((entry) => entry.root))}`);
    }),
  };
  const runsBack = new RunsBackAfterRestart({
    foldersOf: async (run) => folders[run.rootRunId] ?? [],
    availability: async (folder) => ({ state: folder.startsWith("/Volumes/") ? state : "outside" }),
    resumer: resumer as never, restorer: restorer as never, askEveryMs: 5,
  });
  const previous = { updateEntries: [woken("local"), woken("shared")] } as never;
  return { runsBack, previous, calls, restorer, resumer, become: (next: typeof state) => { state = next; } };
};

describe("RunsBackAfterRestart", () => {
  it("brings the runs in no share back at once, and those in a share when it can be used: woken first, then idle", async () => {
    const t = setup();
    const done = t.runsBack.run(t.previous);
    await vi.waitFor(() => expect(t.calls).toEqual(["resume 1: local", "restore local"]));
    t.become("coming");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(t.calls).toHaveLength(2);
    t.become("usable");
    await done;
    expect(t.calls.slice(2)).toEqual(["resume 1: shared", "restore shared"]);
  });

  it("leaves the runs of a share that is no longer known as stopped", async () => {
    const t = setup();
    const done = t.runsBack.run(t.previous);
    await vi.waitFor(() => expect(t.calls).toHaveLength(2));
    t.become("outside");
    await done;
    expect(t.calls.slice(2)).toEqual(["leave shared: its folder is no longer shared"]);
    expect(t.resumer.resumeAfterRestart).toHaveBeenCalledOnce();
  });

  it("ends the waits when the node ends; the waiting runs are not touched", async () => {
    const t = setup();
    const done = t.runsBack.run(t.previous);
    await vi.waitFor(() => expect(t.calls).toHaveLength(2));
    t.runsBack.stop();
    await done;
    expect(t.calls).toHaveLength(2);
    expect(t.restorer.leave).not.toHaveBeenCalled();
  });

  it("works with no previous session, and never throws", async () => {
    const t = setup({ folders: {} });
    await t.runsBack.run(null);
    expect(t.calls).toEqual(["restore shared,local"]);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    t.restorer.restore.mockRejectedValueOnce(new Error("broken"));
    await t.runsBack.run(null);
    expect(warn).toHaveBeenCalledWith("Runs after the restart: broken");
  });
});
