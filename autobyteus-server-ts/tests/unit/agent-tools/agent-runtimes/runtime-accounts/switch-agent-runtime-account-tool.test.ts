/**
 * autobyteus-979: `switch_agent_runtime_account` on both hosts calls the page's own switch. The status service and the
 * accounts are real; the runtime's vendor program and the stop of runs are doubles.
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import { registerAgentRuntimesTools } from "../../../../../src/agent-tools/agent-runtimes/register-agent-runtimes-tools.js";
import {
  SWITCH_AGENT_RUNTIME_ACCOUNT_FAILED, SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION, SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME,
  SWITCH_AGENT_RUNTIME_ACCOUNT_UNAVAILABLE,
} from "../../../../../src/agent-tools/agent-runtimes/switch-agent-runtime-account-contract.js";
import { AgentToolMcpCatalog } from "../../../../../src/agent-tools/mcp/agent-tool-mcp-catalog.js";
import { buildDefaultAgentToolMcpAdapterProviders } from "../../../../../src/agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.js";
import { SwitchAgentRuntimeAccountMcpAdapterProvider } from "../../../../../src/agent-tools/mcp/providers/switch-agent-runtime-account-mcp-adapter-provider.js";
import { resolveAutoByteusAgentTools } from "../../../../../src/agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.js";
import { automaticCollaborationToolNames, buildRuntimeAgentToolExposure } from "../../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import {
  AgentRuntimeStatusService, configureAgentRuntimeStatusService,
} from "../../../../../src/runtime-management/agent-runtimes/agent-runtime-status-service.js";
import type { SignInReading } from "../../../../../src/runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import { UserInstalls } from "../../../../../src/runtime-management/agent-runtimes/user-installs.js";
import { testMemberExecutionContext } from "../../../../fixtures/current-team-run-fixtures.js";
import { ownRuntimeAccounts } from "../../../../helpers/runtime-account-fixtures.js";
import { OFF_DISCOVERY } from "../../../../helpers/explicit-host-collaborators.js";
import { CLAUDE, strategy } from "../../../runtime-management/agent-runtimes/agent-runtime-status-fixtures.js";

const CHANGED_NOTHING = " Nothing was changed.";

let own: ReturnType<typeof ownRuntimeAccounts>;
let binding: { close(): Promise<void> } | null = null;
let second: string;

beforeEach(() => {
  own = ownRuntimeAccounts();
  own.signedInAs(CLAUDE, "a@example.com");
  second = own.add(CLAUDE, "b@example.com");
});
afterEach(async () => {
  await binding?.close();
  binding = null;
  own.restore();
  vi.restoreAllMocks();
});

/** The node's status service, not checked since its start, as on a server whose page nobody opened. */
const bind = (input: { installed?: boolean; signIn?: () => Promise<SignInReading> } = {}) => {
  const restartOutdatedRuns = vi.fn(async (_kind: string, _askedBy?: string) => ({ notStopped: 1 }));
  const service = new AgentRuntimeStatusService({
    accounts: own.accounts,
    restartOutdatedRuns,
    strategies: [strategy(CLAUDE, input.installed === false ? { readVersion: async () => { throw new Error("missing"); } } : {})],
    signInReader: { read: input.signIn ?? (async () => ({ state: "signedIn" })), readKey: async () => null },
    countRunningAgents: () => 0,
    installer: new UserInstalls(),
    homeDirectory: own.home,
  });
  binding = configureAgentRuntimeStatusService(service);
  return { service, restartOutdatedRuns };
};
const inUse = () => own.accounts.list(CLAUDE).find(({ active }) => active)!.id;

/** What each host answers: the result text, or the error's text. */
const HOSTS = {
  AutoByteus: async (args: Record<string, unknown>) => {
    registerAgentRuntimesTools();
    const tool = defaultToolRegistry.createTool(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME);
    try { return { text: String(await tool.execute({}, args)), isError: false }; }
    catch (error) { return { text: (error as Error).message, isError: true }; }
  },
  "Agent Tools MCP": async (args: Record<string, unknown>) => {
    const [adapter] = new SwitchAgentRuntimeAccountMcpAdapterProvider().getAdapters();
    const answer = await adapter!.execute({ session: { sender: { senderRunId: "asking-run" } } as never, rawArguments: args });
    const { content, isError } = (answer as unknown as { result: { content: { text: string }[]; isError?: boolean } }).result;
    return { text: content[0]!.text, isError: !!isError };
  },
};

describe.each(Object.entries(HOSTS))("switch_agent_runtime_account on %s", (host, ask) => {
  it("makes the account the one in use, and answers it and the agents that could not be stopped", async () => {
    const { restartOutdatedRuns } = bind();

    const answer = await ask({ runtime: CLAUDE, account_id: second });

    expect(answer.isError, answer.text).toBe(false);
    expect(JSON.parse(answer.text)).toEqual({
      runtime: CLAUDE, accountInUse: { accountId: second, email: "b@example.com" }, agentsFailedToStop: 1,
    });
    expect(inUse()).toBe(second);
    // Over MCP the caller is passed on, to be stopped last; an AutoByteus agent runs on no account.
    expect(restartOutdatedRuns).toHaveBeenCalledExactlyOnceWith(CLAUDE, host === "AutoByteus" ? undefined : "asking-run");
  });

  it.each([
    ["an unknown runtime", { runtime: "nothing", account_id: "default" }, {}, "Unknown runtime."],
    ["an unknown account", { runtime: CLAUDE, account_id: "nobody" }, {}, "This runtime has no such account."],
    ["a signed-out account", { runtime: CLAUDE, account_id: "SECOND" },
      { signIn: async (): Promise<SignInReading> => ({ state: "signedOut", detail: "no" }) }, "This account is signed out."],
    ["a sign-in that can't be read", { runtime: CLAUDE, account_id: "SECOND" },
      { signIn: async (): Promise<SignInReading> => ({ state: "unknown", detail: "no" }) }, "sign-in could not be checked"],
    ["a runtime that is missing", { runtime: CLAUDE, account_id: "SECOND" }, { installed: false }, "not installed on this node"],
  ])("refuses %s, changing nothing (AC-006)", async (_case, args, setup, reason) => {
    const { restartOutdatedRuns } = bind(setup);

    const answer = await ask({ ...args, account_id: args.account_id === "SECOND" ? second : args.account_id });

    expect(answer.isError).toBe(true);
    expect(answer.text).toContain(reason);
    expect(answer.text.endsWith(CHANGED_NOTHING)).toBe(true);
    expect(inUse()).toBe("default");
    expect(restartOutdatedRuns).not.toHaveBeenCalled();
  });

  it("refuses while another change of the runtime's account is in progress", async () => {
    let release!: (reading: SignInReading) => void;
    const { service, restartOutdatedRuns } = bind({ signIn: () => new Promise((resolve) => { release = resolve; }) });
    const first = service.useAccount(CLAUDE, second);
    await vi.waitFor(() => expect(release).toBeDefined());

    const answer = await ask({ runtime: CLAUDE, account_id: "default" });

    expect(answer).toEqual({ isError: true, text:
      "Another account change of this runtime is in progress. Try again when it has ended. Nothing was changed." });
    release({ state: "signedIn" });
    await first;
    expect(restartOutdatedRuns).toHaveBeenCalledOnce();
  });

  it("refuses when the accounts can't be read", async () => {
    const { restartOutdatedRuns } = bind();
    fs.writeFileSync(path.join(own.root, "data", "agent-runtime-accounts", "accounts.json"), "{");

    const answer = await ask({ runtime: CLAUDE, account_id: second });

    expect(answer).toEqual({ isError: true, text: expect.stringContaining("can't read the accounts") });
    expect(restartOutdatedRuns).not.toHaveBeenCalled();
  });

  it("asks for both arguments, and says to look when a failure may have left the account changed", async () => {
    const { restartOutdatedRuns } = bind();
    expect(await ask({ runtime: CLAUDE, account_id: " " }))
      .toEqual({ isError: true, text: `runtime and account_id are both required.${CHANGED_NOTHING}` });

    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    restartOutdatedRuns.mockRejectedValueOnce(new Error("broken"));
    expect(await ask({ runtime: CLAUDE, account_id: second })).toEqual({ isError: true, text: SWITCH_AGENT_RUNTIME_ACCOUNT_FAILED });
    expect(inUse()).toBe(second);
  });

  it("says so on a server without the Agent Runtimes service", async () => {
    expect(await ask({ runtime: CLAUDE, account_id: second })).toEqual({ isError: true, text: SWITCH_AGENT_RUNTIME_ACCOUNT_UNAVAILABLE });
  });
});

describe("who has switch_agent_runtime_account (AC-007)", () => {
  const catalog = () => new AgentToolMcpCatalog({ providers: [new SwitchAgentRuntimeAccountMcpAdapterProvider()] });
  const mcpContext = (toolNames: string[]) => ({
    runtimeExposure: buildRuntimeAgentToolExposure(toolNames, null), sender: null, executionContext: {} as never, applicationAgentTools: null,
  });
  const nativeTools = (toolNames: string[]) => resolveAutoByteusAgentTools({
    peerDiscovery: OFF_DISCOVERY, agentDefinition: { name: "Agent", toolNames } as never,
    runtimeToolExposure: buildRuntimeAgentToolExposure(toolNames, null), senderRunId: "run-a", memberExecutionContext: null,
    logger: { warn: vi.fn(), error: vi.fn() },
  }).actualToolNames;

  it("only agents whose definition lists it, on every runtime; it is never added by itself", () => {
    registerAgentRuntimesTools();
    expect(automaticCollaborationToolNames(testMemberExecutionContext())).not.toContain(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME);
    expect(nativeTools([])).not.toContain(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME);
    expect(catalog().resolveConfiguredSupportedToolNames(mcpContext(["read_file"]))).toEqual([]);
    expect(nativeTools([SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME])).toEqual([SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME]);
    expect(catalog().resolveConfiguredSupportedToolNames(mcpContext([SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME])))
      .toEqual([SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME]);
  });

  it("reads the same text on every runtime, which says when it may be used", () => {
    registerAgentRuntimesTools();
    expect(buildDefaultAgentToolMcpAdapterProviders({ peerDiscovery: OFF_DISCOVERY })
      .some((provider) => provider instanceof SwitchAgentRuntimeAccountMcpAdapterProvider)).toBe(true);
    const [adapter] = new SwitchAgentRuntimeAccountMcpAdapterProvider().getAdapters();
    expect(adapter!.definition.description).toBe(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION);
    expect(defaultToolRegistry.getToolDefinition(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME)?.description)
      .toBe(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION);
    expect(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION)
      .toContain("Use it only when the user asked for this switch or agreed to it.");
    expect(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION).toContain("If your turn takes longer than one minute");
  });
});
