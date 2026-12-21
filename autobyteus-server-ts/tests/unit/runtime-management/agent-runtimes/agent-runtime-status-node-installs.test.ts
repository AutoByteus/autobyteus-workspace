import { describe, expect, it, vi } from "vitest";
import { AgentRuntimeError } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-status-service.js";
import type { SignInReading } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import type { NewestVersionReading } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-types.js";
import { AGY, build, CLAUDE, CODEX, deferred, GROK, settle } from "./agent-runtime-status-fixtures.js";
import { FakeNodeInstaller } from "./fake-node-installer.js";

const node = (input: Parameters<typeof build>[0] = {}) => {
  const installer = new FakeNodeInstaller();
  const built = build({ ...input, installer });
  return { ...built, installer };
};

const codeOf = (action: () => void): string | null => {
  try { action(); } catch (error) { return (error as AgentRuntimeError).code; }
  return null;
};

describe("AgentRuntimeStatusService on image adoption (CR-002)", () => {
  it.each(["page", "background"])("replaces a %s check before it can announce the old version on the new channel", async (source) => {
    const started = deferred<void>();
    const old = deferred<string>();
    const readVersion = vi.fn(async () => "2.0.25").mockImplementationOnce(() => {
      started.resolve();
      return old.promise;
    });
    const h = node({ strategies: { [GROK]: { readVersion } } });
    const announced: string[] = [];
    h.service.setUpdateStateListener(() => {
      const status = h.service.listUpdateStates().find((state) => state.runtimeKind === GROK)!;
      if (status.checked) announced.push(`${status.installedVersion} -> ${status.latestVersion}`);
    });

    const first = source === "page" ? h.service.checkAll() : h.service.checkInBackground(GROK);
    await started.promise;
    h.installer.readings.set(GROK, { version: "2.0.25", channel: "unified", newerChannel: null });
    const changed = h.service.recheckChangedCopy(GROK);
    old.resolve("1.0.106");
    await Promise.all([first, changed]);
    await settle();

    expect(h.row(GROK)).toMatchObject({
      installedVersion: "2.0.25", latestVersion: "2.0.25", channel: "unified", newerChannel: null,
      updateState: "upToDate", accountState: source === "page" ? "signedIn" : "notApplicable",
    });
    expect(announced).toEqual(["2.0.25 -> 2.0.25"]);
    expect(readVersion).toHaveBeenCalledTimes(2);
    expect(h.read.mock.calls.filter(([kind]) => kind === GROK)).toHaveLength(source === "page" ? 1 : 0);
    await h.service.close();
  });

  it("clears the previous offer while a fresh channel read is pending, without starting an account check", async () => {
    const readVersion = vi.fn(async () => "2.0.25").mockResolvedValueOnce("1.0.106");
    const h = node({ strategies: { [GROK]: { readVersion } } });
    h.installer.readings.set(GROK, {
      version: "1.0.116", channel: "stable", newerChannel: { channel: "unified", version: "2.0.25", switchArgv: null },
    });
    await h.service.checkInBackground(GROK);
    expect(h.row(GROK).updateState).toBe("updateAvailable");

    const latest = deferred<NewestVersionReading>();
    vi.spyOn(h.installer, "readNewestVersion").mockReturnValueOnce(latest.promise);
    const announce = vi.fn();
    h.service.setUpdateStateListener(announce);
    const changed = h.service.recheckChangedCopy(GROK);
    await settle();
    expect(h.row(GROK)).toMatchObject({
      installedVersion: "2.0.25", updateState: "checking", latestVersion: null, channel: null, newerChannel: null,
    });
    expect(announce).not.toHaveBeenCalled();
    latest.resolve({ version: "2.0.25", channel: "unified", newerChannel: null });
    await changed;
    expect(announce).toHaveBeenCalledOnce();
    expect(h.read).not.toHaveBeenCalled();
    await h.service.close();
  });

  it("ignores an old channel and sign-in arriving after the replacement check", async () => {
    const oldLatest = deferred<NewestVersionReading>();
    const oldAccount = deferred<SignInReading>();
    const readVersion = vi.fn(async () => "2.0.25").mockResolvedValueOnce("1.0.106");
    const account = vi.fn(async (): Promise<SignInReading> => ({ state: "signedIn" })).mockReturnValueOnce(oldAccount.promise);
    const h = node({ strategies: { [GROK]: { readVersion } }, readings: { [GROK]: account } });
    const readNewest = h.installer.readNewestVersion.bind(h.installer);
    vi.spyOn(h.installer, "readNewestVersion").mockImplementation((strategy) =>
      strategy.runtimeKind === GROK && readVersion.mock.calls.length === 1 ? oldLatest.promise : readNewest(strategy));

    await h.service.checkAll();
    expect(h.row(GROK)).toMatchObject({ installedVersion: "1.0.106", updateState: "checking", accountState: "checking" });
    h.installer.readings.set(GROK, { version: "2.0.25", channel: "unified", newerChannel: null });
    await h.service.recheckChangedCopy(GROK);
    await settle();
    const current = h.row(GROK);
    expect(current).toMatchObject({ installedVersion: "2.0.25", channel: "unified", accountState: "signedIn", updateState: "upToDate" });

    const announce = vi.fn();
    h.service.setUpdateStateListener(announce);
    oldLatest.resolve({ version: "1.0.116", channel: "stable", newerChannel: null });
    oldAccount.resolve({ state: "signedOut", detail: "" });
    await settle();
    expect(h.row(GROK)).toEqual(current);
    expect(announce).not.toHaveBeenCalled();
    await h.service.close();
  });
});

describe("AgentRuntimeStatusService on node installs: updates (DS-003, C-11)", () => {
  it("refuses a Switch while Grok agents run, then passes the offer without a vendor command", async () => {
    const h = node();
    const newerChannel = { channel: "unified", version: "2.0.25", switchArgv: null };
    h.installer.readings.set(GROK, { version: "1.0.0", channel: "stable", newerChannel });
    await h.service.checkAll();
    await settle();
    expect(h.row(GROK)).toMatchObject({ channel: "stable", newerChannel, updateState: "upToDate" });
    h.agents[GROK] = 1;
    expect(codeOf(() => h.service.startSwitchChannel(GROK))).toBe("AGENT_RUNTIME_AGENTS_RUNNING");
    expect(h.installer.started).toHaveLength(0);
    h.agents[GROK] = 0;
    h.service.startSwitchChannel(GROK);
    expect(h.installer.started[0]).toMatchObject({ what: "switchChannel", args: ["/bin/grok_build", "1.0.0", newerChannel] });
    await h.service.close();
  });

  it("reads the newest version from the installer and updates to it; the row shows the installer's progress and outcome", async () => {
    const h = node();
    h.installer.newest.set(CODEX, "1.2.0");
    await h.service.checkAll();
    await settle();
    expect(h.row(CODEX)).toMatchObject({ latestVersion: "1.2.0", updateState: "updateAvailable", previousVersion: null, skippedVersion: null });
    h.service.startUpdate(CODEX);
    expect(h.installer.started[0]).toMatchObject({ what: "update", kind: CODEX, args: ["/bin/codex_app_server", "1.0.0", "1.2.0"] });
    expect(h.row(CODEX).operation).toEqual({
      kind: "update", state: "running", command: `install ${CODEX} 1.2.0`, step: "added 12 packages", fromVersion: "1.0.0",
    });
    vi.mocked(h.strategies[0]!.readVersion).mockResolvedValue("1.2.0");
    h.installer.copies.set(CODEX, { previousVersion: "1.0.0", skipped: null });
    h.installer.started[0]!.settle({ result: "installed", version: "1.2.0" });
    await settle(); await settle();
    expect(h.row(CODEX)).toMatchObject({
      installedVersion: "1.2.0", updateState: "upToDate", previousVersion: "1.0.0",
      operation: { kind: "update", state: "succeeded", fromVersion: "1.0.0", toVersion: "1.2.0" },
    });
  });

  it("shows the installer's failure text after its rollback, and keeps the version it rolled back to", async () => {
    const h = node();
    h.installer.newest.set(CLAUDE, "2.1.350");
    await h.service.checkAll();
    await settle();
    const result = h.service.runUpdate(CLAUDE);
    h.installer.copies.set(CLAUDE, { previousVersion: null, skipped: { version: "2.1.350", reason: "failedCheck" } });
    h.installer.started[0]!.settle({ result: "failed", error: "claude 2.1.350 did not start on this node; 1.0.0 is in use again." });
    expect(await result).toEqual({ result: "failed", error: "claude 2.1.350 did not start on this node; 1.0.0 is in use again." });
    await settle();
    expect(h.row(CLAUDE)).toMatchObject({
      installedVersion: "1.0.0", latestVersion: "2.1.350", skippedVersion: { version: "2.1.350", reason: "failedCheck" },
      operation: { kind: "update", state: "failed", error: "claude 2.1.350 did not start on this node; 1.0.0 is in use again." },
    });
  });

  it("refuses an update to the skipped version on both paths, with the reason, and starts nothing", async () => {
    const h = node();
    h.installer.newest.set(CLAUDE, "2.1.350");
    h.installer.newest.set(CODEX, "0.178.0");
    h.installer.copies.set(CLAUDE, { previousVersion: null, skipped: { version: "2.1.350", reason: "failedCheck" } });
    h.installer.copies.set(CODEX, { previousVersion: "0.178.0", skipped: { version: "0.178.0", reason: "wentBack" } });
    await h.service.checkAll();
    await settle();
    expect(await h.service.runUpdate(CLAUDE)).toEqual({ result: "refused", reason: "VERSION_SKIPPED", runningAgents: 0 });
    expect(() => h.service.startUpdate(CLAUDE)).toThrow("Version 2.1.350 was skipped on this node: it did not start.");
    expect(() => h.service.startUpdate(CODEX)).toThrow("Version 0.178.0 was skipped on this node: you went back from it.");
    expect(codeOf(() => h.service.startUpdate(CODEX))).toBe("AGENT_RUNTIME_VERSION_SKIPPED");
    expect(h.installer.started).toEqual([]);
  });

  it("C-11: the update facts keep a failed version as the newest, and report the installed version for one the owner left", async () => {
    const h = node();
    h.installer.newest.set(CLAUDE, "2.1.350");
    h.installer.newest.set(CODEX, "0.178.0");
    h.installer.newest.set(AGY, "1.5.31");
    h.installer.copies.set(CLAUDE, { previousVersion: null, skipped: { version: "2.1.350", reason: "failedCheck" } });
    h.installer.copies.set(CODEX, { previousVersion: "0.178.0", skipped: { version: "0.178.0", reason: "wentBack" } });
    h.installer.copies.set(AGY, { previousVersion: null, skipped: { version: "1.5.30", reason: "wentBack" } });
    for (const kind of [CLAUDE, CODEX, AGY]) await h.service.checkInBackground(kind);
    const facts = Object.fromEntries(h.service.listUpdateStates().map((state) => [state.runtimeKind, state.latestVersion]));
    expect(facts).toMatchObject({ [CLAUDE]: "2.1.350", [CODEX]: "1.0.0", [AGY]: "1.5.31" });
  });
});

describe("AgentRuntimeStatusService on node installs: use previous (DS-004)", () => {
  it("returns to the previous version and shows it on the row", async () => {
    const h = node();
    h.installer.copies.set(CODEX, { previousVersion: "0.177.4", skipped: null });
    await h.service.checkAll();
    await settle();
    h.service.startUsePrevious(CODEX);
    expect(h.row(CODEX).operation).toMatchObject({ kind: "usePrevious", state: "running", fromVersion: "1.0.0", step: "added 12 packages" });
    expect(codeOf(() => h.service.startUsePrevious(CODEX))).toBe("AGENT_RUNTIME_BUSY");
    vi.mocked(h.strategies[0]!.readVersion).mockResolvedValue("0.177.4");
    h.installer.started[0]!.settle({ result: "installed", version: "0.177.4" });
    await settle(); await settle();
    expect(h.row(CODEX)).toMatchObject({
      installedVersion: "0.177.4", operation: { kind: "usePrevious", state: "succeeded", fromVersion: "1.0.0", toVersion: "0.177.4" },
    });
  });

  it("is refused while that runtime's agents run, without a previous copy, and on user installs", async () => {
    const h = node({ agents: { [CODEX]: 2 } });
    h.installer.copies.set(CODEX, { previousVersion: "0.177.4", skipped: null });
    await h.service.checkAll();
    expect(codeOf(() => h.service.startUsePrevious(CODEX))).toBe("AGENT_RUNTIME_AGENTS_RUNNING");
    expect(codeOf(() => h.service.startUsePrevious(CLAUDE))).toBe("AGENT_RUNTIME_NO_PREVIOUS_VERSION");
    const user = build();
    await user.service.checkAll();
    expect(codeOf(() => user.service.startUsePrevious(CLAUDE))).toBe("AGENT_RUNTIME_NO_PREVIOUS_VERSION");
    expect(h.installer.started).toEqual([]);
  });
});

describe("AgentRuntimeStatusService on node installs: a missing agent runtime (DS-009)", () => {
  it("a check that finds it missing installs it, shows the install, and re-checks when it is installed", async () => {
    const version = vi.fn<() => Promise<string | null>>(async () => null);
    const h = node({ strategies: { [AGY]: { readVersion: version } } });
    h.installer.newest.set(AGY, "1.5.31");
    await h.service.checkInBackground(AGY);
    expect(h.installer.started).toMatchObject([{ what: "install", kind: AGY }]);
    expect(h.row(AGY)).toMatchObject({
      installed: false, updateState: "notChecked", operation: { kind: "install", state: "running", command: `install ${AGY}`, step: "added 12 packages" },
    });
    await h.service.checkInBackground(AGY);
    expect(h.installer.started).toHaveLength(1);
    version.mockResolvedValue("1.5.31");
    h.installer.started[0]!.settle({ result: "installed", version: "1.5.31" });
    await settle(); await settle();
    expect(h.row(AGY)).toMatchObject({
      installed: true, installedVersion: "1.5.31", updateState: "upToDate",
      operation: { kind: "install", state: "succeeded", toVersion: "1.5.31" },
    });
  });

  it("shows a failed install with the reason and tries again at the next check", async () => {
    const h = node({ strategies: { [AGY]: { readVersion: vi.fn(async () => null) } } });
    await h.service.checkInBackground(AGY);
    h.installer.started[0]!.settle({ result: "failed", error: "npm ERR! network ETIMEDOUT" });
    await settle();
    expect(h.row(AGY).operation).toEqual({ kind: "install", state: "failed", command: `install ${AGY}`, error: "npm ERR! network ETIMEDOUT" });
    await h.service.checkInBackground(AGY);
    expect(h.installer.started).toHaveLength(2);
  });

  it("installs nothing when the installer does not allow it, and never on user installs", async () => {
    const h = node({ strategies: { [AGY]: { readVersion: vi.fn(async () => null) } } });
    h.installer.installsAllowed = false;
    await h.service.checkAll();
    expect(h.row(AGY)).toMatchObject({ installed: false, operation: null });
    const user = build({ strategies: { [AGY]: { readVersion: vi.fn(async () => null) } } });
    await user.service.checkAll();
    expect(user.row(AGY)).toMatchObject({ installed: false, operation: null, previousVersion: null, skippedVersion: null });
  });

  it("stops a running install when the server closes", async () => {
    const h = node({ strategies: { [AGY]: { readVersion: vi.fn(async () => null) } } });
    await h.service.checkInBackground(AGY);
    await h.service.close();
    expect(h.installer.started[0]!.cancel).toHaveBeenCalledOnce();
  });
});
