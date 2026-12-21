import { describe, expect, it, vi } from "vitest";
import { UserInstalls } from "../../../../src/runtime-management/agent-runtimes/user-installs.js";
import { CLAUDE, FakeProcess, strategy, newest } from "./agent-runtime-status-fixtures.js";

/** autobyteus-344 UC-013: the user's own installs update with the vendor's command; nothing is installed or kept. */
const harness = () => {
  const processes: FakeProcess[] = [];
  const installs = new UserInstalls((argv, options) => {
    const process = new FakeProcess(argv, options.timeoutMs);
    processes.push(process);
    return process as never;
  });
  const claude = strategy(CLAUDE, { readLatestVersion: vi.fn(async () => newest("2.1.304")) });
  return { installs, processes, claude };
};

describe("UserInstalls", () => {
  it("never tries to run a node-only Switch without a command", () => {
    const h = harness();
    expect(() => h.installs.startSwitchChannel(h.claude, "command", "1.0.0", {
      channel: "other", version: "2.0.0", switchArgv: null,
    })).toThrow("This switch has no command.");
    expect(h.processes).toHaveLength(0);
  });

  it("reads the newest version from the vendor's source and runs the vendor's update command", async () => {
    const h = harness();
    expect(await h.installs.readNewestVersion(h.claude, "/opt/bin/claude")).toEqual(newest("2.1.304"));
    const operation = h.installs.startUpdate(h.claude, "/opt/bin/claude", "2.1.302");
    expect(h.processes[0]!.argv).toEqual(["/opt/bin/claude", "update"]);
    expect(operation.command).toBe("claude update");
    h.processes[0]!.line = "Downloading 2.1.304";
    expect(operation.latestLine()).toBe("Downloading 2.1.304");
  });

  it("is installed only when the command exits 0 and a newer version then runs", async () => {
    const h = harness();
    vi.mocked(h.claude.readVersion).mockResolvedValue("2.1.304");
    const updated = h.installs.startUpdate(h.claude, "/opt/bin/claude", "2.1.302");
    h.processes[0]!.exit(0, "Updated.");
    expect(await updated.finished).toEqual({ result: "installed", version: "2.1.304" });

    vi.mocked(h.claude.readVersion).mockResolvedValue("2.1.302");
    const same = h.installs.startUpdate(h.claude, "/opt/bin/claude", "2.1.302");
    h.processes[1]!.exit(0, "Claude is up to date!");
    expect(await same.finished).toEqual({ result: "failed", error: "Claude is up to date!" });

    vi.mocked(h.claude.readVersion).mockResolvedValue("2.1.304");
    const failed = h.installs.startUpdate(h.claude, "/opt/bin/claude", "2.1.302");
    h.processes[2]!.exit(1, "");
    expect(await failed.finished).toEqual({ result: "failed", error: "claude update exited with code 1." });
  });

  it("a cancel ends the vendor process; it never installs, keeps or skips a version", async () => {
    const h = harness();
    const operation = h.installs.startUpdate(h.claude, "/opt/bin/claude", "2.1.302");
    operation.cancel();
    expect(h.processes[0]!.cancelled).toBe(true);
    expect((await operation.finished).result).toBe("failed");
    expect(h.installs.startInstall()).toBeNull();
    expect(h.installs.copiesOf()).toBeNull();
    expect(() => h.installs.startUsePrevious()).toThrow("User installs keep no previous version.");
  });
});
