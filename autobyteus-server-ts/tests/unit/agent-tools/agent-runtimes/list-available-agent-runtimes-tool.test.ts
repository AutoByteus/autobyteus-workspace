import "reflect-metadata";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GraphQLError } from "graphql";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import {
  LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_DESCRIPTION, LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME, LIST_AVAILABLE_AGENT_RUNTIMES_UNAVAILABLE,
  listAvailableAgentRuntimesFor,
} from "../../../../src/agent-tools/agent-runtimes/list-available-agent-runtimes-contract.js";
import type { PeerDiscoveryChannel } from "../../../../src/agent-collaboration/execution/remote/peer-discovery-channel.js";
import { registerAgentRuntimesTools } from "../../../../src/agent-tools/agent-runtimes/register-agent-runtimes-tools.js";
import { ListAvailableAgentRuntimesMcpAdapterProvider } from "../../../../src/agent-tools/mcp/providers/list-available-agent-runtimes-mcp-adapter-provider.js";
import { buildDefaultAgentToolMcpAdapterProviders } from "../../../../src/agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.js";
import { AgentToolMcpCatalog } from "../../../../src/agent-tools/mcp/agent-tool-mcp-catalog.js";
import { automaticCollaborationToolNames, buildRuntimeAgentToolExposure } from "../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { resolveAutoByteusAgentTools } from "../../../../src/agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.js";
import { AvailableAgentRuntimesResolver } from "../../../../src/api/graphql/types/available-agent-runtimes.js";
import {
  configureAvailableAgentRuntimesService, type AvailableAgentRuntimesService,
} from "../../../../src/available-agent-runtimes/available-agent-runtimes-service.js";
import type { AvailableAgentRuntimesReport } from "../../../../src/available-agent-runtimes/available-agent-runtimes-report.js";
import { testMemberExecutionContext } from "../../../fixtures/current-team-run-fixtures.js";
import { OFF_DISCOVERY } from "../../../helpers/explicit-host-collaborators.js";

const REPORT: AvailableAgentRuntimesReport = {
  checkedAt: "2026-10-25T10:00:00.000Z",
  agentRuntimes: [
    { runtime: "grok_build", name: "Grok", limits: [{ name: "Billing period", remainingPercent: null, resetsAt: "2026-10-29T00:00:00.000Z" }],
      limitsNote: "Grok does not report how much of the period is used.", models: [{ id: "grok-4.7", name: "Grok 4.7", contextTokens: 256_000, exhausted: { until: "2026-10-29T00:00:00.000Z" } }] },
    { runtime: "autobyteus", name: "AutoByteus", providers: [
      { provider: "OpenAI", limits: "not reported", models: [{ id: "gpt-6", name: "GPT-6" }] },
      { provider: "DeepSeek", balance: "0.00 USD", blocked: "Out of balance", models: [{ id: "deepseek-v5", name: "DeepSeek V5", blocked: { until: null, by: "Out of balance" } }] },
    ] },
  ],
};

/** The report as the tool gives it, by the one tool result rule (autobyteus-260): a null `remainingPercent` or `until` is left out. */
const TOOL_RESULT = {
  checkedAt: "2026-10-25T10:00:00.000Z",
  agentRuntimes: [
    { runtime: "grok_build", name: "Grok", limits: [{ name: "Billing period", resetsAt: "2026-10-29T00:00:00.000Z" }],
      limitsNote: "Grok does not report how much of the period is used.", models: [{ id: "grok-4.7", name: "Grok 4.7", contextTokens: 256_000, exhausted: { until: "2026-10-29T00:00:00.000Z" } }] },
    { runtime: "autobyteus", name: "AutoByteus", providers: [
      { provider: "OpenAI", limits: "not reported", models: [{ id: "gpt-6", name: "GPT-6" }] },
      { provider: "DeepSeek", balance: "0.00 USD", blocked: "Out of balance", models: [{ id: "deepseek-v5", name: "DeepSeek V5", blocked: { by: "Out of balance" } }] },
    ] },
  ],
};

let binding: { close(): void } | null = null;
const bindService = () => {
  const read = vi.fn(async () => REPORT);
  binding = configureAvailableAgentRuntimesService({ read } as unknown as AvailableAgentRuntimesService);
  return read;
};
afterEach(() => { binding?.close(); binding = null; });

const catalog = () => new AgentToolMcpCatalog({ providers: [new ListAvailableAgentRuntimesMcpAdapterProvider(OFF_DISCOVERY)] });
const mcpContext = (toolNames: string[]) => ({
  runtimeExposure: buildRuntimeAgentToolExposure(toolNames, null), sender: null, executionContext: {} as never, applicationAgentTools: null,
});

describe("list_available_agent_runtimes", () => {
  it("is opt-in: never added automatically, exposed only to definitions that list it (AC-012)", () => {
    expect(automaticCollaborationToolNames(testMemberExecutionContext())).not.toContain(LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME);
    expect(catalog().resolveConfiguredSupportedToolNames(mcpContext(["read_file"]))).toEqual([]);
    registerAgentRuntimesTools();
    const resolved = resolveAutoByteusAgentTools({ peerDiscovery: OFF_DISCOVERY, agentDefinition: { name: "Assistant", toolNames: [] } as never,
      runtimeToolExposure: buildRuntimeAgentToolExposure([], null), senderRunId: "run-a", memberExecutionContext: null,
      logger: { warn: vi.fn(), error: vi.fn() } });
    expect(resolved.actualToolNames).not.toContain(LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME);
  });

  it("on the AutoByteus runtime: registered in the tool picker, answers the node's report as JSON by the one result rule (AC-001)", async () => {
    const read = bindService();
    registerAgentRuntimesTools();
    expect(defaultToolRegistry.getToolDefinition(LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME)?.description)
      .toBe(LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_DESCRIPTION);
    expect(LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_DESCRIPTION).toContain("blocked: {by, until}");
    expect(LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_DESCRIPTION).toMatch(/exhausted: \{until\}.*usage limit on this node.*remembered from a failed turn/);
    // No team or member context needed: a standalone agent gets it too.
    const resolved = resolveAutoByteusAgentTools({ peerDiscovery: OFF_DISCOVERY, agentDefinition: { name: "Router", toolNames: [LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME] } as never,
      runtimeToolExposure: buildRuntimeAgentToolExposure([LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME], null), senderRunId: "run-a",
      memberExecutionContext: null, logger: { warn: vi.fn(), error: vi.fn() } });
    expect(resolved.actualToolNames).toEqual([LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME]);
    const tool = resolved.tools[0] as unknown as { _execute(): Promise<string> };
    const text = await tool._execute();
    expect(text).toBe(JSON.stringify(TOOL_RESULT));
    expect(JSON.parse(text)).toEqual(TOOL_RESULT);
    expect(read).toHaveBeenCalledOnce();
  });

  it("over Agent Tools MCP (Claude, Codex, Antigravity, Grok): the same report by the same rule, when the definition lists it (AC-002)", async () => {
    bindService();
    expect(buildDefaultAgentToolMcpAdapterProviders({ peerDiscovery: OFF_DISCOVERY }).some((provider) => provider instanceof ListAvailableAgentRuntimesMcpAdapterProvider)).toBe(true);
    expect(catalog().resolveConfiguredSupportedToolNames(mcpContext([LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME])))
      .toEqual([LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME]);
    const [adapter] = new ListAvailableAgentRuntimesMcpAdapterProvider(OFF_DISCOVERY).getAdapters();
    expect(adapter!.definition.description).toBe(LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_DESCRIPTION);
    await expect(adapter!.execute({ session: {} as never, rawArguments: {} })).resolves.toEqual({ kind: "mcp_tool_result",
      result: { content: [{ type: "text", text: JSON.stringify(TOOL_RESULT) }], structuredContent: TOOL_RESULT } });
  });

  it("on a server that does not compose it: the not-available text, as the tool's error", async () => {
    registerAgentRuntimesTools();
    const tool = defaultToolRegistry.createTool(LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME) as unknown as { _execute(): Promise<string> };
    await expect(tool._execute()).rejects.toThrow(LIST_AVAILABLE_AGENT_RUNTIMES_UNAVAILABLE);
    const [adapter] = new ListAvailableAgentRuntimesMcpAdapterProvider(OFF_DISCOVERY).getAdapters();
    await expect(adapter!.execute({ session: {} as never, rawArguments: {} })).resolves.toEqual({ kind: "mcp_tool_result",
      result: { content: [{ type: "text", text: LIST_AVAILABLE_AGENT_RUNTIMES_UNAVAILABLE }], isError: true } });
  });
});

describe("GraphQL availableAgentRuntimes (AC-010)", () => {
  it("returns the service's report as it is (GraphQL keeps its nulls; only tool results follow the tool result rule)", async () => {
    bindService();
    await expect(new AvailableAgentRuntimesResolver().availableAgentRuntimes()).resolves.toEqual(REPORT);
  });

  it("refuses with a code where the service is not composed", async () => {
    const error = await new AvailableAgentRuntimesResolver().availableAgentRuntimes().catch((value: unknown) => value);
    expect(error).toBeInstanceOf(GraphQLError);
    expect((error as GraphQLError).extensions.code).toBe("AVAILABLE_AGENT_RUNTIMES_UNAVAILABLE");
  });
});

it("forwards the focused read and lists known IDs on a bad name on both transports", async () => {
  const report = { ...REPORT, agentRuntimes: [REPORT.agentRuntimes[0]] };
  binding = configureAvailableAgentRuntimesService({
    knownRuntimes: () => ["grok_build"],
    readOne: async (kind: string) => kind === "grok_build" ? { report, signedOutRuntimes: new Set() } : null,
  } as unknown as AvailableAgentRuntimesService);
  registerAgentRuntimesTools();
  const tool = defaultToolRegistry.createTool(LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME);
  const [adapter] = new ListAvailableAgentRuntimesMcpAdapterProvider(OFF_DISCOVERY).getAdapters();
  const mcp = (runtime: string) => adapter!.execute({ session: {} as never, rawArguments: { runtime } });
  const text = await tool.execute({}, { runtime: "grok_build" });
  expect(JSON.parse(String(text)).agentRuntimes).toHaveLength(1);
  await expect(mcp("grok_build")).resolves.toMatchObject({ result: { content: [{ text }] } });
  await expect(tool.execute({}, { runtime: "wrong" })).rejects.toThrow("Known runtimes: grok_build");
  await expect(mcp("wrong")).resolves.toMatchObject({ result: { isError: true, content: [{ text: expect.stringContaining("Known runtimes: grok_build") }] } });
});

describe("list_available_agent_runtimes with node (autobyteus-771 DEC-017)", () => {
  const discovery = (answer: unknown) => {
    const listAvailableAgentRuntimes = vi.fn(async () => answer);
    return { channel: { ...OFF_DISCOVERY(), listAvailableAgentRuntimes } as unknown as PeerDiscoveryChannel, listAvailableAgentRuntimes };
  };

  it("answers the peer's own report, asked through the host's discovery with the runtime", async () => {
    const { channel, listAvailableAgentRuntimes } = discovery(REPORT);
    await expect(listAvailableAgentRuntimesFor({ node: " docker ", runtime: " grok_build " }, channel)).resolves.toBe(REPORT);
    expect(listAvailableAgentRuntimes).toHaveBeenCalledWith("docker", "grok_build");
  });

  it("answers the peer's refusal in its words, and refuses an empty node or a non-string runtime before asking", async () => {
    const refused = discovery({ accepted: false, code: "PEER_UNKNOWN", message: 'There is no peer node named "dock".' });
    await expect(listAvailableAgentRuntimesFor({ node: "dock" }, refused.channel)).resolves.toBe('There is no peer node named "dock".');
    const { channel, listAvailableAgentRuntimes } = discovery(REPORT);
    await expect(listAvailableAgentRuntimesFor({ node: " " }, channel)).resolves.toBe("node must be a peer node's name from list_peer_nodes.");
    await expect(listAvailableAgentRuntimesFor({ node: "docker", runtime: 3 }, channel)).resolves.toBe("runtime must be one runtime ID.");
    expect(listAvailableAgentRuntimes).not.toHaveBeenCalled();
  });

  it("over MCP and on a host without remote collaboration: the discovery's refusal as an error result", async () => {
    const [adapter] = new ListAvailableAgentRuntimesMcpAdapterProvider(OFF_DISCOVERY).getAdapters();
    const result = await adapter!.execute({ session: {} as never, rawArguments: { node: "docker" } });
    expect(result).toMatchObject({ kind: "mcp_tool_result", result: { isError: true, content: [{ type: "text", text: expect.any(String) }] } });
  });
});
