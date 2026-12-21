import { accountStatusFixture } from "../../../../helpers/runtime-account-fixtures.js";
import "reflect-metadata";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentRunManager } from "../../../../../src/agent-execution/services/agent-run-manager.js";
import { AgentRuntimesResolver } from "../../../../../src/api/graphql/types/agent-runtimes.js";
import { composeAgentRuntimeStatus } from "../../../../../src/compositions/agent-runtime-status-composition.js";
import {
  AgentRuntimeStatusService, configureAgentRuntimeStatusService, getAgentRuntimeStatusService,
} from "../../../../../src/runtime-management/agent-runtimes/agent-runtime-status-service.js";
import type { AgentRuntimeStrategy } from "../../../../../src/runtime-management/agent-runtimes/agent-runtime-strategy.js";
import type { AgentRuntimeKind } from "../../../../../src/runtime-management/agent-runtimes/agent-runtime-types.js";
import { build, GROK, settle, withNewerChannel } from "../../../runtime-management/agent-runtimes/agent-runtime-status-fixtures.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { UserInstalls } from "../../../../../src/runtime-management/agent-runtimes/user-installs.js";
import type { AgentRuntimeInstaller, RuntimeInstallOutcome } from "../../../../../src/runtime-management/agent-runtimes/agent-runtime-installer.js";
import type { AgentRuntimeInstallMode } from "../../../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js";

// The node policy reads this process's image marker once; the install-mode test answers both modes through it.
const nodePolicy = vi.hoisted(() => ({ installMode: null as AgentRuntimeInstallMode | null }));
vi.mock("../../../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js")>();
  return { ...actual, agentRuntimeInstallMode: () => nodePolicy.installMode ?? actual.agentRuntimeInstallMode() };
});

const strategy = (runtimeKind: AgentRuntimeKind, version: string | null): AgentRuntimeStrategy => ({
  runtimeKind,
  signInRoute: runtimeKind === RuntimeKind.CODEX_APP_SERVER ? "browser" : "commandLine",
  installInstructionsUrl: `https://install.example/${runtimeKind}`,
  resolveExecutable: () => `/usr/local/bin/${runtimeKind}`,
  readVersion: async () => version,
  readLatestVersion: async () => ({ version: "2.0.0", channel: null, newerChannel: null }),
  readSignIn: async () => ({ state: "signedIn" }),
  readUsageLimits: async () => ({ state: "not_reported" }),
  updateArgv: (executable) => [executable, "update"],
  ...(runtimeKind === RuntimeKind.CODEX_APP_SERVER ? { signInArgv: (executable: string) => [executable, "login"] } : {}),
});

let handle: { close(): Promise<void> } | null = null;
afterEach(async () => {
  await handle?.close();
  handle = null;
  vi.restoreAllMocks();
});

describe("AgentRuntimesResolver", () => {
  it("maps the rows, never carrying sign-in detail, and turns refusals into coded GraphQL errors", async () => {
    const createProcess = () => {
      let end!: () => void;
      const finished = new Promise((resolve) => {
        end = () => resolve({ exitCode: null, output: "", cancelled: true, timedOut: false });
      });
      return { finished, latestLine: () => null, cancel: () => end() } as never;
    };
    const service = new AgentRuntimeStatusService({ ...accountStatusFixture(),
      strategies: [strategy(RuntimeKind.CODEX_APP_SERVER as AgentRuntimeKind, "1.0.0"), strategy(RuntimeKind.GROK_BUILD as AgentRuntimeKind, null)],
      signInReader: { readAuth: async (kind) => kind !== "codex_app_server" ? null : ({
        setting: "AUTOBYTEUS_CODEX_AUTH", choice: "sign-in", providerName: "OpenAI", keyLabel: "Work", keyProblem: null,
      }), read: async () => ({ state: "signedOut", detail: "SECRET-DETAIL" }) },
      countRunningAgents: () => 0,
      installer: new UserInstalls(createProcess),
      createProcess,
    });
    handle = configureAgentRuntimeStatusService(service);
    const resolver = new AgentRuntimesResolver();

    await expect(resolver.checkAgentRuntimes()).resolves.toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const [codex, grok] = (await resolver.agentRuntimes());
    expect(codex).toMatchObject({
      runtimeKind: "codex_app_server", installed: true, installedVersion: "1.0.0",
      updates: { state: "UPDATE_AVAILABLE", latestVersion: "2.0.0", channel: null, newerChannel: null },
      auth: { setting: "AUTOBYTEUS_CODEX_AUTH", choice: "sign-in", keyLabel: "Work", keyProblem: null },
      accounts: [{ state: "SIGNED_OUT" }], signInRoute: "BROWSER", runningAgentCount: 0, operation: null,
    });
    expect(grok).toMatchObject({
      installed: false, installedVersion: null, updates: { state: "NOT_CHECKED" },
      accounts: [{ state: "NOT_APPLICABLE" }], signInRoute: "COMMAND_LINE", installInstructionsUrl: "https://install.example/grok_build",
    });
    expect(JSON.stringify((await resolver.agentRuntimes()))).not.toContain("SECRET-DETAIL");

    await resolver.updateAgentRuntime("codex_app_server");
    expect((await resolver.agentRuntimes())[0]!.operation).toEqual({
      accountId: null, kind: "UPDATE", state: "RUNNING", command: "codex_app_server update", step: null,
      fromVersion: "1.0.0", toVersion: null, error: null,
    });
    await expect(resolver.updateAgentRuntime("codex_app_server")).rejects.toMatchObject({ extensions: { code: "AGENT_RUNTIME_BUSY" } });
    await expect(resolver.startAgentRuntimeSignIn("grok_build", "default")).resolves.toEqual({ code: "AGENT_RUNTIME_SIGN_IN_UNSUPPORTED", accountId: null });
    await expect(resolver.updateAgentRuntime("autobyteus")).rejects.toMatchObject({ extensions: { code: "AGENT_RUNTIME_UNKNOWN" } });
    await expect(resolver.cancelAgentRuntimeSignIn("not-a-runtime", "default")).rejects.toMatchObject({ extensions: { code: "AGENT_RUNTIME_UNKNOWN" } });
  });

  it("answers whether the node's runtimes can open a browser on its own desktop, from the status service", async () => {
    const resolver = new AgentRuntimesResolver();
    for (const signInBrowserAvailable of [true, false]) {
      handle = configureAgentRuntimeStatusService(new AgentRuntimeStatusService({ ...accountStatusFixture(),
        strategies: [], signInReader: { readAuth: async () => null, read: async () => ({ state: "signedIn" }) }, countRunningAgents: () => 0, signInBrowserAvailable,
        installer: new UserInstalls(),
      }));
      expect(resolver.agentRuntimeSignInBrowserAvailable()).toBe(signInBrowserAvailable);
      await handle.close();
      handle = null;
    }
  });
});

describe("AgentRuntimesResolver on node installs (autobyteus-344 C-7)", () => {
  afterEach(() => { nodePolicy.installMode = null; });

  it("answers the install mode from the node policy", () => {
    const resolver = new AgentRuntimesResolver();
    nodePolicy.installMode = "node";
    expect(resolver.agentRuntimeInstallMode()).toBe("NODE");
    nodePolicy.installMode = "user";
    expect(resolver.agentRuntimeInstallMode()).toBe("USER");
  });

  it("derives the switch command from the server reading and maps the operation and refusals", async () => {
    const h = build({ strategies: { [GROK]: { readLatestVersion: async () => withNewerChannel } } });
    handle = configureAgentRuntimeStatusService(h.service);
    const resolver = new AgentRuntimesResolver();
    const grok = async () => (await resolver.agentRuntimes()).find((row) => row.runtimeKind === GROK)!;
    await resolver.checkAgentRuntimes();
    await settle();
    expect((await grok()).updates.newerChannel).toEqual({
      version: "2.0.25", channel: "unified", switchCommand: "grok update --channel unified",
    });
    await expect(resolver.switchAgentRuntimeChannel("codex_app_server")).rejects.toMatchObject({
      extensions: { code: "AGENT_RUNTIME_NO_NEWER_CHANNEL" },
    });
    await expect(resolver.switchAgentRuntimeChannel(GROK)).resolves.toBe(true);
    expect((await grok()).operation).toMatchObject({ kind: "SWITCH_CHANNEL", state: "RUNNING", command: "grok update --channel unified" });
    expect(h.processes).toHaveLength(1);
    h.processes[0]!.exit(1, "Sign in first.");
    await settle();
    expect((await grok()).operation).toMatchObject({ kind: "SWITCH_CHANNEL", state: "FAILED", error: "Sign in first." });
  });

  it("maps previous and skipped versions and the USE_PREVIOUS operation; refuses without a previous copy", async () => {
    let settle!: (outcome: RuntimeInstallOutcome) => void;
    const installer: AgentRuntimeInstaller = {
      readNewestVersion: async () => ({ version: "2.0.0", channel: null, newerChannel: null }),
      startUpdate: () => { throw new Error("not used"); },
      startSwitchChannel: () => { throw new Error("not used"); },
      startInstall: () => null,
      startUsePrevious: () => ({
        command: "use codex 0.9.0", latestLine: () => null, cancel: () => settle({ result: "failed", error: "Cancelled." }),
        finished: new Promise<RuntimeInstallOutcome>((resolve) => { settle = resolve; }),
      }),
      copiesOf: (kind) => kind === RuntimeKind.CODEX_APP_SERVER
        ? { previousVersion: "0.9.0", skipped: { version: "2.0.0", reason: "wentBack" } }
        : { previousVersion: null, skipped: null },
      setCopiesChangedListener: () => undefined,
    };
    handle = configureAgentRuntimeStatusService(new AgentRuntimeStatusService({ ...accountStatusFixture(),
      strategies: [strategy(RuntimeKind.CODEX_APP_SERVER as AgentRuntimeKind, "1.0.0"), strategy(RuntimeKind.CLAUDE_AGENT_SDK as AgentRuntimeKind, "1.0.0")],
      signInReader: { readAuth: async () => null, read: async () => ({ state: "signedIn" }) }, countRunningAgents: () => 0, installer,
    }));
    const resolver = new AgentRuntimesResolver();
    await resolver.checkAgentRuntimes();
    expect((await resolver.agentRuntimes())[0]).toMatchObject({ previousVersion: "0.9.0", skippedVersion: { version: "2.0.0", reason: "WENT_BACK" } });
    expect((await resolver.agentRuntimes())[1]).toMatchObject({ previousVersion: null, skippedVersion: null });
    await expect(resolver.updateAgentRuntime("codex_app_server")).rejects.toMatchObject({
      message: "Version 2.0.0 was skipped on this node: you went back from it.", extensions: { code: "AGENT_RUNTIME_VERSION_SKIPPED" },
    });
    await expect(resolver.useAgentRuntimePreviousVersion("claude_agent_sdk")).rejects.toMatchObject({ extensions: { code: "AGENT_RUNTIME_NO_PREVIOUS_VERSION" } });
    await expect(resolver.useAgentRuntimePreviousVersion("codex_app_server")).resolves.toBe(true);
    expect((await resolver.agentRuntimes())[0]!.operation).toEqual({
      accountId: null, kind: "USE_PREVIOUS", state: "RUNNING", command: "use codex 0.9.0", step: null, fromVersion: "1.0.0", toVersion: null, error: null,
    });
  });
});

describe("composeAgentRuntimeStatus", () => {
  it("autobyteus-80 UC-018: counts the one manager's agents, Application agents included, per runtime", () => {
    // An Application agent runs in the process manager with the Application profile (run "c").
    const runs = new Map([["a", RuntimeKind.CLAUDE_AGENT_SDK], ["b", RuntimeKind.CODEX_APP_SERVER], ["c", RuntimeKind.CLAUDE_AGENT_SDK]]);
    vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({
      listActiveRuns: () => [...runs.keys()],
      getActiveRun: (runId: string) => ({ runtimeKind: runs.get(runId), executionProfileKind: runId === "c" ? "application" : "general" }),
    } as never);
    handle = composeAgentRuntimeStatus({ countWorkingRunsOn: async () => 0, endIdleRunsOn: async () => true, codexClientManager: { beginAcquire: vi.fn() } as never, nodeInstalls: null });
    const counts = Object.fromEntries(getAgentRuntimeStatusService().list().map((row) => [row.runtimeKind, row.runningAgentCount]));
    expect(counts).toEqual({ codex_app_server: 1, claude_agent_sdk: 2, antigravity_cli: 0, grok_build: 0, deepseek_harness: 0 });
  });
});
