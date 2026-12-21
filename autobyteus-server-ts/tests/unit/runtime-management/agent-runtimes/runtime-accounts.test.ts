import type { SignInReading } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { RuntimeAccounts } from "../../../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import { AgentRuntimeStatusService } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-status-service.js";
import { UserInstalls } from "../../../../src/runtime-management/agent-runtimes/user-installs.js";
import { CODEX, settle, strategy } from "./agent-runtime-status-fixtures.js";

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
    expect(accounts.isCurrent(CODEX, accounts.launchFor(CODEX))).toBe(true);
    accounts.use(CODEX, id);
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
    ["claude_agent_sdk", "CLAUDE_CONFIG_DIR", "CLAUDE_CODE_OAUTH_TOKEN", ["projects"]],
    ["codex_app_server", "CODEX_HOME", "OPENAI_API_KEY", ["sessions", "archived_sessions"]],
    ["grok_build", "GROK_AUTH_PATH", "XAI_API_KEY", []],
    ["antigravity_cli", "HOME", "GEMINI_API_KEY", ["conversations", "brain", "implicit", "conversation_summaries.db"]],
  ] as const)("isolates %s but shares first-use history through Remove", (kind, variable, inherited, entries) => {
    const id = add(kind);
    accounts.use(kind, id);
    const env = accounts.launchFor(kind).build({ [inherited]: "synthetic", [variable]: "old", LANG: "en" });
    expect(env[inherited]).toBeUndefined();
    expect(env[variable]).toContain(folder(kind, id));
    expect(env.LANG).toBe("en");
    const dir = kind === "antigravity_cli" ? path.join(folder(kind, id), ".gemini", "antigravity-cli") : folder(kind, id);
    const targets = entries.map(name => {
      const file = path.join(dir, name);
      const target = fs.readlinkSync(file);
      if (name.endsWith(".db")) expect(fs.existsSync(target)).toBe(false);
      const item = name.endsWith(".db") ? file : path.join(file, "first");
      fs.writeFileSync(item, "stand-in");
      return fs.realpathSync(item);
    });
    accounts.use(kind, "default");
    accounts.remove(kind, id);
    expect(fs.existsSync(folder(kind, id))).toBe(false);
    expect(targets.every(file => fs.existsSync(file))).toBe(true);
    expect(accounts.list(kind)).toHaveLength(1);
  });

  it("rechecks links at Use and launch, repairs empty directories only, leaves private settings alone", () => {
    const id = add(CODEX);
    const local = folder(CODEX, id);
    const entry = path.join(local, "sessions");
    fs.unlinkSync(entry);
    fs.mkdirSync(entry);
    fs.writeFileSync(path.join(local, "config.toml"), "private");
    fs.writeFileSync(path.join(source, "config.toml"), "default");
    accounts.use(CODEX, id);
    expect(fs.readlinkSync(entry)).toBe(path.join(source, "sessions"));
    expect(fs.lstatSync(path.join(local, "config.toml")).isFile()).toBe(true);
    fs.unlinkSync(entry);
    fs.symlinkSync(source, entry, "dir");
    expect(() => accounts.launchFor(CODEX)).toThrow(expect.objectContaining({ code: "ACCOUNT_HISTORY_NOT_SHARED" }));
    expect(fs.readlinkSync(entry)).toBe(source);
  });
});

it("records only known fields, rotates after commit, ignores stale reports, and clears an unreported new identity", () => {
  const first = accounts.launchFor(CODEX);
  expect(first.identityId).toBeUndefined();
  const identity = { email: "person@example.test", workspace: "Space", organization: "not Codex" };
  const id = accounts.recordIdentity(first, identity).identityId;
  expect(id).toBeTruthy();
  expect(accounts.isCurrent(CODEX, first)).toBe(false);
  const known = accounts.launchFor(CODEX);
  expect(known.identityId).toBe(id);
  expect(accounts.activeEnvironment(CODEX).identityId).toBe(id);
  expect(accounts.environmentOf(CODEX, "default").identityId).toBe(id);
  expect(accounts.unscopedEnvironment(CODEX).identityId).toBeUndefined();
  expect(fs.readFileSync(metadata(), "utf8")).not.toContain("not Codex");
  expect(accounts.recordIdentity(known).identityId).toBe(id);
  expect(accounts.recordIdentity(first, { ...identity, email: identity.email.toUpperCase() }).identityId).toBe(id);
  expect(accounts.recordIdentity(first, { ...identity, workspace: "Other" }).ignored).toBe(true);
  accounts.signInEnded(CODEX, "default");
  expect(accounts.isCurrent(CODEX, known)).toBe(false);
  accounts.recordIdentity(accounts.activeEnvironment(CODEX));
  expect(accounts.launchFor(CODEX).identityId).toBeUndefined();
  expect(accounts.list(CODEX)[0]?.email).toBeNull();
});

it("does not invalidate a running process if the new identity cannot be saved", () => {
  const before = accounts.launchFor(CODEX);
  vi.spyOn(fs, "renameSync").mockImplementation(() => { throw new Error("read only"); });
  expect(accounts.recordIdentity(before, { email: "missing@example.test" }).identityId).toBeUndefined();
  expect(accounts.isCurrent(CODEX, before)).toBe(true);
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

it("preserves a broken selection on disk, refuses existing runs and confines other runtimes to their own account", () => {
  const current = accounts.launchFor(CODEX);
  add(CODEX);
  fs.writeFileSync(metadata(), "{");
  expect(accounts.accountsMode(CODEX)).toBe("UNREADABLE");
  expect(() => accounts.isCurrent(CODEX, current)).toThrow("Repair accounts.json");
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

async function page() {
  const countWorkingRunsOn = vi.fn(async () => 0);
  const endIdleRunsOn = vi.fn(async () => true);
  const createProcess = vi.fn(() => ({ finished: Promise.resolve({ exitCode: 0 }) }) as never);
  let finish!: (reason?: "closed" | "timeout" | "exited", gone?: boolean) => void;
  const createTerminal = vi.fn(() => ({
    finished: new Promise<{ reason: "closed" | "timeout" | "exited"; gone: boolean }>(resolve => {
      finish = (reason = "exited", gone = true) => resolve({ reason, gone });
    }),
    end: () => finish("closed"), write: async () => {}, resize: () => {}, attach: () => () => {},
  }));
  const read = vi.fn(async (): Promise<SignInReading> => ({ state: "signedIn" }));
  const runtime = strategy(CODEX, { signOutArgv: executable => [executable, "logout"] });
  const service = new AgentRuntimeStatusService({
    accounts, countWorkingRunsOn, endIdleRunsOn, createProcess, createTerminal, signInBrowserAvailable: true, installer: new UserInstalls(), strategies: [runtime],
    countRunningAgents: () => 0, signInReader: { read, readKey: async () => null }, homeDirectory: home,
  });
  await service.checkAll();
  await settle();
  return { service, runtime, read, countWorkingRunsOn, endIdleRunsOn, createProcess, finish: (...args: Parameters<typeof finish>) => finish(...args) };
}


it("refuses private history before ending an idle run or starting sign-out; then removes safely", async () => {
  const { service, endIdleRunsOn, createProcess } = await page();
  const id = add(CODEX);
  const entry = path.join(folder(CODEX, id), "sessions");
  fs.unlinkSync(entry);
  fs.mkdirSync(entry);
  fs.writeFileSync(path.join(entry, "private"), "stand-in");
  await expect(service.removeAccount(CODEX, id)).rejects.toMatchObject({ code: "ACCOUNT_HISTORY_NOT_SHARED" });
  expect(endIdleRunsOn).not.toHaveBeenCalled();
  expect(createProcess).not.toHaveBeenCalled();
  expect(fs.existsSync(path.join(entry, "private"))).toBe(true);
  fs.unlinkSync(path.join(entry, "private"));
  await service.useAccount(CODEX, id);
  await service.useAccount(CODEX, "default");
  endIdleRunsOn.mockResolvedValueOnce(false);
  await expect(service.removeAccount(CODEX, id)).rejects.toMatchObject({ code: "ACCOUNT_HAS_WORKING_AGENTS" });
  expect(createProcess).not.toHaveBeenCalled();
  await service.removeAccount(CODEX, id);
  expect(createProcess).toHaveBeenCalledOnce();
  expect(service.list()[0]!.accounts).toHaveLength(1);
  await service.close();
});

it("follows a linked Default conversation store and ignores a dangling Default settings link", () => {
  const claude = path.join(home, "claude");
  const shared = path.join(home, "outside");
  fs.mkdirSync(claude);
  fs.mkdirSync(shared);
  fs.symlinkSync(shared, path.join(claude, "projects"), "dir");
  fs.symlinkSync(path.join(home, "missing"), path.join(claude, "skills"), "dir");
  const kind = "claude_agent_sdk";
  const id = add(kind);
  accounts.use(kind, id);
  expect(accounts.launchFor(kind).accountId).toBe(id);
  expect(fs.realpathSync(path.join(folder(kind, id), "projects"))).toBe(fs.realpathSync(shared));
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

it("counts the previous account after Use and keeps a committed switch if the count fails", async () => {
  const id = add(CODEX);
  const { service, countWorkingRunsOn } = await page();
  countWorkingRunsOn.mockImplementationOnce(async () => {
    expect(accounts.activeEnvironment(CODEX).accountId === id).toBe(true);
    return 2;
  });
  await expect(service.useAccount(CODEX, id)).resolves.toEqual({ workingOnPreviousAccount: 2 });
  expect(countWorkingRunsOn).toHaveBeenCalledExactlyOnceWith(CODEX, "default");
  countWorkingRunsOn.mockRejectedValueOnce(new Error("cannot count"));
  await expect(service.useAccount(CODEX, "default")).resolves.toEqual({ workingOnPreviousAccount: null });
  expect(accounts.activeEnvironment(CODEX).accountId === "default").toBe(true);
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

it("rechecks a closed sign-in on a line and invalidates the process even if the answer is unknown", async () => {
  const { service, read } = await page();
  const process = accounts.launchFor(CODEX);
  await service.startSignIn(CODEX, "default");
  read.mockResolvedValue({ state: "unknown", detail: "stand-in" });
  await service.endSignIn(CODEX);
  expect(service.list()[0]?.operation).toBeNull();
  expect(service.list()[0]?.accounts[0]?.state).toBe("unknown");
  expect(accounts.isCurrent(CODEX, process)).toBe(false);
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
