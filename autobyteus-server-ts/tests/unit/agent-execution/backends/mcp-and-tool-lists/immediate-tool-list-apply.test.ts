import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../src/agent-execution/domain/agent-run-context.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { buildRuntimeAgentToolExposure } from "../../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { AgyAgentRunBackend } from "../../../../../src/agent-execution/backends/antigravity/backend/agy-agent-run-backend.js";
import { AutoByteusAgentRunBackend } from "../../../../../src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend.js";
import { ClaudeAgentRunBackend } from "../../../../../src/agent-execution/backends/claude/backend/claude-agent-run-backend.js";
import { createAgentToolMcpRunSessionsStub, stubAgyAgentTools } from "../../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { stubAgyCapsuleSkills } from "../../../../fixtures/run-workspace-skills-fixtures.js";
import { noAgyReopen } from "../../../../helpers/agy-program-opener-stub.js";

// The runtimes that take a new tool list from their next model call (REQ-002): AGY and Claude
// re-list over the Agent Tools GET stream once the session is replaced; native swaps its tools.

const definition = (toolNames: string[]) => ({ toolNames }) as never;

/** A configured MCP tool that the startup load registers after the run's tools were resolved (autobyteus-741). */
const DROPLET = "droplet_ssh_health_check";

/** The tools available now: the configured MCP tool only once it is registered. */
const createAvailability = () => {
  const registered = new Set<string>();
  return { register: (name: string) => registered.add(name), isAvailable: (name: string) => name !== DROPLET || registered.has(name) };
};

describe("AGY applyDefinitionTools", () => {
  const setup = () => {
    const agentTools = stubAgyAgentTools("run-agy", ["alpha"]);
    const process = { subscribe: () => () => undefined, onClose: () => () => undefined, stop: async () => undefined };
    const backend = new AgyAgentRunBackend({ runId: "run-agy", config: {
      runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, llmModelIdentifier: "gemini",
    }, runtimeContext: { conversationId: "conv-1" } } as never, process as never, noAgyReopen, { compactionDetection: false }, agentTools,
      stubAgyCapsuleSkills("run-agy"), { accountId: "default", signInRevision: 0 });
    return { backend, runSessions: agentTools.runSessions };
  };

  it("replaces the session's exposure and reports the new names; the same names are reported unchanged", async () => {
    const { backend, runSessions } = setup();
    expect(backend.getToolNames()).toEqual(["alpha"]);
    // The platform-given search_memory is in every exposure (autobyteus-496).
    expect(await backend.applyDefinitionTools(definition(["alpha", "beta"]))).toEqual({ kind: "applied", toolNames: ["alpha", "beta", "search_memory"] });
    expect(runSessions.replaceForRun).toHaveBeenCalledWith(expect.objectContaining({ runId: "run-agy" }));
    expect(backend.getToolNames()).toEqual(["alpha", "beta", "search_memory"]);
    // Every apply re-resolves through the session (autobyteus-741); the session decides whether anything changed.
    const again = await backend.applyDefinitionTools(definition(["beta", "alpha"]));
    expect(again.kind).toBe("unchanged");
    expect([...again.toolNames].sort()).toEqual(["alpha", "beta", "search_memory"]);
    expect(runSessions.replaceForRun).toHaveBeenCalledTimes(2);
  });

  it("re-resolves an unchanged definition against the tools available now (autobyteus-741 AC-001, AC-007)", async () => {
    const availability = createAvailability();
    const runSessions = createAgentToolMcpRunSessionsStub({
      enabledTools: (input) => input.runtimeExposure.requestedToolNames.filter(availability.isAvailable),
      isAvailable: availability.isAvailable,
    });
    const exposure = buildRuntimeAgentToolExposure(["alpha", DROPLET]);
    runSessions.activateForRun({ owner: { runId: "run-agy" }, sender: { senderRunId: "run-agy" } as never, runtimeExposure: exposure });
    const agentTools = { runSessions };
    const process = { subscribe: () => () => undefined, onClose: () => () => undefined, stop: async () => undefined };
    const backend = new AgyAgentRunBackend({ runId: "run-agy", config: {
      runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, llmModelIdentifier: "gemini",
    }, runtimeContext: { conversationId: "conv-1" } } as never, process as never, noAgyReopen, { compactionDetection: false }, agentTools,
      stubAgyCapsuleSkills("run-agy"), { accountId: "default", signInRevision: 0 });
    expect(backend.getToolNames()).toEqual(["alpha", "search_memory"]);

    availability.register(DROPLET);
    expect(await backend.applyDefinitionTools(definition(["alpha", DROPLET])))
      .toEqual({ kind: "applied", toolNames: ["alpha", DROPLET, "search_memory"] });
    expect(backend.getToolNames()).toEqual(["alpha", DROPLET, "search_memory"]);
    expect(await backend.applyDefinitionTools(definition(["alpha", DROPLET])))
      .toEqual({ kind: "unchanged", toolNames: ["alpha", DROPLET, "search_memory"] });
  });
});

describe("AutoByteus applyDefinitionTools", () => {
  const setup = (options: { isAvailable?: (name: string) => boolean } = {}) => {
    const toolInstances: Record<string, unknown> = { read_file: {} };
    const agent = {
      agentId: "run-native",
      context: { state: { toolInstances } },
      getCompactionRecovery: () => null,
      authorizeCompactionRetry: () => "accepted",
      // As the agent does: a tool whose name stays keeps its existing instance.
      replaceTools: vi.fn(async (tools: Array<{ name: string }>) => {
        const previous = agent.context.state.toolInstances;
        agent.context.state.toolInstances = Object.fromEntries(tools.map((tool) => [tool.name, previous[tool.name] ?? tool]));
      }),
    };
    const isAvailable = options.isAvailable ?? (() => true);
    const build = vi.fn((def: { toolNames: string[] }) => def.toolNames.filter(isAvailable).map((name) => ({ name })));
    const backend = new AutoByteusAgentRunBackend(new AgentRunContext({
      runId: "run-native", config: new AgentRunConfig({ agentDefinitionId: "def", llmModelIdentifier: "m", autoExecuteTools: false }),
      runtimeContext: null,
    }), agent as never, {
      isActive: () => true,
      removeAgent: async () => true,
      tools: {
        exposureOf: async (def: { toolNames: string[] }) => buildRuntimeAgentToolExposure(def.toolNames),
        build: build as never,
      } as never,
    });
    return { backend, agent, build };
  };

  it("gives the agent the definition's tools on every apply: the same names are unchanged and keep their instances", async () => {
    const { backend, agent, build } = setup();
    const readFile = agent.context.state.toolInstances.read_file;
    // Every apply re-resolves (autobyteus-741): the kind comes from the names before and after.
    expect(await backend.applyDefinitionTools(definition(["read_file"]))).toEqual({ kind: "unchanged", toolNames: ["read_file"] });
    expect(agent.context.state.toolInstances.read_file).toBe(readFile);

    expect(await backend.applyDefinitionTools(definition(["read_file", "send_message_to"])))
      .toEqual({ kind: "applied", toolNames: ["read_file", "send_message_to"] });
    expect(build).toHaveBeenCalledTimes(2);
    expect(agent.replaceTools).toHaveBeenCalledTimes(2);
  });

  it("re-resolves an unchanged definition against the tools available now, keeping the instances it has (autobyteus-741 AC-001, AC-007)", async () => {
    const availability = createAvailability();
    // Activated before the startup load: the configured tool was requested but not built.
    const { backend, agent } = setup({ isAvailable: availability.isAvailable });
    const readFile = agent.context.state.toolInstances.read_file;

    availability.register(DROPLET);
    expect(await backend.applyDefinitionTools(definition(["read_file", DROPLET])))
      .toEqual({ kind: "applied", toolNames: ["read_file", DROPLET] });
    expect(agent.context.state.toolInstances[DROPLET]).toEqual({ name: DROPLET });
    expect(agent.context.state.toolInstances.read_file).toBe(readFile);
    expect(await backend.applyDefinitionTools(definition(["read_file", DROPLET])))
      .toEqual({ kind: "unchanged", toolNames: ["read_file", DROPLET] });
    expect(agent.context.state.toolInstances.read_file).toBe(readFile);
  });

  it("AutoByteus native sets nothing up for an added skill: its system prompt and tools stay as they are (FU-006)", async () => {
    const { backend, agent, build } = setup();
    const prompt = "System prompt with its skill catalog.";
    (agent.context.state as Record<string, unknown>).processedSystemPrompt = prompt;
    await backend.applyDefinitionSkills({ skillNames: ["reflection"], toolNames: ["read_file"] } as never);
    expect((agent.context.state as Record<string, unknown>).processedSystemPrompt).toBe(prompt);
    expect(build).not.toHaveBeenCalled();
    expect(agent.replaceTools).not.toHaveBeenCalled();
  });
});

describe("Claude applyDefinitionTools", () => {
  const setup = (exposureNames: string[], isAvailable: (name: string) => boolean = () => true) => {
    const runtimeContext = { runtimeToolExposure: buildRuntimeAgentToolExposure(exposureNames) };
    let names = runtimeContext.runtimeToolExposure.requestedToolNames.filter(isAvailable);
    const session = {
      getAgentToolNames: vi.fn(() => names),
      applyToolExposure: vi.fn((exposure: { requestedToolNames: string[] }) => {
        runtimeContext.runtimeToolExposure = exposure as never;
        names = exposure.requestedToolNames.filter(isAvailable);
        return names;
      }),
    };
    const backend = new ClaudeAgentRunBackend({
      runId: "run-claude",
      config: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, memberExecutionContext: null },
      runtimeContext,
    } as never, session as never);
    return { backend, session, runtimeContext };
  };

  it("keeps the exposure for later process generations and replaces the Agent Tools session", async () => {
    const { backend, session, runtimeContext } = setup(["alpha"]);
    // Every apply re-resolves through the session (autobyteus-741); the kind comes from the names before and after.
    expect(await backend.applyDefinitionTools(definition(["alpha"]))).toEqual({ kind: "unchanged", toolNames: ["alpha", "search_memory"] });
    expect(session.applyToolExposure).toHaveBeenCalledOnce();
    expect(await backend.applyDefinitionTools(definition(["alpha", "beta"]))).toEqual({ kind: "applied", toolNames: ["alpha", "beta", "search_memory"] });
    expect(session.applyToolExposure).toHaveBeenCalledTimes(2);
    expect(runtimeContext.runtimeToolExposure.requestedToolNames).toEqual(["alpha", "beta", "search_memory"]);
  });

  it("re-resolves an unchanged definition against the tools available now (autobyteus-741 AC-001, AC-007)", async () => {
    const availability = createAvailability();
    const { backend } = setup(["alpha", DROPLET], availability.isAvailable);
    expect(backend.getToolNames()).toEqual(["alpha", "search_memory"]);

    availability.register(DROPLET);
    expect(await backend.applyDefinitionTools(definition(["alpha", DROPLET])))
      .toEqual({ kind: "applied", toolNames: ["alpha", DROPLET, "search_memory"] });
    expect(await backend.applyDefinitionTools(definition(["alpha", DROPLET])))
      .toEqual({ kind: "unchanged", toolNames: ["alpha", DROPLET, "search_memory"] });
  });
});
