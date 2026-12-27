import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelInfo } from "autobyteus-ts/llm/models.js";
import {
  AVAILABLE_AGENT_RUNTIMES_STEP_CAPS, AvailableAgentRuntimesService,
} from "../../../src/available-agent-runtimes/available-agent-runtimes-service.js";
import type { AccountRuntimeEntry, AccountsReport } from "../../../src/available-agent-runtimes/available-agent-runtimes-report.js";
import type { SignInReading } from "../../../src/runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import type { AgentRuntimeStrategy } from "../../../src/runtime-management/agent-runtimes/agent-runtime-strategy.js";
import type { AgentRuntimeKind } from "../../../src/runtime-management/agent-runtimes/agent-runtime-types.js";
import type { RuntimeUsageLimit, UsageLimitsReading } from "../../../src/runtime-management/agent-runtimes/usage-limits/usage-limits-reading.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { ownRuntimeAccounts } from "../../helpers/runtime-account-fixtures.js";

const CLAUDE = RuntimeKind.CLAUDE_AGENT_SDK;
const CODEX = RuntimeKind.CODEX_APP_SERVER;
const FOUR: AgentRuntimeKind[] = [CODEX, CLAUDE, RuntimeKind.GROK_BUILD, RuntimeKind.ANTIGRAVITY_CLI];

const MODEL = { model_identifier: "opus", display_name: "Opus", max_context_tokens: null } as unknown as ModelInfo;
const limit = (remainingPercent: number, resetsAt: string): RuntimeUsageLimit =>
  ({ name: "Weekly", remainingPercent, resetsAt, exhausted: remainingPercent === 0, appliesTo: { kind: "runtime" } });
const read = (...limits: RuntimeUsageLimit[]): UsageLimitsReading => ({ state: "read", limits });

let node: ReturnType<typeof ownRuntimeAccounts>;
/** Account ID → who the vendor says is signed in there, and what it answers for the limits. */
let emails: Record<string, string>;
let signIns: Record<string, () => Promise<SignInReading>>;
let limits: Record<string, () => Promise<UsageLimitsReading>>;
let limitReads: string[];
let holds: string[];

beforeEach(() => {
  node = ownRuntimeAccounts();
  emails = { default: "a@example.com" };
  signIns = {};
  limits = { default: async () => read(limit(60, "2027-01-02T16:00:00.000Z")) };
  limitReads = [];
  holds = [];
});
afterEach(() => node.restore());

/** One more account of a runtime, signed in as `email`, answering these limits. */
const account = (kind: string, email: string, answer: () => Promise<UsageLimitsReading>): string => {
  const id = node.add(kind, email);
  emails[id] = email;
  limits[id] = answer;
  return id;
};

const strategy = (runtimeKind: AgentRuntimeKind, holdsAClient = false): AgentRuntimeStrategy => ({
  runtimeKind,
  signInRoute: "commandLine",
  installInstructionsUrl: "https://install.example",
  resolveExecutable: () => `/usr/local/bin/${runtimeKind}`,
  readVersion: async () => "1.0.0",
  readLatestVersion: async () => ({ version: "1.0.0", channel: null, newerChannel: null }),
  readSignIn: async (_executable, _cwd, { account: { accountId } }) => signIns[accountId]
    ? signIns[accountId]() : { state: "signedIn", identity: { email: emails[accountId]! } },
  readUsageLimits: async (_executable, _cwd, { account: { accountId } }) => {
    limitReads.push(accountId);
    return limits[accountId]!();
  },
  ...(holdsAClient ? {
    holdClient: (_cwd: string, { accountId }: { accountId: string }) => {
      holds.push(`held ${accountId}`);
      return { release: async () => { holds.push(`released ${accountId}`); } };
    },
  } : {}),
  updateArgv: (executable) => [executable, "update"],
});

const service = (kinds: AgentRuntimeKind[] = [CLAUDE], options: { usesApiKey?: boolean; holds?: boolean } = {}) => {
  const strategies = kinds.map((kind) => strategy(kind, options.holds));
  return new AvailableAgentRuntimesService({
    strategies,
    signInReader: {
      read: (kind, input) => strategies.find((s) => s.runtimeKind === kind)!.readSignIn("", input.cwd, input),
      usesApiKey: () => options.usesApiKey ?? false,
    },
    modelCatalog: {
      runtimeModelSelectionCatalog: async () => ({ offeredModels: [MODEL] }),
      reloadProviderModelCatalog: async () => ({ sources: [], llmModels: [] }),
    } as never,
    providerCredentials: { listProviderCredentialSettings: async () => [] },
    providerUsageReaders: { readerFor: () => null } as never,
    stepCaps: { ...AVAILABLE_AGENT_RUNTIMES_STEP_CAPS, signInMs: 100, limitsMs: 100 },
  });
};

const entryOf = (report: AccountsReport, kind: string) =>
  report.agentRuntimes.find((entry) => entry.runtime === kind) as AccountRuntimeEntry;

describe("the runtimes by account (autobyteus-979)", () => {
  it("puts each account's own limits inside it, for each of the four runtimes, and switches nothing (AC-001)", async () => {
    const others = FOUR.map((kind, index) => account(kind, `b${index}@example.com`,
      async () => read(limit(100, "2027-01-03T00:00:00.000Z"))));

    const { report } = (await service(FOUR).readAccounts())!;

    for (const [index, kind] of FOUR.entries()) {
      expect(entryOf(report, kind)).toStrictEqual({
        runtime: kind,
        name: expect.any(String),
        models: [{ id: "opus", name: "Opus" }],
        accountInUse: {
          accountId: "default", email: "a@example.com",
          limits: [{ name: "Weekly", remainingPercent: 60, resetsAt: "2027-01-02T16:00:00.000Z" }],
        },
        otherAccounts: [{
          accountId: others[index], email: `b${index}@example.com`,
          limits: [{ name: "Weekly", remainingPercent: 100, resetsAt: "2027-01-03T00:00:00.000Z" }],
        }],
      });
      expect(node.accounts.list(kind).find(({ active }) => active)?.id).toBe("default");
    }
  });

  it("gives the same shape for one runtime, and blocks its models by the limits of the account in use alone", async () => {
    limits.default = async () => read(limit(0, "2027-01-02T16:00:00.000Z"));
    account(CLAUDE, "b@example.com", async () => read(limit(80, "2027-01-03T00:00:00.000Z")));

    const answer = (await service().readAccounts(CLAUDE))!;

    const entry = entryOf(answer.report, CLAUDE);
    expect(answer.report.agentRuntimes).toHaveLength(1);
    expect(entry.accountInUse).toMatchObject({ accountId: "default", limits: [{ remainingPercent: 0 }] });
    expect(entry.otherAccounts).toMatchObject([{ email: "b@example.com", limits: [{ remainingPercent: 80 }] }]);
    expect(entry.models).toMatchObject([{ id: "opus", blocked: { by: "Weekly" }, settings: expect.anything() }]);
    expect(entry).not.toHaveProperty("limits");
  });

  it("leaves out otherAccounts when the runtime has one account", async () => {
    const entry = entryOf((await service().readAccounts())!.report, CLAUDE);
    expect(entry.accountInUse).toMatchObject({ accountId: "default", email: "a@example.com" });
    expect(entry).not.toHaveProperty("otherAccounts");
    expect(entry).not.toHaveProperty("limits");
  });

  it("keeps the by-runtime entry where there is no account: AutoByteus, a runtime without accounts, an API key", async () => {
    const deepseek = service([RuntimeKind.DEEPSEEK_HARNESS]);
    signIns.default = async () => ({ state: "signedIn" });
    limits.default = async () => ({ state: "not_reported" });
    const byRuntime = await deepseek.read();
    expect((await deepseek.readAccounts())!.report.agentRuntimes).toStrictEqual(byRuntime.agentRuntimes);
    expect(byRuntime.agentRuntimes.map(({ runtime }) => runtime)).toEqual(["deepseek_harness", "autobyteus"]);

    account(CLAUDE, "b@example.com", async () => read(limit(1, "2027-01-03T00:00:00.000Z")));
    limitReads = [];
    const keyed = entryOf((await service([CLAUDE], { usesApiKey: true }).readAccounts())!.report, CLAUDE);
    expect(keyed).toMatchObject({ limits: "not reported" });
    expect(keyed).not.toHaveProperty("accountInUse");
    expect(limitReads).toEqual([]);
  });

  it("says in that account alone that it is signed out, or that its limits could not be read (AC-002)", async () => {
    const out = account(CLAUDE, "out@example.com", async () => read());
    const failing = account(CLAUDE, "failing@example.com", async () => { throw new Error("vendor text"); });
    const unsure = account(CLAUDE, "unsure@example.com", async () => read(limit(5, "2027-01-03T00:00:00.000Z")));
    signIns[out] = async () => ({ state: "signedOut", detail: "no" });
    signIns[unsure] = async () => ({ state: "unknown", detail: "no" });

    const entry = entryOf((await service().readAccounts())!.report, CLAUDE);

    expect(entry.accountInUse).toMatchObject({ limits: [{ remainingPercent: 60 }] });
    expect(entry.otherAccounts).toStrictEqual([
      { accountId: out, email: "out@example.com", signIn: "signed out" },
      { accountId: failing, email: "failing@example.com", limits: "unknown: Claude Agent SDK usage limits could not be read" },
      { accountId: unsure, email: "unsure@example.com", signIn: "not checked", limits: [expect.objectContaining({ remainingPercent: 5 })] },
    ]);
    expect(limitReads).not.toContain(out);
  });

  it("ends a hung program within the caps and reads the other accounts in parallel (QR-001)", async () => {
    const hung = () => new Promise<UsageLimitsReading>(() => undefined);
    account(CLAUDE, "one@example.com", hung);
    account(CLAUDE, "two@example.com", hung);
    account(CLAUDE, "three@example.com", hung);
    const startedAt = Date.now();

    const entry = entryOf((await service().readAccounts())!.report, CLAUDE);

    // The limits cap (100 ms) and its backstop (500 ms) once, not once per account.
    expect(Date.now() - startedAt).toBeLessThan(1_500);
    expect(entry.otherAccounts?.map((other) => "limits" in other && other.limits))
      .toEqual(Array(3).fill("unknown: Claude Agent SDK usage limits timed out"));
    expect(entry.accountInUse).toMatchObject({ limits: [{ remainingPercent: 60 }] });
  });

  it("keeps each account's limits under its own name when the account is switched during the read", async () => {
    const second = account(CLAUDE, "b@example.com", async () => read(limit(80, "2027-01-03T00:00:00.000Z")));
    limits.default = async () => { node.accounts.use(CLAUDE, second); return read(limit(10, "2027-01-02T16:00:00.000Z")); };

    const entry = entryOf((await service().readAccounts())!.report, CLAUDE);

    expect(entry.accountInUse).toMatchObject({ accountId: "default", email: "a@example.com", limits: [{ remainingPercent: 10 }] });
    expect(entry.otherAccounts).toMatchObject([{ accountId: second, email: "b@example.com", limits: [{ remainingPercent: 80 }] }]);
  });

  it("holds a shared client over both steps of each other account, and releases it", async () => {
    const second = account(CODEX, "b@example.com", async () => read());
    await service([CODEX], { holds: true }).readAccounts();
    await vi.waitFor(() => expect(holds.sort()).toEqual(
      [`held default`, `held ${second}`, `released default`, `released ${second}`].sort(),
    ));
  });

  it("names no account and reads no other account in any by-runtime answer (AC-008)", async () => {
    account(CLAUDE, "b@example.com", async () => read(limit(1, "2027-01-03T00:00:00.000Z")));
    const subject = service();

    const answers = [
      await subject.read(), await subject.readWithSignIn(), await subject.readWithSettings(), await subject.readOne(CLAUDE),
      await subject.readRuntime(CLAUDE),
    ];

    expect(JSON.stringify(answers)).not.toContain("@example.com");
    expect(new Set(limitReads)).toEqual(new Set(["default"]));
  });

  it("shares the node's read with the other callers, and reads the other accounts after it", async () => {
    const second = account(CLAUDE, "b@example.com", async () => read());
    const subject = service();

    const [report, accounts] = await Promise.all([subject.read(), subject.readAccounts()]);

    expect(accounts!.report.checkedAt).toBe(report.checkedAt);
    expect(limitReads).toEqual(["default", second]);
  });

  it("reads no other account of a runtime whose account in use is signed out, and knows an unknown runtime", async () => {
    account(CLAUDE, "b@example.com", async () => read());
    signIns.default = async () => ({ state: "signedOut", detail: "no" });

    const answer = (await service().readAccounts(CLAUDE))!;

    expect(answer.signedOutRuntimes.has(CLAUDE)).toBe(true);
    expect(answer.report.agentRuntimes).toEqual([]);
    expect(limitReads).toEqual([]);
    expect(await service().readAccounts("nothing")).toBeNull();
  });
});
