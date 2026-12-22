import { accountStatusFixture } from "../../../helpers/runtime-account-fixtures.js";
import { describe, expect, it, vi } from "vitest";
import {
  AgentRuntimeError, AgentRuntimeStatusService,
} from "../../../../src/runtime-management/agent-runtimes/agent-runtime-status-service.js";
import { isSignInBrowserAvailable } from "../../../../src/runtime-management/agent-runtimes/sign-in-browser-availability.js";
import type { SignInReading } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import type { AgentRuntimeKind, NewestVersionReading } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-types.js";
import { UserInstalls } from "../../../../src/runtime-management/agent-runtimes/user-installs.js";
import { AGY, build, CLAUDE, CODEX, deferred, GROK, settle, strategy, newest, withNewerChannel } from "./agent-runtime-status-fixtures.js";

describe("AgentRuntimeStatusService checks", () => {
  it("lists the four runtimes in order and never starts work when read", () => {
    const { service, strategies } = build();
    expect(service.list().map((entry) => [entry.runtimeKind, entry.installed, entry.updateState, entry.checkedAt]))
      .toEqual([[CODEX, false, "notChecked", null], [CLAUDE, false, "notChecked", null], [AGY, false, "notChecked", null], [GROK, false, "notChecked", null]]);
    for (const entry of strategies) expect(entry.readVersion).not.toHaveBeenCalled();
  });

  it("settles once installed versions are read; newest versions and sign-in arrive per runtime, independently", async () => {
    const claudeLatest = deferred<NewestVersionReading>();
    const grokLatest = deferred<NewestVersionReading>();
    const { service, row, read } = build({
      strategies: {
        [CODEX]: { readVersion: vi.fn(async () => "0.163.0"), readLatestVersion: vi.fn(async () => newest("0.163.0")) },
        [CLAUDE]: { readVersion: vi.fn(async () => "2.1.302"), readLatestVersion: vi.fn(() => claudeLatest.promise) },
        [AGY]: { readVersion: vi.fn(async () => null) },
        [GROK]: { readVersion: vi.fn(async () => "1.0.62"), readLatestVersion: vi.fn(() => grokLatest.promise) },
      },
      readings: { [CODEX]: { state: "signedOut", detail: "no logged-in account." }, [CLAUDE]: { state: "unknown", detail: "x" } },
    });

    await service.checkAll();
    expect(row(CLAUDE)).toMatchObject({ installed: true, installedVersion: "2.1.302", updateState: "checking" });
    expect(row(AGY)).toMatchObject({
      installed: false, installedVersion: null, updateState: "notChecked", accounts: [{ state: "notApplicable" }],
      installInstructionsUrl: `https://install.example/${AGY}`,
    });
    await settle();
    expect(row(CODEX)).toMatchObject({ updateState: "upToDate", latestVersion: "0.163.0", accounts: [{ state: "signedOut" }] });
    expect(row(CODEX).checkedAt).toBeInstanceOf(Date);

    // One source failing never touches another row, nor the installed version.
    grokLatest.reject(new Error("offline"));
    await settle();
    expect(row(GROK)).toMatchObject({ updateState: "checkFailed", installedVersion: "1.0.62", latestVersion: null });
    expect(row(CLAUDE).updateState).toBe("checking");

    claudeLatest.resolve(newest("2.1.304"));
    await settle();
    expect(row(CLAUDE)).toMatchObject({ updateState: "updateAvailable", latestVersion: "2.1.304", accounts: [{ state: "unknown" }] });
    expect(read).toHaveBeenCalledWith(CODEX, { cwd: "/home/user", account: expect.objectContaining({ accountId: "default" }) });
    expect(read).not.toHaveBeenCalledWith(AGY, expect.anything());
  });

  it("replaces the full channel reading on each check, including failure, recovery and removal", async () => {
    const readVersion = vi.fn<() => Promise<string | null>>().mockResolvedValue("1.0.0");
    const readLatestVersion = vi.fn(async () => withNewerChannel);
    const { service, row } = build({ strategies: { [GROK]: { readVersion, readLatestVersion } } });
    const check = async () => { await service.checkAll(); await settle(); return row(GROK); };
    const current = { updateState: "upToDate", latestVersion: "1.0.0", channel: "stable", newerChannel: withNewerChannel.newerChannel };
    expect(await check()).toMatchObject(current);
    readLatestVersion.mockResolvedValueOnce({ ...withNewerChannel, newerChannel: null });
    expect(await check()).toMatchObject({ ...current, newerChannel: null });
    expect(await check()).toMatchObject(current);
    readLatestVersion.mockRejectedValueOnce(new Error("own check failed"));
    const cleared = { latestVersion: null, channel: null, newerChannel: null };
    expect(await check()).toMatchObject({ ...cleared, updateState: "checkFailed" });
    expect(await check()).toMatchObject(current);
    readVersion.mockResolvedValueOnce(null);
    expect(await check()).toMatchObject({ ...cleared, updateState: "notChecked", installed: false });
  });

  it("offers the own newest version even when the other channel has a newer one", async () => {
    const { service, row } = build({ strategies: {
      [GROK]: { readLatestVersion: async () => ({ ...withNewerChannel, version: "1.0.116" }) },
    } });
    await service.checkAll();
    await settle();
    expect(row(GROK)).toMatchObject({
      updateState: "updateAvailable", latestVersion: "1.0.116", channel: "stable", newerChannel: withNewerChannel.newerChannel,
    });
  });

  it("shows full versions and offers the release of an installed prerelease, by SemVer precedence (AC-002)", async () => {
    const { service, row } = build({
      strategies: {
        [CLAUDE]: { readVersion: vi.fn(async () => "0.2.2-rc.1"), readLatestVersion: vi.fn(async () => newest("0.2.2")) },
        [GROK]: { readVersion: vi.fn(async () => "0.2.2-rc.1"), readLatestVersion: vi.fn(async () => newest("0.2.2-rc.1")) },
      },
    });
    await service.checkAll();
    await settle();
    expect(row(CLAUDE)).toMatchObject({ installedVersion: "0.2.2-rc.1", latestVersion: "0.2.2", updateState: "updateAvailable" });
    expect(row(GROK)).toMatchObject({ installedVersion: "0.2.2-rc.1", latestVersion: "0.2.2-rc.1", updateState: "upToDate" });
  });

  it("maps a Codex provider without OpenAI sign-in to not applicable (DEC-008)", async () => {
    const { service, row } = build({ readings: { [CODEX]: { state: "notRequired" } } });
    await service.checkAll();
    await settle();
    expect(row(CODEX).accounts[0]!.state).toBe("notApplicable");
  });

  it("shows checking after a background version check until the first sign-in reading completes", async () => {
    const signIn = deferred<SignInReading>();
    const { service, row, read } = build({ readings: { [CODEX]: () => signIn.promise } });
    await service.checkInBackground(CODEX);
    expect(read).not.toHaveBeenCalled();
    expect(row(CODEX)).toMatchObject({ installed: true, checkInProgress: false, accounts: [{ state: "checking" }] });
    await service.checkAll();
    await settle();
    expect(row(CODEX)).toMatchObject({ checkInProgress: true, accounts: [{ state: "checking" }] });
    signIn.resolve({ state: "signedIn" });
    await settle();
    expect(row(CODEX)).toMatchObject({ checkInProgress: false, accounts: [{ state: "signedIn" }] });
    await service.close();
  });

  it("finishes a first page reading even if the version-only check was still running", async () => {
    const latest = deferred<NewestVersionReading>();
    const { service, row, read } = build({ strategies: { [CODEX]: { readLatestVersion: () => latest.promise } } });
    const pass = service.checkInBackground(CODEX);
    await settle();
    expect(row(CODEX).checkInProgress).toBe(true);
    expect(read).not.toHaveBeenCalled();
    await service.checkAll();
    latest.resolve(newest("1.0.0"));
    await pass;
    await settle();
    expect(read.mock.calls.filter(([kind]) => kind === CODEX)).toHaveLength(1);
    expect(row(CODEX).accounts[0]!.state).toBe("signedIn");
    await service.close();
  });

  it("keeps the last account reading while a re-check runs", async () => {
    const second = deferred<SignInReading>();
    let calls = 0;
    const { service, row } = build({
      readings: { [CLAUDE]: () => (++calls === 1 ? Promise.resolve({ state: "signedIn" }) : second.promise) },
    });
    await service.checkAll();
    await settle();
    await service.checkAll();
    await settle();
    expect(row(CLAUDE)).toMatchObject({ checkInProgress: true, accounts: [{ state: "signedIn" }] });
    second.resolve({ state: "signedOut", detail: "" });
    await settle();
    expect(row(CLAUDE).accounts[0]!.state).toBe("signedOut");
  });

  it("counts running agents per runtime when read", () => {
    const { row, agents } = build({ agents: { [CLAUDE]: 2 } });
    expect(row(CLAUDE).runningAgentCount).toBe(2);
    agents[CLAUDE] = 0;
    expect(row(CLAUDE).runningAgentCount).toBe(0);
  });
});

describe("AgentRuntimeStatusService sign-in browser", () => {
  const dependencies = { ...accountStatusFixture(), strategies: [], signInReader: { readKey: async () => null, read: vi.fn() }, countRunningAgents: () => 0, installer: new UserInstalls() };

  it("reports the node fact it was given, without starting work", () => {
    const { strategies } = build();
    expect(new AgentRuntimeStatusService({ ...accountStatusFixture(), ...dependencies, strategies, signInBrowserAvailable: true }).signInBrowserAvailable()).toBe(true);
    expect(new AgentRuntimeStatusService({ ...accountStatusFixture(), ...dependencies, strategies, signInBrowserAvailable: false }).signInBrowserAvailable()).toBe(false);
    for (const entry of strategies) expect(entry.readVersion).not.toHaveBeenCalled();
  });

  it("by default decides it once from this process's platform and environment", () => {
    expect(new AgentRuntimeStatusService(dependencies).signInBrowserAvailable())
      .toBe(isSignInBrowserAvailable(process.platform, process.env));
  });
});

describe("AgentRuntimeStatusService channel switch", () => {
  const ready = async () => {
    const readVersion = vi.fn(async () => "1.0.0");
    const readLatestVersion = vi.fn(async () => withNewerChannel);
    const h = build({
      strategies: { [GROK]: { readVersion, readLatestVersion, resolveExecutable: () => "grok" } },
      readings: { [GROK]: { state: "signedOut" } },
    });
    await h.service.checkAll();
    await settle();
    return { ...h, readVersion, readLatestVersion };
  };

  it("switches only on request, shows progress, verifies the new version and rechecks the channel", async () => {
    const { service, row, processes, readVersion, readLatestVersion } = await ready();
    expect(processes).toHaveLength(0);
    service.startSwitchChannel(GROK);
    expect(processes).toHaveLength(1);
    expect(processes[0]!.argv).toEqual(["grok", "update", "--channel", "unified"]);
    expect(processes[0]!.timeoutMs).toBe(600_000);
    processes[0]!.line = "Downloading";
    expect(row(GROK).operation).toEqual({
      kind: "switchChannel", state: "running", fromVersion: "1.0.0", command: "grok update --channel unified", step: "Downloading",
    });
    expect(() => service.startSwitchChannel(GROK)).toThrow(expect.objectContaining({ code: "AGENT_RUNTIME_BUSY" }));
    expect(() => service.startUpdate(GROK)).toThrow(expect.objectContaining({ code: "AGENT_RUNTIME_BUSY" }));
    expect(processes).toHaveLength(1);
    readVersion.mockResolvedValue("2.0.25");
    readLatestVersion.mockResolvedValue(newest("2.0.25"));
    processes[0]!.exit(0);
    await settle();
    expect(row(GROK)).toMatchObject({
      installedVersion: "2.0.25", latestVersion: "2.0.25", updateState: "upToDate", channel: null, newerChannel: null,
      operation: { kind: "switchChannel", state: "succeeded", fromVersion: "1.0.0", toVersion: "2.0.25" },
    });
    expect(() => service.startSwitchChannel(GROK)).toThrow(expect.objectContaining({ code: "AGENT_RUNTIME_NO_NEWER_CHANNEL" }));
  });

  it.each([0, 1])("keeps vendor text without a newer install (exit %i) and allows a retry", async (exitCode) => {
    const { service, row, processes, readVersion, readLatestVersion } = await ready();
    service.startSwitchChannel(GROK);
    processes[0]!.exit(exitCode, "Sign in first.");
    await settle();
    expect(readLatestVersion).toHaveBeenCalledTimes(2);
    expect(row(GROK)).toMatchObject({
      installedVersion: "1.0.0", channel: "stable", newerChannel: withNewerChannel.newerChannel,
      operation: { kind: "switchChannel", state: "failed", error: "Sign in first." },
    });
    service.startSwitchChannel(GROK);
    readVersion.mockResolvedValue("2.0.25");
    readLatestVersion.mockResolvedValue(newest("2.0.25"));
    processes[1]!.exit(0);
    await settle();
    expect(row(GROK).operation).toMatchObject({ kind: "switchChannel", state: "succeeded" });
  });

  it("refuses a missing install, absent offer or running agents before starting a command", async () => {
    expect(() => build().service.startSwitchChannel(GROK)).toThrow(expect.objectContaining({ code: "AGENT_RUNTIME_NOT_INSTALLED" }));
    const { service, agents, processes } = await ready();
    expect(() => service.startSwitchChannel(CODEX)).toThrow(expect.objectContaining({ code: "AGENT_RUNTIME_NO_NEWER_CHANNEL" }));
    agents[GROK] = 2;
    expect(() => service.startSwitchChannel(GROK)).toThrow(expect.objectContaining({ code: "AGENT_RUNTIME_AGENTS_RUNNING" }));
    expect(processes).toHaveLength(0);
  });

  it.each(["update", "signIn"])("does not interrupt a running %s", async (kind) => {
    const { service, processes } = await ready();
    if (kind === "update") service.startUpdate(GROK);
    else await service.startSignIn(GROK, "default");
    expect(() => service.startSwitchChannel(GROK)).toThrow(expect.objectContaining({ code: "AGENT_RUNTIME_BUSY" }));
    expect(processes).toHaveLength(1);
    await service.close();
  });
});

describe("AgentRuntimeStatusService update", () => {
  const readyToUpdate = async (
    versions: string[], agents: Partial<Record<AgentRuntimeKind, number>> = {}, latest = versions.at(-1)!,
  ) => {
    const queue = [...versions];
    const built = build({
      agents,
      strategies: {
        [CLAUDE]: {
          readVersion: vi.fn(async () => (queue.length > 1 ? queue.shift()! : queue[0]!)),
          readLatestVersion: vi.fn(async () => newest(latest)),
        },
      },
    });
    await built.service.checkAll();
    await settle();
    return built;
  };

  it("runs the vendor's update, shows its latest line, then 'Updated from X to Y' and re-checks to Up to date", async () => {
    const { service, row, processes } = await readyToUpdate(["2.1.302", "2.1.304"]);
    expect(row(CLAUDE).updateState).toBe("updateAvailable");

    service.startUpdate(CLAUDE);
    expect(processes[0]!.argv).toEqual([`/bin/${CLAUDE}`, "update"]);
    expect(processes[0]!.timeoutMs).toBe(600_000);
    processes[0]!.line = "Downloading 2.1.304…";
    expect(row(CLAUDE).operation).toEqual({
      kind: "update", state: "running", command: `${CLAUDE} update`, step: "Downloading 2.1.304…", fromVersion: "2.1.302",
    });

    processes[0]!.exit(0, "Successfully updated from 2.1.302 to version 2.1.304");
    await settle();
    await settle();
    expect(row(CLAUDE)).toMatchObject({
      installedVersion: "2.1.304",
      updateState: "upToDate",
      operation: { kind: "update", state: "succeeded", fromVersion: "2.1.302", toVersion: "2.1.304" },
    });

    // A user-started check clears the finished result.
    await service.checkAll();
    expect(row(CLAUDE).operation).toBeNull();
  });

  it("reports an update from a prerelease to its release as updated (AC-005)", async () => {
    const { service, row, processes } = await readyToUpdate(["0.2.2-rc.1", "0.2.2"]);
    expect(row(CLAUDE).updateState).toBe("updateAvailable");
    service.startUpdate(CLAUDE);
    processes[0]!.exit(0, "updated");
    await settle();
    await settle();
    expect(row(CLAUDE)).toMatchObject({
      installedVersion: "0.2.2",
      updateState: "upToDate",
      operation: { kind: "update", state: "succeeded", fromVersion: "0.2.2-rc.1", toVersion: "0.2.2" },
    });
  });

  it("fails with the vendor's output when the update exits 0 without a newer version (e.g. Homebrew)", async () => {
    const { service, row, processes } = await readyToUpdate(["2.1.302"], {}, "2.1.304");
    service.startUpdate(CLAUDE);
    processes[0]!.exit(0, "Claude is up to date!");
    await settle();
    expect(row(CLAUDE)).toMatchObject({
      installedVersion: "2.1.302",
      updateState: "updateAvailable",
      operation: { kind: "update", state: "failed", fromVersion: "2.1.302", error: "Claude is up to date!" },
    });
    // Try again is allowed.
    expect(() => service.startUpdate(CLAUDE)).not.toThrow();
  });

  it("names the exit code when a failed update printed nothing", async () => {
    const { service, row, processes } = await readyToUpdate(["2.1.302", "2.1.302", "2.1.304"]);
    service.startUpdate(CLAUDE);
    processes[0]!.exit(1, "");
    await settle();
    expect(row(CLAUDE).operation).toMatchObject({ state: "failed", error: `${CLAUDE} update exited with code 1.` });
  });

  it("refuses while that runtime's agents run, when not installed, and while busy", async () => {
    const { service, agents, processes } = await readyToUpdate(["2.1.302", "2.1.304"], { [CLAUDE]: 1 });
    const codeOf = (action: () => void) => {
      try { action(); } catch (error) { return (error as AgentRuntimeError).code; }
      return null;
    };
    expect(codeOf(() => service.startUpdate(CLAUDE))).toBe("AGENT_RUNTIME_AGENTS_RUNNING");
    agents[CLAUDE] = 0;
    service.startUpdate(CLAUDE);
    expect(codeOf(() => service.startUpdate(CLAUDE))).toBe("AGENT_RUNTIME_BUSY");
    expect(processes).toHaveLength(1);

    const notInstalled = build({ strategies: { [GROK]: { readVersion: vi.fn(async () => null) } } });
    await notInstalled.service.checkAll();
    expect(codeOf(() => notInstalled.service.startUpdate(GROK))).toBe("AGENT_RUNTIME_NOT_INSTALLED");
  });

  it("never starts an update when the running-agent count cannot be read (CR-002)", async () => {
    const createProcess = vi.fn();
    const failing = new AgentRuntimeStatusService({ ...accountStatusFixture(),
      strategies: [strategy(CLAUDE)],
      signInReader: { readKey: async () => null, read: async () => ({ state: "signedIn" }) },
      countRunningAgents: () => { throw new Error("count unavailable"); },
      installer: new UserInstalls(createProcess),
      createProcess,
    });
    await failing.checkAll();
    expect(() => failing.startUpdate(CLAUDE)).toThrow("count unavailable");
    expect(createProcess).not.toHaveBeenCalled();
  });

  it("does not re-check a runtime whose update is running", async () => {
    const { service, strategies } = await readyToUpdate(["2.1.302", "2.1.304"]);
    const claude = strategies.find((entry) => entry.runtimeKind === CLAUDE)!;
    service.startUpdate(CLAUDE);
    const calls = vi.mocked(claude.readLatestVersion).mock.calls.length;
    await service.checkAll();
    await settle();
    expect(vi.mocked(claude.readLatestVersion).mock.calls.length).toBe(calls);
  });
});

describe("AgentRuntimeStatusService sign-in", () => {
  const signedOut = async (after: SignInReading) => {
    let calls = 0;
    const built = build({
      readings: { [CODEX]: () => Promise.resolve(++calls === 1 ? { state: "signedOut", detail: "no logged-in account." } : after) },
    });
    await built.service.checkAll();
    await settle();
    return built;
  };

  it("runs the vendor login; Signed in when the runtime then reports it", async () => {
    const { service, row, processes } = await signedOut({ state: "signedIn" });
    await service.startSignIn(CODEX, "default");
    expect(processes[0]!.argv).toEqual([`/bin/${CODEX}`, "login"]);
    expect(processes[0]!.timeoutMs).toBe(600_000);
    expect(row(CODEX).operation).toEqual({ kind: "signIn", accountId: "default", state: "running" });
    processes[0]!.exit(0, "Open https://auth.example/?code=SECRET to sign in");
    await settle();
    expect(row(CODEX)).toMatchObject({ accounts: [{ state: "signedIn" }], operation: { state: "finished", outcome: "signedIn" } });
    expect(JSON.stringify(service.list())).not.toContain("SECRET");
  });

  it("reads the account after close without publishing an outcome", async () => {
    const { service, row, processes, read } = await signedOut({ state: "signedIn" });
    const reads = read.mock.calls.length;
    await service.startSignIn(CODEX, "default");
    await service.endSignIn(CODEX);
    await settle();
    expect(processes[0]!.cancelled).toBe(true);
    expect(row(CODEX)).toMatchObject({ accounts: [{ state: "signedIn" }], operation: null });
    expect(read.mock.calls.length).toBe(reads + 1);
  });

  it("says it didn't finish after the time-out or an exit without a sign-in", async () => {
    const { service, row, processes } = await signedOut({ state: "signedOut", detail: "no logged-in account." });
    await service.startSignIn(CODEX, "default");
    processes[0]!.exit(null, "", { timedOut: true });
    await settle();
    expect(row(CODEX)).toMatchObject({ accounts: [{ state: "signedOut" }], operation: { kind: "signIn", state: "didNotFinish" } });
    // Try again.
    await service.startSignIn(CODEX, "default");
    expect(row(CODEX).operation).toEqual({ kind: "signIn", accountId: "default", state: "running" });
  });

  it("starts on a never-checked installed runtime: one version read, no sign-in reading, no other row touched (CR-005)", async () => {
    const { service, row, processes, strategies, read } = build();
    const others = () => service.list().filter((entry) => entry.runtimeKind !== CODEX);
    const othersBefore = others();

    await service.startSignIn(CODEX, "default");

    expect(processes.map((process) => process.argv)).toEqual([[`/bin/${CODEX}`, "login"]]);
    expect(row(CODEX)).toMatchObject({
      installed: true, installedVersion: "1.0.0", operation: { kind: "signIn", state: "running" },
      updateState: "notChecked", latestVersion: null, accounts: [{ state: "checking" }], checkedAt: null,
    });
    expect(strategies.map((entry) => vi.mocked(entry.readVersion).mock.calls.length)).toEqual([1, 0, 0, 0]);
    for (const entry of strategies) expect(entry.readLatestVersion).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
    expect(others()).toEqual(othersBefore);
  });

  it("refuses a never-checked runtime that is not installed, whether it reports no version or cannot be found (CR-005)", async () => {
    const { service, processes, row } = build({
      strategies: {
        [CODEX]: { readVersion: vi.fn(async () => null) },
        [GROK]: { resolveExecutable: () => { throw new Error("not on PATH"); } },
      },
    });
    for (const kind of [CODEX, GROK]) {
      await expect(service.startSignIn(kind, "default")).rejects.toMatchObject({ code: "AGENT_RUNTIME_NOT_INSTALLED" });
      expect(row(kind)).toMatchObject({ installed: false, operation: null, checkedAt: null });
    }
    expect(processes).toEqual([]);
  });

  it("starts one login when Sign in is pressed twice before the version is read", async () => {
    const { service, processes } = build();
    const outcomes = await Promise.allSettled([service.startSignIn(CODEX, "default"), service.startSignIn(CODEX, "default")]);
    expect(outcomes.map((outcome) => outcome.status)).toEqual(["fulfilled", "rejected"]);
    expect(outcomes[1]).toMatchObject({ reason: { code: "AGENT_RUNTIME_BUSY" } });
    expect(processes).toHaveLength(1);
  });

  it("reads nothing itself while a check of that runtime runs, and none after a check", async () => {
    const version = deferred<string>();
    const { service, strategies, processes } = build({ strategies: { [CODEX]: { readVersion: vi.fn(() => version.promise) } } });
    const codex = strategies.find((entry) => entry.runtimeKind === CODEX)!;
    const checked = service.checkAll();

    await expect(service.startSignIn(CODEX, "default")).rejects.toMatchObject({ code: "AGENT_RUNTIME_NOT_INSTALLED" });
    expect(processes).toEqual([]);

    version.resolve("1.0.0");
    await checked;
    await settle();
    await service.startSignIn(CODEX, "default");
    expect(codex.readVersion).toHaveBeenCalledTimes(1);
    expect(processes).toHaveLength(1);
  });

  it("refuses a strategy with no login command", async () => {
    const { service } = build();
    await service.checkAll();
    for (const kind of [CLAUDE, AGY]) {
      await expect(service.startSignIn(kind, "default")).rejects.toMatchObject({ code: "AGENT_RUNTIME_SIGN_IN_UNSUPPORTED" });
    }
  });
});

describe("AgentRuntimeStatusService close", () => {
  it("stops every running vendor process and refuses new work", async () => {
    const { service, processes } = build({ readings: { [GROK]: { state: "signedOut", detail: "" } } });
    await service.checkAll();
    await settle();
    await service.startSignIn(GROK, "default");
    service.startUpdate(CLAUDE);
    await service.close();
    expect(processes.every((process) => process.cancelled)).toBe(true);
    await expect(service.checkAll()).rejects.toMatchObject({ code: "AGENT_RUNTIMES_CLOSED" });
  });
});
