import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { RuntimeAccounts } from "../../../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import { AgentRuntimeStatusService } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-status-service.js";
import { UserInstalls } from "../../../../src/runtime-management/agent-runtimes/user-installs.js";
import { CODEX, settle, strategy } from "./agent-runtime-status-fixtures.js";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";

let home: string;
let data: string;
let source: string;
let accounts: RuntimeAccounts;
const folder = (kind: string, id: string) => path.join(data, "runtime-accounts", kind, id);
const metadata = () => path.join(data, "runtime-accounts", "accounts.json");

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

describe("RuntimeAccounts with disposable vendor homes", () => {
  it("persists only named accounts and selection, preserving Default and refusing bad labels or removals", () => {
    const base = { HOME: home };
    expect(accounts.launchFor(CODEX).build(base)).toBe(base);
    expect(fs.existsSync(metadata())).toBe(false);
    const id = accounts.add(CODEX, " Work ");
    for (const name of ["", "  ", "DeFault", "work"]) expect(() => accounts.add(CODEX, name)).toThrow("ACCOUNT_LABEL_REFUSED");
    expect(accounts.labelOf(CODEX, "default")).toBe("Default");
    expect(accounts.isActive(CODEX, "default")).toBe(true);
    accounts.use(CODEX, id);
    accounts.rename(CODEX, id, "Personal");
    expect(() => accounts.remove(CODEX, id)).toThrow("ACCOUNT_IS_ACTIVE");
    expect(() => accounts.remove(CODEX, "default")).toThrow("ACCOUNT_IS_DEFAULT");
    expect(() => accounts.use(CODEX, "../missing")).toThrow("ACCOUNT_NOT_FOUND");
    expect(new RuntimeAccounts(data, home).launchFor(CODEX).accountId).toBe(id);
    expect(JSON.parse(fs.readFileSync(metadata(), "utf8"))).toEqual({ runtimes: {
      [CODEX]: { activeAccountId: id, accounts: [{ id, label: "Personal" }] },
    } });
    if (process.platform !== "win32") {
      expect(fs.statSync(metadata()).mode & 0o777).toBe(0o600);
      expect(fs.statSync(folder(CODEX, id)).mode & 0o777).toBe(0o700);
    }
    fs.writeFileSync(metadata(), "bad JSON");
    expect(() => accounts.launchFor(CODEX)).toThrow("Repair accounts.json");
    expect(() => accounts.add(CODEX, "Other")).toThrow("Repair accounts.json");
    expect(fs.readFileSync(metadata(), "utf8")).toBe("bad JSON");
  });

  it.each([
    ["claude_agent_sdk", "CLAUDE_CONFIG_DIR", "CLAUDE_CODE_OAUTH_TOKEN", ["projects"]],
    ["codex_app_server", "CODEX_HOME", "OPENAI_API_KEY", ["sessions", "archived_sessions"]],
    ["grok_build", "GROK_AUTH_PATH", "XAI_API_KEY", []],
    ["antigravity_cli", "HOME", "GEMINI_API_KEY", ["conversations", "brain", "implicit", "conversation_summaries.db"]],
  ] as const)("isolates %s but shares first-use history through Remove", (kind, variable, inherited, entries) => {
    const id = accounts.add(kind, "Work");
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
    expect(accounts.labelOf(kind, "default")).toBeNull();
  });

  it("rechecks links at Use and launch, repairs empty directories only, leaves private settings alone", () => {
    const id = accounts.add(CODEX, "Work");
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

async function page() {
  const countWorkingRunsOn = vi.fn(async () => 0);
  const endIdleRunsOn = vi.fn(async () => true);
  const createProcess = vi.fn(() => ({ finished: Promise.resolve({ exitCode: 0 }) }) as never);
  const read = vi.fn(async () => ({ state: "signedIn" } as const));
  const runtime = strategy(CODEX, { signOutArgv: executable => [executable, "logout"] });
  const service = new AgentRuntimeStatusService({
    accounts, countWorkingRunsOn, endIdleRunsOn, createProcess, installer: new UserInstalls(), strategies: [runtime],
    countRunningAgents: () => 0, signInReader: { read, readAuth: async () => null }, homeDirectory: home,
  });
  await service.checkAll();
  await settle();
  return { service, runtime, read, countWorkingRunsOn, endIdleRunsOn, createProcess };
}

it("API-key Settings reads stored labels after restart without sign-in or usage commands", async () => {
  const id = accounts.add(CODEX, "Work");
  accounts = new RuntimeAccounts(data, home);
  vi.spyOn(appConfigProvider.config, "get").mockImplementation(key => key === "AUTOBYTEUS_CODEX_AUTH" ? "api-key" : undefined);
  const { service, read, runtime } = await page();
  const row = service.list()[0]!;
  expect(row.accounts).toMatchObject([{ state: "notApplicable" }, { id, label: "Work", state: "notApplicable", signInCommand: null }]);
  expect(row.supportsAccounts).toBe(false);
  expect(read).not.toHaveBeenCalled();
  expect(runtime.readUsageLimits).not.toHaveBeenCalled();
  await service.close();
});

it("refuses private history before ending an idle run or starting sign-out; then removes safely", async () => {
  const { service, endIdleRunsOn, createProcess } = await page();
  const id = await service.addAccount(CODEX, "Work");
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
  const id = accounts.add(kind, "Work");
  accounts.use(kind, id);
  expect(accounts.launchFor(kind).accountId).toBe(id);
  expect(fs.realpathSync(path.join(folder(kind, id), "projects"))).toBe(fs.realpathSync(shared));
  expect(fs.lstatSync(path.join(folder(kind, id), "skills"), { throwIfNoEntry: false })).toBeUndefined();
});

it("contains a corrupt file to account data, refuses changes and checks again after repair", async () => {
  const id = accounts.add(CODEX, "Work");
  const saved = fs.readFileSync(metadata(), "utf8");
  fs.writeFileSync(metadata(), "{");
  const { service, read } = await page();
  expect(service.list()[0]).toMatchObject({ runtimeKind: CODEX, installed: true, accounts: [] });
  expect(read).not.toHaveBeenCalled();
  expect(() => accounts.launchFor(CODEX)).toThrow();
  await expect(service.addAccount(CODEX, "Other")).rejects.toThrow();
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
  const id = accounts.add(CODEX, "Work");
  const { service, countWorkingRunsOn } = await page();
  countWorkingRunsOn.mockImplementationOnce(async () => {
    expect(accounts.isActive(CODEX, id)).toBe(true);
    return 2;
  });
  await expect(service.useAccount(CODEX, id)).resolves.toEqual({ workingOnPreviousAccount: 2 });
  expect(countWorkingRunsOn).toHaveBeenCalledExactlyOnceWith(CODEX, "default");
  countWorkingRunsOn.mockRejectedValueOnce(new Error("cannot count"));
  await expect(service.useAccount(CODEX, "default")).resolves.toEqual({ workingOnPreviousAccount: null });
  expect(accounts.isActive(CODEX, "default")).toBe(true);
  await service.close();
});
