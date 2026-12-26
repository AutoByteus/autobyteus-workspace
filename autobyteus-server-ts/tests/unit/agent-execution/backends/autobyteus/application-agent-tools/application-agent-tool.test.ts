import { describe, expect, it, vi } from "vitest";
import type { AgentContext } from "autobyteus-ts/agent/context/agent-context.js";
import { AgentTurn } from "autobyteus-ts/agent/agent-turn.js";
import { ToolPhase } from "autobyteus-ts/agent/loop/tool-phase.js";
import { ToolInvocation } from "autobyteus-ts/agent/tool-invocation.js";
import { AgentToolSearch } from "autobyteus-ts/agent/tool-search/agent-tool-search.js";
import { CALL_TOOL_NAME } from "autobyteus-ts/agent/tool-search/call-tool.js";
import type { BaseTool, ToolExecutionOptions, ToolResultExecutionMode } from "autobyteus-ts/tools/base-tool.js";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import { ToolArgumentsError } from "autobyteus-ts/tools/tool-arguments-error.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import { AgentDefinition } from "../../../../../../src/agent-definition/domain/models.js";
import { resolveApplicationAwareAgentTools } from "../../../../../../src/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool-composer.js";
import { resolveRuntimeAgentToolExposure } from "../../../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { OFF_DISCOVERY } from "../../../../../helpers/explicit-host-collaborators.js";
import { buildAgentRunMessageSenderContext } from "../../../../../../src/agent-communication/domain/agent-run-message-sender.js";
import { RuntimeKind } from "../../../../../../src/runtime-management/runtime-kind-enum.js";
import { ApplicationAgentToolCatalog } from "../../../../../../src/application-agent-tools/services/application-agent-tool-catalog.js";
import { beginApplicationAgentToolCapabilityAssembly } from "../../../../../../src/application-agent-tools/services/application-agent-tool-capability.js";
import { ApplicationAgentToolCallLifecycle } from "../../../../../../src/application-agent-tools/services/application-agent-tool-call-lifecycle.js";
import { ApplicationAgentToolGateway } from "../../../../../../src/application-agent-tools/services/application-agent-tool-gateway.js";
import { DeclaredAgentToolPayloadValidator } from "../../../../../../src/declared-agent-tools/declared-agent-tool-payload.js";
import { createDeclaredAgentToolSnapshot, readDeclaredAgentTools } from "../../../../../../src/declared-agent-tools/declared-agent-tool.js";
import { NO_EXTENSION_AGENT_KITS } from "../../../../../../src/extensions/agent-kits/extension-agent-kits.js";
import { setProcessExtensionAgentKits } from "../../../../../../src/extensions/agent-kits/extension-agent-kits-process-binding.js";
import { DeclaredAgentToolNativeSchemaProjector } from "../../../../../../src/agent-execution/backends/autobyteus/declared-agent-tool-native-schema.js";
import { ApplicationAgentTool } from "../../../../../../src/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.js";

const APPLICATION_ID = "app-a";
const RUN_ID = "run-a";
const declaration = {
  name: "validate_types",
  description: "Validate raw provider argument types.",
  inputSchema: {
    type: "object" as const,
    properties: {
      limit: { type: "integer" as const, description: "Limit." },
      ratio: { type: "number" as const, description: "Ratio." },
      enabled: { type: "boolean" as const, description: "Enabled." },
      items: {
        type: "array" as const,
        description: "Items.",
        items: { type: "string" as const, description: "Item." },
      },
      filters: {
        type: "object" as const,
        description: "Filters.",
        properties: {
          nestedLimit: { type: "integer" as const, description: "Nested limit." },
        },
        required: ["nestedLimit"],
      },
    },
    required: ["limit", "ratio", "enabled", "items", "filters"],
  },
};

const buildTool = () => {
  const catalog = new ApplicationAgentToolCatalog();
  catalog.initializeFromBundleSnapshot({
    applications: [{ id: APPLICATION_ID, agentTools: [declaration] }],
    diagnostics: [],
    refreshedAt: "2026-08-27T00:00:00.000Z",
  } as never);
  const lifecycle = new ApplicationAgentToolCallLifecycle();
  lifecycle.open(APPLICATION_ID);
  const workerInvoke = vi.fn(async (command: any) => ({
    content: [{ type: "text" as const, text: "accepted" }],
    structuredContent: { arguments: command.arguments },
  }));
  const gateway = new ApplicationAgentToolGateway({
    availability: { requireApplicationActive: vi.fn(async () => undefined) } as never,
    catalog,
    ownership: {
      requireLiveApplicationToolProducer: vi.fn(async () => ({
        applicationId: APPLICATION_ID,
        bindingId: "binding-a",
        agentRunId: RUN_ID,
        memberAddress: null,
      })),
    },
    payloadValidator: new DeclaredAgentToolPayloadValidator(),
    lifecycle,
    workerInvoker: { invoke: workerInvoke } as never,
  });
  const assembly = beginApplicationAgentToolCapabilityAssembly(catalog);
  const capability = assembly.complete(gateway);
  const executionContext = {
    applicationId: APPLICATION_ID,
    bindingId: "binding-a",
    producer: { agentRunId: RUN_ID, displayName: "Agent A" },
  };
  const routes = capability.resolveSelectedRoutes({
    executionContext,
    sender: buildAgentRunMessageSenderContext({
      senderRunId: RUN_ID,
      senderName: "Agent A",
      runtimeKind: RuntimeKind.AUTOBYTEUS,
    }),
    requestedToolNames: [declaration.name],
  });
  const route = routes.get(declaration.name)!;
  const schema = new DeclaredAgentToolNativeSchemaProjector().project(declaration.inputSchema);
  return {
    capability,
    executionContext,
    workerInvoke,
    tool: new ApplicationAgentTool(route, capability, schema),
    route,
    schema,
  };
};

/** The native adapter's answer to the gateway's refusal: a `ToolArgumentsError` whose cause is the gateway's own error. */
const rejectedAsArgumentMismatch = async (execution: Promise<unknown>): Promise<ToolArgumentsError> => {
  const error = await execution.then(() => null, (caught: unknown) => caught);
  expect(error).toBeInstanceOf(ToolArgumentsError);
  expect((error as ToolArgumentsError).cause).toMatchObject({ code: "APPLICATION_TOOL_INVALID_INPUT" });
  return error as ToolArgumentsError;
};

describe("AutoByteus ApplicationAgentTool raw preparation and common validation", () => {
  it("returns the identical raw object, binds agent id, keeps in-process mode, and executes without a second transformation", async () => {
    const { tool, workerInvoke, capability } = buildTool();
    const args = {
      limit: 3,
      ratio: 3.5,
      enabled: true,
      items: [],
      filters: { nestedLimit: 2 },
    };

    const prepared = await tool.prepareExecution({ agentId: "native-agent" } as never, args);
    expect(prepared.args).toBe(args);
    expect(prepared.resultExecutionMode).toBe("in_process");
    expect((tool as unknown as { agentId: string }).agentId).toBe("native-agent");

    await expect(tool.execute({ agentId: "native-agent" } as never, args)).resolves.toMatchObject({
      content: [{ type: "text", text: "accepted" }],
    });
    expect(workerInvoke).toHaveBeenCalledTimes(1);
    expect(workerInvoke.mock.calls[0]![0].arguments).toBe(args);
    capability.close();
  });

  it.each([
    ["integer string", { limit: "3", ratio: 3.5, enabled: true, items: [], filters: { nestedLimit: 2 } }],
    ["number string", { limit: 3, ratio: "3.5", enabled: true, items: [], filters: { nestedLimit: 2 } }],
    ["boolean alias", { limit: 3, ratio: 3.5, enabled: "yes", items: [], filters: { nestedLimit: 2 } }],
    ["empty-string array", { limit: 3, ratio: 3.5, enabled: true, items: "", filters: { nestedLimit: 2 } }],
    ["nested integer string", { limit: 3, ratio: 3.5, enabled: true, items: [], filters: { nestedLimit: "2" } }],
  ])("rejects raw %s before any worker invocation", async (_label, args) => {
    const { tool, workerInvoke, capability } = buildTool();
    const prepared = await tool.prepareExecution({ agentId: "native-agent" } as never, args as never);
    expect(prepared.args).toBe(args);

    await rejectedAsArgumentMismatch(tool.execute({ agentId: "native-agent" } as never, args as never));
    expect(workerInvoke).not.toHaveBeenCalled();
    capability.close();
  });

  it("rejects an already-aborted preparation before invoking the capability", async () => {
    const { tool, workerInvoke, capability } = buildTool();
    const controller = new AbortController();
    controller.abort();

    await expect(tool.prepareExecution(
      { agentId: "native-agent" } as never,
      {} as never,
      { signal: controller.signal },
    )).rejects.toThrow("execution aborted before start");
    expect(workerInvoke).not.toHaveBeenCalled();
    capability.close();
  });

  it("rejects an invalid result-execution mode at the application adapter boundary", async () => {
    const { capability, route, schema, workerInvoke } = buildTool();
    class InvalidModeApplicationAgentTool extends ApplicationAgentTool {
      protected override getToolResultExecutionMode(
        _context: unknown,
        _args: Record<string, unknown>,
        _options: ToolExecutionOptions,
      ): ToolResultExecutionMode {
        return "invalid" as ToolResultExecutionMode;
      }
    }
    const tool = new InvalidModeApplicationAgentTool(route, capability, schema);

    await expect(tool.prepareExecution({ agentId: "native-agent" } as never, {}))
      .rejects.toThrow("Invalid tool result execution mode");
    expect(workerInvoke).not.toHaveBeenCalled();
    capability.close();
  });
});

const FITTING_ARGS = { limit: 3, ratio: 3.5, enabled: true, items: [], filters: { nestedLimit: 2 } };

describe("AutoByteus ApplicationAgentTool in the agent's tool search (AC-001, AC-004)", () => {
  /** The agent's tools as the run's composer builds them for an application-owned run. */
  const composeAgentTools = async () => {
    const built = buildTool();
    const agentDefinition = new AgentDefinition({
      name: "Agent A",
      description: "An application agent.",
      instructions: "Use the application's tools.",
      toolNames: [declaration.name],
    });
    const resolution = resolveApplicationAwareAgentTools({
      agentDefinition,
      runtimeToolExposure: await resolveRuntimeAgentToolExposure(agentDefinition),
      senderRunId: RUN_ID,
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      applicationExecutionContext: built.executionContext as never,
      capability: built.capability,
      peerDiscovery: OFF_DISCOVERY,
      logger: { warn: vi.fn(), error: vi.fn() },
    });
    const tools: Record<string, BaseTool> = Object.fromEntries(
      resolution.actualToolNames.map((name, index) => [name, resolution.tools[index]!]),
    );
    return { ...built, tools };
  };

  it("carries its own definition: the declaration, which no registry holds", () => {
    const { tool, schema, capability } = buildTool();

    expect(defaultToolRegistry.getToolDefinition(declaration.name)).toBeUndefined();
    expect(tool.definition).toMatchObject({
      name: declaration.name,
      description: declaration.description,
      origin: ToolOrigin.LOCAL,
      category: "Application",
    });
    expect(tool.definition!.argumentSchema).toBe(schema);
    capability.close();
  });

  it("is found by the tool search by exact name and by words, with the declared schema", async () => {
    const { tools, capability } = await composeAgentTools();
    expect(Object.keys(tools)).toEqual([declaration.name]);
    const toolSearch = new AgentToolSearch(["run_bash"], [...Object.keys(tools), "run_bash"]);

    for (const query of [declaration.name, "raw provider argument types", "filters"]) {
      const [header, ...definitions] = toolSearch.search(query, tools).split("\n");
      expect(header).toMatch(/^Found 1 tool\./);
      const found = JSON.parse(definitions[0]!);
      expect(found).toMatchObject({ name: declaration.name, description: declaration.description });
      expect(found.parameters.required).toEqual(declaration.inputSchema.required);
      expect(Object.keys(found.parameters.properties)).toEqual(Object.keys(declaration.inputSchema.properties));
    }
    capability.close();
  });

  it("is in the request of an agent that lists every tool", async () => {
    const { tools, capability } = await composeAgentTools();
    const request = new AgentToolSearch(null, Object.keys(tools)).requestToolSchemas(tools, null);
    expect(request.map((schema) => (schema.function as { name: string }).name)).toEqual([declaration.name]);
    capability.close();
  });
});

describe("AutoByteus composer and a ticked extension's tools", () => {
  it("gives them to a user's run and never to an application's run (REQ-007, AC-008)", async () => {
    const extensionTool = createDeclaredAgentToolSnapshot(readDeclaredAgentTools([{
      name: "probe_say", description: "Says the words.", inputSchema: { type: "object", properties: {} },
    }])[0]!);
    setProcessExtensionAgentKits({ ...NO_EXTENSION_AGENT_KITS, toolsFor: () => [{ extensionId: "probe", tool: extensionTool }] });
    const built = buildTool();
    try {
      // A shared agent with a tick, which an application's binding runs as well as the user.
      const agentDefinition = new AgentDefinition({
        name: "Agent A", description: "A shared agent.", instructions: "Use the tools.",
        toolNames: [declaration.name], extensionIds: ["probe"],
      });
      const composed = async (run: Pick<Parameters<typeof resolveApplicationAwareAgentTools>[0], "applicationExecutionContext" | "capability">) =>
        resolveApplicationAwareAgentTools({
          agentDefinition,
          runtimeToolExposure: await resolveRuntimeAgentToolExposure(agentDefinition),
          senderRunId: RUN_ID,
          runtimeKind: RuntimeKind.AUTOBYTEUS,
          peerDiscovery: OFF_DISCOVERY,
          logger: { warn: vi.fn(), error: vi.fn() },
          ...run,
        }).actualToolNames;

      expect(await composed({})).toContain("probe_say");
      const applicationExecutionContext = built.executionContext as never;
      const ofApplication = await composed({ applicationExecutionContext, capability: built.capability });
      expect(ofApplication).toContain(declaration.name);
      expect(ofApplication).not.toContain("probe_say");
      // Also when the application offers this run no tools of its own.
      expect(await composed({ applicationExecutionContext, capability: null })).not.toContain("probe_say");
    } finally {
      built.capability.close();
      setProcessExtensionAgentKits(null);
    }
  });
});

describe("AutoByteus ApplicationAgentTool refusing arguments (AC-003, AC-007)", () => {
  it("names the validation problems in a ToolArgumentsError and keeps the gateway's error as its cause", async () => {
    const { tool, workerInvoke, capability } = buildTool();

    const { ratio: _omitted, ...withoutRatio } = FITTING_ARGS;
    const error = await rejectedAsArgumentMismatch(
      tool.execute({ agentId: "native-agent" } as never, { ...withoutRatio, limit: "3" } as never),
    );

    expect(error.message).toMatch(/^Invalid arguments for tool 'validate_types': /);
    expect(error.message).toContain("/limit must be integer");
    expect(error.message).toContain("must have required property 'ratio'");
    expect(String(error)).toBe(`Error: ${error.message}`);
    expect((error.cause as Error).message).toBe("Application tool arguments do not satisfy the declared input schema.");
    expect(workerInvoke).not.toHaveBeenCalled();
    capability.close();
  });

  it("leaves every other failure as the gateway raised it", async () => {
    const { tool, capability } = buildTool();
    capability.close();

    const error = await tool.execute({ agentId: "native-agent" } as never, FITTING_ARGS as never)
      .then(() => null, (caught: unknown) => caught);

    expect(error).not.toBeInstanceOf(ToolArgumentsError);
    expect(error).toMatchObject({ code: "APPLICATION_TOOL_UNAVAILABLE" });
  });

  describe("through the agent's tool phase", () => {
    const runThroughToolPhase = async (invocation: ToolInvocation) => {
      const { tool, capability, workerInvoke } = buildTool();
      const tools: Record<string, BaseTool> = { [declaration.name]: tool };
      const toolSearch = new AgentToolSearch(["run_bash"], [...Object.keys(tools), "run_bash"]);
      const context = {
        agentId: "native-agent",
        autoExecuteTools: true,
        config: { toolInvocationPreprocessors: [] },
        toolInstances: tools,
        toolSearch,
        getTool: (name: string) => tools[name] ?? toolSearch.getRuntimeTool(name),
      } as unknown as AgentContext;
      const [result] = await new ToolPhase().run([invocation], context, new AgentTurn("turn-1"), null);
      capability.close();
      return { result: result!, toolSearch, tools, workerInvoke };
    };
    const throughCallTool = (args: Record<string, unknown>) =>
      new ToolInvocation(declaration.name, args, "inv-1", "turn-1", undefined, { calledThrough: CALL_TOOL_NAME });

    it("answers a call_tool call with the problems and the tool's definition", async () => {
      const { result, toolSearch, tools, workerInvoke } = await runThroughToolPhase(
        throughCallTool({ ...FITTING_ARGS, limit: "3" }),
      );

      expect(result.error).toMatch(
        /^Error executing tool 'validate_types' \(ID: inv-1\): Error: Invalid arguments for tool 'validate_types': .*\/limit must be integer/,
      );
      expect(result.error!.split("\n")[1]).toBe(toolSearch.argumentsMismatchHelp(declaration.name, tools));
      expect(result.error).toContain('"name":"validate_types"');
      expect(result.error).toContain('"required":["limit","ratio","enabled","items","filters"]');
      expect(workerInvoke).not.toHaveBeenCalled();
    });

    it("answers a direct call with the problems only: its definition is already in every request", async () => {
      const { result } = await runThroughToolPhase(
        new ToolInvocation(declaration.name, { ...FITTING_ARGS, limit: "3" }, "inv-2", "turn-1"),
      );

      expect(result.error).toMatch(/^Error executing tool 'validate_types' \(ID: inv-2\): Error: Invalid arguments for tool 'validate_types': /);
      expect(result.error).not.toContain("The argument schema");
    });

    it("runs a call_tool call with fitting arguments and returns its result", async () => {
      const { result, workerInvoke } = await runThroughToolPhase(throughCallTool(FITTING_ARGS));

      expect(result.error).toBeUndefined();
      expect(result.result).toMatchObject({ content: [{ type: "text", text: "accepted" }] });
      expect(workerInvoke).toHaveBeenCalledTimes(1);
    });
  });
});
