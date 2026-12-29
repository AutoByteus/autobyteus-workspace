import type { SignInReading } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { RuntimeAccounts } from "../../../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import { AgentRuntimeStatusService } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-status-service.js";
import { UserInstalls } from "../../../../src/runtime-management/agent-runtimes/user-installs.js";
import { CODEX, settle, strategy } from "../agent-runtimes/agent-runtime-status-fixtures.js";

let home: string;
let data: string;
let source: string;
let accounts: RuntimeAccounts;
const folder = (kind: string, id: string) => path.join(data, "agent-runtime-accounts", kind, id);
const metadata = () => path.join(data, "agent-runtime-accounts", "accounts.json");

beforeEach(() => {
  home = fs.mkdtempSync(path.join(tmpdir(), "accounts-"));
  data = path.join(home, "server");
  source = path.join(home, "codex home");
  vi.stubEnv("CODEX_HOME", source);
  vi.stubEnv("CLAUDE_CONFIG_DIR", path.join(home, "claude"));
  accounts = new RuntimeAccounts(data, home, "darwin");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  fs.rmSync(home, { force: true, recursive: true });
});

function add(kind: string) {
  const account = accounts.beginAdd(kind);
  accounts.finishAdd(account, { email: "work@example.test" });
  return account.accountId;
}

describe("RuntimeAccounts with disposable vendor homes", () => {
  it("persists reported accounts and selection, preserving Default and refusing invalid removals", () => {
    const base = { HOME: home };
    expect(accounts.launchFor(CODEX).build(base)).toBe(base);
    expect(fs.existsSync(metadata())).toBe(false);
    const id = add(CODEX);
    const onDefault = accounts.launchFor(CODEX);
    expect(accounts.isOutdated(CODEX, onDefault)).toBe(false);
    accounts.use(CODEX, id);
    expect(accounts.isOutdated(CODEX, onDefault)).toBe(true);
    expect(accounts.isOutdated(CODEX, accounts.launchFor(CODEX))).toBe(false);
    expect(() => accounts.remove(CODEX, id)).toThrow("ACCOUNT_IS_ACTIVE");
    expect(() => accounts.remove(CODEX, "default")).toThrow("ACCOUNT_IS_DEFAULT");
    expect(() => accounts.use(CODEX, "../missing")).toThrow("ACCOUNT_NOT_FOUND");
    expect(new RuntimeAccounts(data, home).launchFor(CODEX).accountId).toBe(id);
    expect(JSON.parse(fs.readFileSync(metadata(), "utf8"))).toEqual({ runtimes: {
      [CODEX]: { activeAccountId: id, accounts: [{ id: "default" }, { id, identityId: expect.any(String), identity: { email: "work@example.test" } }] },
    } });
    if (process.platform !== "win32") {
      expect(fs.statSync(metadata()).mode & 0o777).toBe(0o600);
      expect(fs.statSync(folder(CODEX, id)).mode & 0o777).toBe(0o700);
    }
    fs.writeFileSync(metadata(), "bad JSON");
    expect(() => accounts.launchFor(CODEX)).toThrow("Repair accounts.json");
    expect(() => accounts.beginAdd(CODEX)).toThrow("Repair accounts.json");
    expect(fs.readFileSync(metadata(), "utf8")).toBe("bad JSON");
  });

  it.each([
    ["claude_agent_sdk", "CLAUDE_CONFIG_DIR", "CLAUDE_CODE_OAUTH_TOKEN"],
    ["codex_app_server", "CODEX_HOME", "OPENAI_API_KEY"],
    ["grok_build", "GROK_AUTH_PATH", "XAI_API_KEY"],
    ["antigravity_cli", "HOME", "GEMINI_API_KEY"],
  ] as const)("starts %s in its own folder without an inherited credential, and links no conversation there", (kind, variable, inherited) => {
    const id = add(kind);
    accounts.use(kind, id);
    const env = accounts.launchFor(kind).build({ [inherited]: "synthetic", [variable]: "old", LANG: "en" });
    expect(env[inherited]).toBeUndefined();
    expect(env[variable]).toContain(folder(kind, id));
    expect(env.LANG).toBe("en");
    // Conversations are never shared: none of the program's own folders is linked, and Default's store stays untouched.
    const linked = fs.readdirSync(folder(kind, id), { recursive: true, withFileTypes: true }).filter((entry) => entry.isSymbolicLink()).map((entry) => entry.name);
    for (const name of ["projects", "sessions", "archived_sessions", "conversations", "brain", "implicit", "conversation_summaries.db"]) {
      expect(linked).not.toContain(name);
    }
    expect(fs.existsSync(source)).toBe(false);
    expect(fs.existsSync(path.join(home, "claude"))).toBe(false);
    expect(fs.existsSync(path.join(home, ".gemini"))).toBe(false);
    accounts.use(kind, "default");
    accounts.remove(kind, id);
    expect(fs.existsSync(folder(kind, id))).toBe(false);
    expect(accounts.list(kind)).toHaveLength(1);
  });

  it("links Default's settings at Use and launch, and leaves the account's own settings and conversations alone", () => {
    fs.mkdirSync(source, { recursive: true });
    fs.writeFileSync(path.join(source, "config.toml"), "default");
    fs.writeFileSync(path.join(source, "AGENTS.md"), "default");
    const id = add(CODEX);
    const local = folder(CODEX, id);
    fs.rmSync(path.join(local, "config.toml"));
    fs.writeFileSync(path.join(local, "config.toml"), "private");
    fs.mkdirSync(path.join(local, "sessions"));
    fs.writeFileSync(path.join(local, "sessions", "own"), "stand-in");
    accounts.use(CODEX, id);
    accounts.launchFor(CODEX);
    expect(fs.readFileSync(path.join(local, "config.toml"), "utf8")).toBe("private");
    expect(fs.realpathSync(path.join(local, "AGENTS.md"))).toBe(fs.realpathSync(path.join(source, "AGENTS.md")));
    expect(fs.readFileSync(path.join(local, "sessions", "own"), "utf8")).toBe("stand-in");
    expect(fs.existsSync(path.join(source, "sessions"))).toBe(false);
  });

  it("refuses to start in a folder that can't be prepared, without its path in the reason or the log", () => {
    const id = add(CODEX);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    fs.rmSync(folder(CODEX, id), { recursive: true });
    fs.writeFileSync(folder(CODEX, id), "not a folder");
    expect(() => accounts.launchFor(CODEX, id)).toThrow("The folder of this Codex account can't be prepared.");
    expect(() => accounts.use(CODEX, id)).toThrow("can't be prepared");
    expect(accounts.activeEnvironment(CODEX).accountId).toBe("default");
    expect(JSON.stringify(warn.mock.calls)).not.toContain(home);
  });
});

/** The table "Which run is outdated" of the design: when runs of the account in use must not go on. */
describe("RuntimeAccounts.isOutdated", () => {
  const signedInAs = (email?: string) => accounts.recordIdentity(accounts.environmentOf(CODEX), email ? { email } : undefined);
  const outdated = (...runs: { accountId: string; signInRevision: number }[]) => runs.map((run) => accounts.isOutdated(CODEX, run));
  let told: ReturnType<typeof vi.fn<(kind: string) => void>>;
  beforeEach(() => { told = vi.fn(); accounts.onOutdated(told); });

  it("a sign-in ended: every run from before it, whoever signed in; not one of another account", () => {
    signedInAs("one@example.test");
    const id = add(CODEX);
    const before = accounts.launchFor(CODEX);
    accounts.signInEnded(CODEX, id);
    expect(outdated(before)).toEqual([false]);
    accounts.signInEnded(CODEX, "default");
    expect(outdated(before, accounts.launchFor(CODEX))).toEqual([true, false]);
    // The status service asks for this stop itself.
    expect(told).not.toHaveBeenCalled();
  });

  it.each([["the same account", "one@example.test"], ["the first identity ever", undefined]])(
    "the first reading after a sign-in, %s: the runs started since then stay", (_name, known) => {
      if (known) signedInAs(known);
      accounts.signInEnded(CODEX, "default");
      const since = accounts.launchFor(CODEX);
      signedInAs("one@example.test");
      expect(outdated(since, accounts.launchFor(CODEX))).toEqual([false, false]);
      expect(told).not.toHaveBeenCalled();
    });

  it.each([["another account", "two@example.test"], ["no email where one was known", undefined]])(
    "the first reading after a sign-in, %s: the runs started since then are outdated too, and the listener is told once", (_name, found) => {
      signedInAs("one@example.test");
      accounts.signInEnded(CODEX, "default");
      const since = accounts.launchFor(CODEX);
      expect(outdated(since)).toEqual([false]);
      told.mockImplementation(() => { expect(outdated(since)).toEqual([true]); });
      signedInAs(found);
      expect(told).toHaveBeenCalledExactlyOnceWith(CODEX);
      expect(outdated(since, accounts.launchFor(CODEX))).toEqual([true, false]);
      // A second reading of the same answer changes nothing more.
      const now = accounts.launchFor(CODEX);
      signedInAs(found);
      expect(outdated(now)).toEqual([false]);
      expect(told).toHaveBeenCalledOnce();
    });

  it("a reading without a sign-in in AutoByteus that finds somebody else: the runs stay, a new start is a newer one", () => {
    signedInAs("one@example.test");
    const running = accounts.launchFor(CODEX);
    signedInAs("two@example.test");
    const next = accounts.launchFor(CODEX);
    expect(outdated(running, next)).toEqual([false, false]);
    expect(next.signInRevision).toBeGreaterThan(running.signInRevision);
    expect(next.identityId).not.toBe(running.identityId);
    expect(told).not.toHaveBeenCalled();
  });

  it("an identity that can't be saved raises nothing; the next reading that can be saved decides", () => {
    signedInAs("one@example.test");
    accounts.signInEnded(CODEX, "default");
    const since = accounts.launchFor(CODEX);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const rename = vi.spyOn(fs, "renameSync").mockImplementation(() => { throw new Error("read only"); });
    signedInAs("two@example.test");
    expect(outdated(since)).toEqual([false]);
    expect(told).not.toHaveBeenCalled();
    rename.mockRestore();
    signedInAs("two@example.test");
    expect(outdated(since)).toEqual([true]);
    expect(told).toHaveBeenCalledOnce();
  });

  it("no run is outdated while the accounts file can't be read; one listener only", () => {
    const process = accounts.launchFor(CODEX);
    accounts.use(CODEX, add(CODEX));
    expect(outdated(process)).toEqual([true]);
    fs.writeFileSync(metadata(), "{");
    expect(outdated(process)).toEqual([false]);
    expect(() => accounts.onOutdated(() => undefined)).toThrow("already have a listener");
  });
});

it("records only known fields, rotates after commit, ignores stale reports, and clears an unreported new identity", () => {
  const first = accounts.launchFor(CODEX);
  expect(first.identityId).toBeUndefined();
  const identity = { email: "person@example.test", workspace: "Space", organization: "not Codex" };
  const id = accounts.recordIdentity(first, identity).identityId;
  expect(id).toBeTruthy();
  const known = accounts.launchFor(CODEX);
  expect(known.identityId).toBe(id);
  expect(known.signInRevision).toBeGreaterThan(first.signInRevision);
  expect(accounts.activeEnvironment(CODEX).identityId).toBe(id);
  expect(accounts.environmentOf(CODEX, "default").identityId).toBe(id);
  expect(accounts.unscopedEnvironment(CODEX).identityId).toBeUndefined();
  expect(fs.readFileSync(metadata(), "utf8")).not.toContain("not Codex");
  expect(accounts.recordIdentity(known).identityId).toBe(id);
  expect(accounts.recordIdentity(first, { ...identity, email: identity.email.toUpperCase() }).identityId).toBe(id);
  expect(accounts.recordIdentity(first, { ...identity, workspace: "Other" }).ignored).toBe(true);
  accounts.signInEnded(CODEX, "default");
  expect(accounts.isOutdated(CODEX, known)).toBe(true);
  accounts.recordIdentity(accounts.activeEnvironment(CODEX));
  expect(accounts.launchFor(CODEX).identityId).toBeUndefined();
  expect(accounts.list(CODEX)[0]?.email).toBeNull();
});

it("matches a duplicate by workspace and email; cleans up only unlisted pending additions", () => {
  const identity = { email: "one@example.test", workspace: "X" };
  accounts.recordIdentity(accounts.activeEnvironment(CODEX), identity);
  const other = accounts.beginAdd(CODEX);
  const dupe = accounts.beginAdd(CODEX);
  expect(accounts.list(CODEX)).toHaveLength(1);
  accounts.finishAdd(other, { ...identity, workspace: "Y" });
  expect(accounts.finishAdd(dupe, identity).duplicate).toBe("default");
  fs.writeFileSync(folder(CODEX, other.accountId) + ".pending", "");
  expect(accounts.leftoverAdds().map(a => a.accountId)).toEqual([dupe.accountId]);
  accounts.discardAdd(dupe);
  expect(accounts.leftoverAdds()).toEqual([]);
  expect(fs.existsSync(folder(CODEX, other.accountId))).toBe(true);
});

it("preserves a broken selection on disk, refuses new starts and confines other runtimes to their own account", () => {
  const current = accounts.launchFor(CODEX);
  add(CODEX);
  fs.writeFileSync(metadata(), "{");
  expect(accounts.accountsMode(CODEX)).toBe("UNREADABLE");
  expect(() => accounts.launchFor(CODEX)).toThrow("Repair accounts.json");
  expect(accounts.isOutdated(CODEX, current)).toBe(false);
  expect(accounts.accountsMode("grok_build")).toBe("OWN_ONLY");
  expect(accounts.launchFor("grok_build").accountId).toBe("default");
  expect(() => accounts.beginAdd("grok_build")).toThrow("Repair accounts.json");
  expect(fs.readFileSync(metadata(), "utf8")).toBe("{");
});

it("drops malformed identity pairs without losing the selection or overwriting another runtime", () => {
  const id = add(CODEX);
  accounts.use(CODEX, id);
  const saved = JSON.parse(fs.readFileSync(metadata(), "utf8"));
  saved.runtimes[CODEX].accounts[1].identity.email = 4;
  fs.writeFileSync(metadata(), JSON.stringify(saved));
  expect(accounts.launchFor(CODEX)).toMatchObject({ accountId: id });
  expect(accounts.launchFor(CODEX).identityId).toBeUndefined();
  expect(new RuntimeAccounts(data, home, "linux").accountsMode("antigravity_cli")).toBe("OWN_ONLY");
});

async function page({ checked = true, version = async (): Promise<string | null> => "1.0.0" } = {}) {
  const restartOutdatedRuns = vi.fn(async (_kind: string, _askedBy?: string) => ({ notStopped: 0 }));
  const createProcess = vi.fn(() => ({ finished: Promise.resolve({ exitCode: 0 }) }) as never);
  let finish!: (reason?: "closed" | "timeout" | "exited", gone?: boolean) => void;
  const createTerminal = vi.fn(() => ({
    finished: new Promise<{ reason: "closed" | "timeout" | "exited"; gone: boolean }>(resolve => {
      finish = (reason = "exited", gone = true) => resolve({ reason, gone });
    }),
    end: () => finish("closed"), write: async () => {}, resize: () => {}, attach: () => () => {},
  }));
  const read = vi.fn(async (): Promise<SignInReading> => ({ state: "signedIn" }));
  const readVersion = vi.fn(version);
  const runtime = strategy(CODEX, { signOutArgv: executable => [executable, "logout"], readVersion: readVersion as never });
  const service = new AgentRuntimeStatusService({
    accounts, restartOutdatedRuns, createProcess, createTerminal, signInBrowserAvailable: true, installer: new UserInstalls(), strategies: [runtime],
    countRunningAgents: () => 0, signInReader: { read, readKey: async () => null }, homeDirectory: home,
  });
  if (checked) {
    await service.checkAll();
    await settle();
  }
  return { service, runtime, read, readVersion, restartOutdatedRuns, createProcess, finish: (...args: Parameters<typeof finish>) => finish(...args) };
}

it("Remove stops the agents still on the account first, and refuses while one can't be stopped: nothing is signed out or deleted", async () => {
  const { service, restartOutdatedRuns, createProcess } = await page();
  const id = add(CODEX);
  restartOutdatedRuns.mockResolvedValueOnce({ notStopped: 1 });
  await expect(service.removeAccount(CODEX, id)).rejects.toMatchObject({ code: "ACCOUNT_AGENTS_NOT_STOPPED" });
  expect(createProcess).not.toHaveBeenCalled();
  expect(accounts.list(CODEX)).toHaveLength(2);
  expect(fs.existsSync(folder(CODEX, id))).toBe(true);
  restartOutdatedRuns.mockImplementationOnce(async () => {
    expect(createProcess).not.toHaveBeenCalled();
    return { notStopped: 0 };
  });
  await service.removeAccount(CODEX, id);
  expect(restartOutdatedRuns.mock.calls).toEqual([[CODEX], [CODEX]]);
  expect(createProcess).toHaveBeenCalledOnce();
  expect(service.list()[0]!.accounts).toHaveLength(1);
  await expect(service.removeAccount(CODEX, "default")).rejects.toMatchObject({ code: "ACCOUNT_IS_DEFAULT" });
  expect(restartOutdatedRuns).toHaveBeenCalledTimes(2);
  await service.close();
});

it("ignores a dangling link in Default's settings", () => {
  const claude = path.join(home, "claude");
  fs.mkdirSync(claude);
  fs.symlinkSync(path.join(home, "missing"), path.join(claude, "skills"), "dir");
  const kind = "claude_agent_sdk";
  const id = add(kind);
  accounts.use(kind, id);
  expect(accounts.launchFor(kind).accountId).toBe(id);
  expect(fs.lstatSync(path.join(folder(kind, id), "skills"), { throwIfNoEntry: false })).toBeUndefined();
});

it("contains a corrupt file to account data, refuses changes and checks again after repair", async () => {
  const id = add(CODEX);
  const saved = fs.readFileSync(metadata(), "utf8");
  fs.writeFileSync(metadata(), "{");
  const { service, read } = await page();
  expect(service.list()[0]).toMatchObject({ runtimeKind: CODEX, installed: true, accounts: [] });
  expect(read).not.toHaveBeenCalled();
  expect(() => accounts.launchFor(CODEX)).toThrow();
  await expect(service.addAccount(CODEX)).rejects.toThrow();
  await expect(service.useAccount(CODEX, id)).rejects.toThrow();
  await expect(service.removeAccount(CODEX, id)).rejects.toThrow();
  expect(fs.readFileSync(metadata(), "utf8")).toBe("{");
  fs.writeFileSync(metadata(), saved);
  await service.checkAll();
  await settle();
  expect(service.list()[0]?.accounts).toHaveLength(2);
  expect(read).toHaveBeenCalledTimes(2);
  await service.close();
});

it("Use restarts the agents after the choice is saved, and answers how many could not be stopped", async () => {
  const id = add(CODEX);
  const { service, restartOutdatedRuns } = await page();
  restartOutdatedRuns.mockImplementationOnce(async () => {
    expect(accounts.activeEnvironment(CODEX).accountId).toBe(id);
    return { notStopped: 1 };
  });
  await expect(service.useAccount(CODEX, id)).resolves.toMatchObject({ agentsNotStopped: 1, accountInUse: { id, active: true } });
  expect(restartOutdatedRuns).toHaveBeenCalledExactlyOnceWith(CODEX, undefined);
  await service.close();
});

it("Use by an agent passes on who asked, and answers the account now in use (autobyteus-979)", async () => {
  const id = add(CODEX);
  const { service, restartOutdatedRuns } = await page();
  await expect(service.useAccount(CODEX, id, "run-1")).resolves.toEqual({
    agentsNotStopped: 0, accountInUse: expect.objectContaining({ id, email: accounts.list(CODEX)[1]!.email }),
  });
  expect(restartOutdatedRuns).toHaveBeenCalledExactlyOnceWith(CODEX, "run-1");
  await service.close();
});

it("Use switches a runtime that nothing has checked since the start, also while its first check still runs (autobyteus-979)", async () => {
  const id = add(CODEX);
  const unopened = await page({ checked: false });
  await expect(unopened.service.useAccount(CODEX, id)).resolves.toMatchObject({ agentsNotStopped: 0 });
  expect(accounts.activeEnvironment(CODEX).accountId).toBe(id);
  await unopened.service.close();

  const checking = await page({ checked: false });
  const first = checking.service.checkAll();
  await expect(checking.service.useAccount(CODEX, "default")).resolves.toMatchObject({ agentsNotStopped: 0 });
  await first;
  await settle();
  await checking.service.close();
});

it("Use on an unchecked runtime refuses one that is not installed, and lets one of two switches at once through", async () => {
  const id = add(CODEX);
  const missing = await page({ checked: false, version: async () => null });
  await expect(missing.service.useAccount(CODEX, id)).rejects.toMatchObject({ code: "AGENT_RUNTIME_NOT_INSTALLED" });
  expect(accounts.activeEnvironment(CODEX).accountId).toBe("default");
  await missing.service.close();

  const both = await page({ checked: false });
  const outcomes = await Promise.allSettled([both.service.useAccount(CODEX, id), both.service.useAccount(CODEX, "default")]);
  expect(outcomes.map(outcome => outcome.status)).toEqual(["fulfilled", "rejected"]);
  expect((outcomes[1] as PromiseRejectedResult).reason).toMatchObject({ code: "AGENT_RUNTIME_BUSY" });
  expect(accounts.activeEnvironment(CODEX).accountId).toBe(id);
  expect(both.restartOutdatedRuns).toHaveBeenCalledOnce();
  await both.service.close();
});

it("says that an account change runs from before a Use's or a Remove's first wait until it answers, a refusal included", async () => {
  const id = add(CODEX);
  const { service, read, restartOutdatedRuns } = await page();
  const changing = () => service.list()[0]!.accountChangeInProgress;
  const seen: boolean[] = [];
  expect(changing()).toBe(false);

  // A refused Use: up while the sign-in is checked, down again with the refusal.
  read.mockImplementationOnce(async () => { seen.push(changing()); return { state: "signedOut", detail: "stand-in" }; });
  await expect(service.useAccount(CODEX, id)).rejects.toMatchObject({ code: "ACCOUNT_NOT_SIGNED_IN" });
  expect(changing()).toBe(false);

  // A Use: still up while the agents are stopped, after the choice is written.
  read.mockImplementationOnce(async () => { seen.push(changing()); return { state: "signedIn" }; });
  restartOutdatedRuns.mockImplementationOnce(async () => { seen.push(changing()); return { notStopped: 0 }; });
  await service.useAccount(CODEX, id);
  expect(changing()).toBe(false);

  // A Remove is an account change too.
  await service.useAccount(CODEX, "default");
  restartOutdatedRuns.mockImplementationOnce(async () => { seen.push(changing()); return { notStopped: 0 }; });
  await service.removeAccount(CODEX, id);
  expect(changing()).toBe(false);
  expect(seen).toEqual([true, true, true, true]);
  await service.close();
});

it.each(["signedIn", "signedOut", "unknown", "fails"])("a sign-in that ended on a line stops the runs from before it, however it ended (%s)", async state => {
  const { service, restartOutdatedRuns, read, finish } = await page();
  const before = accounts.launchFor(CODEX);
  restartOutdatedRuns.mockImplementation(async () => {
    expect(accounts.isOutdated(CODEX, before)).toBe(true);
    return { notStopped: 0 };
  });
  await service.startSignIn(CODEX, "default");
  if (state === "fails") read.mockRejectedValueOnce(new Error("no answer"));
  else read.mockResolvedValueOnce({ state, detail: "stand-in" } as SignInReading);
  expect(restartOutdatedRuns).not.toHaveBeenCalled();
  finish();
  await settle();
  expect(restartOutdatedRuns).toHaveBeenCalledExactlyOnceWith(CODEX);
  await service.close();
});

it("an Add stops nobody", async () => {
  const { service, restartOutdatedRuns, finish } = await page();
  await service.addAccount(CODEX);
  finish();
  await settle();
  expect(accounts.list(CODEX)).toHaveLength(2);
  expect(restartOutdatedRuns).not.toHaveBeenCalled();
  await service.close();
});

it("lists an Add only after the terminal ends, keeps the selection and discards a duplicate", async () => {
  const { service, read, finish, createProcess } = await page();
  read.mockResolvedValue({ state: "signedIn", identity: { email: "work@example.test" } });
  await service.addAccount(CODEX);
  expect(service.list()[0]?.accounts).toHaveLength(1);
  expect(read).toHaveBeenCalledOnce();
  finish();
  await settle();
  const added = service.list()[0]!.accounts[1]!;
  expect(added).toMatchObject({ active: false, state: "signedIn", email: "work@example.test" });
  expect(service.list()[0]!.operation).toMatchObject({ outcome: "added", outcomeAccountId: added.id });
  expect(service.terminal(CODEX)).toBeNull();
  await service.addAccount(CODEX);
  await service.useAccount(CODEX, added.id);
  await expect(service.removeAccount(CODEX, added.id)).rejects.toBeDefined();
  finish();
  await settle();
  expect(service.list()[0]!.operation).toMatchObject({ outcome: "alreadyListed", outcomeAccountId: added.id });
  expect(accounts.list(CODEX)).toHaveLength(2);
  expect(accounts.leftoverAdds()).toHaveLength(0);
  expect(createProcess).toHaveBeenCalledOnce();
  await service.close();
});

it("rechecks a closed sign-in on a line and makes its runs outdated even if the answer is unknown", async () => {
  const { service, read } = await page();
  const process = accounts.launchFor(CODEX);
  await service.startSignIn(CODEX, "default");
  read.mockResolvedValue({ state: "unknown", detail: "stand-in" });
  await service.endSignIn(CODEX);
  expect(service.list()[0]?.operation).toBeNull();
  expect(service.list()[0]?.accounts[0]?.state).toBe("unknown");
  expect(accounts.isOutdated(CODEX, process)).toBe(true);
  await service.close();
});

it("keeps terminal output after a failed sign-in, but closes it on an unconfirmed Add", async () => {
  const { service, read, finish, createProcess } = await page();
  await service.startSignIn(CODEX, "default");
  read.mockResolvedValueOnce({ state: "signedOut", detail: "stand-in" });
  finish();
  await settle();
  expect(service.list()[0]?.operation?.state).toBe("didNotFinish");
  expect(service.terminal(CODEX)).toBeTruthy();
  await service.endSignIn(CODEX);
  await service.addAccount(CODEX);
  read.mockResolvedValueOnce({ state: "unknown", detail: "stand-in" });
  finish();
  await settle();
  expect(service.list()[0]?.operation).toMatchObject({ outcome: "notConfirmed" });
  expect(service.terminal(CODEX)).toBeNull();
  expect(createProcess).toHaveBeenCalledOnce();
  expect(accounts.leftoverAdds()).toHaveLength(0);
  await service.close();
});

it("refuses an unreadable Switch and defers cleanup when termination is unproved", async () => {
  const id = add(CODEX);
  const { service, read, finish, createProcess } = await page();
  read.mockResolvedValueOnce({ state: "unknown", detail: "stand-in" });
  await expect(service.useAccount(CODEX, id)).rejects.toMatchObject({ code: "ACCOUNT_SIGN_IN_UNREADABLE" });
  expect(accounts.activeEnvironment(CODEX).accountId).toBe("default");
  read.mockClear();
  await service.addAccount(CODEX);
  finish("timeout", false);
  await settle();
  expect(read).not.toHaveBeenCalled();
  expect(createProcess).not.toHaveBeenCalled();
  expect(accounts.leftoverAdds()).toHaveLength(1);
  expect(service.list()[0]?.operation?.state).toBe("didNotFinish");
  await service.close();
  const restart = await page();
  await restart.service.discardLeftovers();
  expect(restart.createProcess).toHaveBeenCalledOnce();
  expect(accounts.leftoverAdds()).toHaveLength(0);
  await restart.service.close();
});

it("keeps the line being signed in busy without blocking removal of a different line", async () => {
  const id = add(CODEX);
  const other = accounts.beginAdd(CODEX);
  accounts.finishAdd(other, { email: "other@example.test" });
  const { service, createProcess } = await page();
  await service.startSignIn(CODEX, id);
  await expect(service.removeAccount(CODEX, id)).rejects.toMatchObject({ code: "AGENT_RUNTIME_BUSY" });
  await service.removeAccount(CODEX, other.accountId);
  expect(createProcess).toHaveBeenCalledOnce();
  expect(service.list()[0]?.operation?.state).toBe("running");
  await service.endSignIn(CODEX);
  await service.close();
});
