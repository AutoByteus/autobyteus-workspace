import { accountStatusFixture } from "../../../../helpers/runtime-account-fixtures.js";
import "reflect-metadata";
import { createRequire } from "node:module";
import { buildSchema } from "type-graphql";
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
import type { AgentRuntimeInstaller } from "../../../../../src/runtime-management/agent-runtimes/agent-runtime-installer.js";
import type { AgentRuntimeInstallMode } from "../../../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js";

// The one `graphql` module type-graphql builds its schema with.
const { graphql } = createRequire(import.meta.url)("graphql") as typeof import("graphql");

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
      strategies: [
        strategy(RuntimeKind.CODEX_APP_SERVER as AgentRuntimeKind, "1.0.0"),
        strategy(RuntimeKind.GROK_BUILD as AgentRuntimeKind, null),
        strategy(RuntimeKind.DEEPSEEK_HARNESS as AgentRuntimeKind, "1.2.3"),
      ],
      signInReader: {
        readKey: async (kind) => kind === "deepseek_harness" ? { label: "Work", problem: null } : null,
        read: async () => ({ state: "signedOut", detail: "SECRET-DETAIL" }),
      },
      countRunningAgents: () => 0,
      installer: new UserInstalls(createProcess),
      createProcess,
    });
    handle = configureAgentRuntimeStatusService(service);
    const resolver = new AgentRuntimesResolver();

    await expect(resolver.checkAgentRuntimes()).resolves.toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const [codex, grok] = await resolver.agentRuntimes();
    expect(codex).toMatchObject({
      runtimeKind: "codex_app_server", installed: true, installedVersion: "1.0.0", checkInProgress: false,
      updates: { state: "UPDATE_AVAILABLE", latestVersion: "2.0.0", channel: null, newerChannel: null },
      accounts: [{ state: "SIGNED_OUT" }], signInRoute: "BROWSER", runningAgentCount: 0, operation: null,
      accountChangeInProgress: false,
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
    await expect(resolver.endAgentRuntimeSignIn("not-a-runtime")).rejects.toMatchObject({ extensions: { code: "AGENT_RUNTIME_UNKNOWN" } });
  });

  // autobyteus-902: the phone reads the accounts every few seconds, so a reading must not wait for a shared Key Vault.
  it("looks a runtime's key up only when the query selects it, and says whether an account change runs", async () => {
    const readKey = vi.fn(async (kind: AgentRuntimeKind) => kind === "deepseek_harness" ? { label: "Work", problem: null } : null);
    handle = configureAgentRuntimeStatusService(new AgentRuntimeStatusService({ ...accountStatusFixture(),
      strategies: [strategy(RuntimeKind.CODEX_APP_SERVER as AgentRuntimeKind, "1.0.0"), strategy(RuntimeKind.DEEPSEEK_HARNESS as AgentRuntimeKind, "1.2.3")],
      signInReader: { readKey, read: async () => ({ state: "signedIn" }) }, countRunningAgents: () => 0, installer: new UserInstalls(),
    }));
    const schema = await buildSchema({ resolvers: [AgentRuntimesResolver] });
    const ask = async (fields: string) => {
      const result = await graphql({ schema, source: `{ agentRuntimes { ${fields} } }` });
      expect(result.errors).toBeUndefined();
      return JSON.parse(JSON.stringify(result.data!.agentRuntimes)) as unknown[];
    };

    expect(await ask("runtimeKind accountChangeInProgress")).toEqual([
      { runtimeKind: "codex_app_server", accountChangeInProgress: false },
      { runtimeKind: "deepseek_harness", accountChangeInProgress: false },
    ]);
    expect(readKey).not.toHaveBeenCalled();

    expect(await ask("runtimeKind key { label problem { problem } }")).toEqual([
      { runtimeKind: "codex_app_server", key: null },
      { runtimeKind: "deepseek_harness", key: { label: "Work", problem: null } },
    ]);
    expect(readKey.mock.calls).toEqual([["codex_app_server"], ["deepseek_harness"]]);
  });

  it("answers whether the node's runtimes can open a browser on its own desktop, from the status service", async () => {
    const resolver = new AgentRuntimesResolver();
    for (const signInBrowserAvailable of [true, false]) {
      handle = configureAgentRuntimeStatusService(new AgentRuntimeStatusService({ ...accountStatusFixture(),
        strategies: [], signInReader: { readKey: async () => null, read: async () => ({ state: "signedIn" }) }, countRunningAgents: () => 0, signInBrowserAvailable,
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

  it("exposes only the skipped version and refuses Update after a failed start", async () => {
    const installer: AgentRuntimeInstaller = {
      readNewestVersion: async () => ({ version: "2.0.0", channel: null, newerChannel: null }),
      startUpdate: () => { throw new Error("not used"); },
      startSwitchChannel: () => { throw new Error("not used"); },
      startInstall: () => null,
      skippedVersionOf: (kind) => kind === RuntimeKind.CODEX_APP_SERVER ? { version: "2.0.0" } : null,
      setCopiesChangedListener: () => undefined,
    };
    handle = configureAgentRuntimeStatusService(new AgentRuntimeStatusService({ ...accountStatusFixture(),
      strategies: [strategy(RuntimeKind.CODEX_APP_SERVER as AgentRuntimeKind, "1.0.0"), strategy(RuntimeKind.CLAUDE_AGENT_SDK as AgentRuntimeKind, "1.0.0")],
      signInReader: { readKey: async () => null, read: async () => ({ state: "signedIn" }) }, countRunningAgents: () => 0, installer,
    }));
    const resolver = new AgentRuntimesResolver();
    await resolver.checkAgentRuntimes();
    const rows = await resolver.agentRuntimes();
    expect(rows[0]!.skippedVersion).toEqual({ version: "2.0.0" });
    expect(rows[1]!.skippedVersion).toBeNull();
    await expect(resolver.updateAgentRuntime("codex_app_server")).rejects.toMatchObject({
      message: "Version 2.0.0 was skipped on this node: it did not start.", extensions: { code: "AGENT_RUNTIME_VERSION_SKIPPED" },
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
    handle = composeAgentRuntimeStatus({ stopOutdatedRuns: async () => ({ workingStopped: 0, notStopped: 0 }), codexClientManager: { beginAcquire: vi.fn() } as never, nodeInstalls: null });
    const counts = Object.fromEntries(getAgentRuntimeStatusService().list().map((row) => [row.runtimeKind, row.runningAgentCount]));
    expect(counts).toEqual({ codex_app_server: 1, claude_agent_sdk: 2, antigravity_cli: 0, grok_build: 0, deepseek_harness: 0 });
  });
});
