import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AgentContext } from '../../../../src/agent/context/agent-context.js';
import { AgentTurn } from '../../../../src/agent/agent-turn.js';
import { ToolPhase } from '../../../../src/agent/loop/tool-phase.js';
import { ToolInvocation } from '../../../../src/agent/tool-invocation.js';
import { AgentToolSearch } from '../../../../src/agent/tool-search/agent-tool-search.js';
import { CALL_TOOL_NAME } from '../../../../src/agent/tool-search/call-tool.js';
import { BaseTool, type ToolExecutionPreparation } from '../../../../src/tools/base-tool.js';
import { defaultToolRegistry } from '../../../../src/tools/registry/tool-registry.js';
import type { ToolDefinition } from '../../../../src/tools/registry/tool-definition.js';
import { ToolArgumentsError } from '../../../../src/tools/tool-arguments-error.js';
import { BASE_TOOL_NAMES, PM_TOOLS, perRunTool, registerTestTool } from '../../../helpers/tool-search-test-tools.js';

/** The agent's tools: base tools, registered searchable tools made from the registry, and per-run tools. */
const buildAgent = (perRun: Record<string, BaseTool>) => {
  const toolInstances: Record<string, BaseTool> = {
    ...Object.fromEntries(PM_TOOLS.map((tool) => [tool.name, defaultToolRegistry.createTool(tool.name)])),
    ...perRun,
  };
  const toolSearch = new AgentToolSearch(BASE_TOOL_NAMES, Object.keys(toolInstances));
  const context = {
    agentId: 'agent',
    autoExecuteTools: true,
    config: { toolInvocationPreprocessors: [] },
    toolInstances,
    toolSearch,
    getTool: (name: string) => toolInstances[name] ?? toolSearch.getRuntimeTool(name),
  } as unknown as AgentContext;
  return context;
};

/** Like an application tool: it skips `BaseTool`'s argument check and refuses in its own execution. */
const executionRefusingTool = (name: string, refuse: () => never): BaseTool => {
  const tool = perRunTool({ name, description: 'Submit the profile of a product.', parameters: ['productName'] });
  tool.prepareExecution = async (_context: unknown, args: Record<string, unknown> = {}): Promise<ToolExecutionPreparation> =>
    ({ toolName: name, args, resultExecutionMode: 'in_process' });
  (tool as unknown as { _execute: () => never })._execute = refuse;
  return tool;
};

const run = async (context: AgentContext, invocation: ToolInvocation) =>
  (await new ToolPhase().run([invocation], context, new AgentTurn('turn-1'), null))[0]!;

const throughCallTool = (name: string, args: Record<string, unknown>, id: string) =>
  new ToolInvocation(name, args, id, 'turn-1', undefined, { calledThrough: CALL_TOOL_NAME });

const helpOf = (name: string, context: AgentContext) =>
  context.toolSearch.argumentsMismatchHelp(name, context.toolInstances)!;

let registrySnapshot: Map<string, ToolDefinition>;
beforeEach(() => {
  registrySnapshot = defaultToolRegistry.snapshot();
  PM_TOOLS.forEach(registerTestTool);
});
afterEach(() => {
  defaultToolRegistry.restore(registrySnapshot);
});

describe('ToolPhase: a call_tool call whose arguments do not fit (AC-003, DS-002)', () => {
  it('names the problems and carries the definition of a registered searchable tool (rejected in prepare)', async () => {
    const context = buildAgent({});

    const result = await run(context, throughCallTool('create_task', { project_id: 'p1' }, 'inv-77'));

    expect(result.error).toBe(
      "Error preparing tool 'create_task' (ID: inv-77): Error: Invalid arguments for tool 'create_task': " +
      "Required parameter 'title' is missing.\n" + helpOf('create_task', context),
    );
    expect(result.error).toContain('"name":"create_task"');
    expect(result.error).toContain('Call it again through call_tool with arguments that match it.');
  });

  it('carries the definition of a per-run tool that refuses its arguments in its own execution', async () => {
    const submit = executionRefusingTool('submit_profile', () => {
      throw new ToolArgumentsError("Invalid arguments for tool 'submit_profile': data must have required property 'productName'");
    });
    const context = buildAgent({ submit_profile: submit });

    const result = await run(context, throughCallTool('submit_profile', {}, 'inv-3557'));

    expect(result.error).toBe(
      "Error executing tool 'submit_profile' (ID: inv-3557): Error: Invalid arguments for tool 'submit_profile': " +
      "data must have required property 'productName'\n" + helpOf('submit_profile', context),
    );
    expect(result.error).toContain('"parameters":{"type":"object","properties":{"productName"');
  });

  it('carries only that one tool\'s definition, never the whole tool set (QR-002)', async () => {
    const context = buildAgent({});
    const result = await run(context, throughCallTool('create_task', {}, 'inv-1'));
    expect(result.error!.match(/"name":"/g)).toHaveLength(1);
    expect(result.error).not.toContain('update_task');
  });

  it('answers a listed tool called directly with today\'s text and no schema line', async () => {
    const context = buildAgent({});
    const result = await run(context, new ToolInvocation('write_file', { path: 'a.txt' }, 'inv-9', 'turn-1'));
    expect(result.error).toBe(
      "Error preparing tool 'write_file' (ID: inv-9): Error: Invalid arguments for tool 'write_file': Required parameter 'content' is missing.",
    );
  });

  it('answers a searchable tool called directly with today\'s text and no schema line', async () => {
    const context = buildAgent({});
    const result = await run(context, new ToolInvocation('create_task', {}, 'inv-8', 'turn-1'));
    expect(result.error).not.toContain('The argument schema');
    expect(result.error).toMatch(/^Error preparing tool 'create_task' \(ID: inv-8\): Error: Invalid arguments for tool 'create_task'/);
  });

  it('adds no schema line for a failure that is not an argument mismatch', async () => {
    const failing = executionRefusingTool('submit_profile', () => { throw new Error('Application is not running.'); });
    const context = buildAgent({ submit_profile: failing });

    const result = await run(context, throughCallTool('submit_profile', { productName: 'x' }, 'inv-5'));

    expect(result.error).toBe("Error executing tool 'submit_profile' (ID: inv-5): Error: Application is not running.");
  });

  it('runs a fitting call through call_tool and returns its result as before', async () => {
    const ok = perRunTool({ name: 'submit_profile', description: 'Submit the profile.', parameters: ['productName'], run: () => 'saved' });
    const context = buildAgent({ submit_profile: ok });

    const result = await run(context, throughCallTool('submit_profile', { productName: 'x' }, 'inv-6'));

    expect(result.error).toBeUndefined();
    expect(result.result).toBe('saved');
  });

  it('adds no schema line when the tool the model named is not one the agent has to describe (search_tools)', async () => {
    const context = buildAgent({});

    const result = await run(context, throughCallTool('search_tools', {}, 'inv-4'));

    expect(result.error).toBe(
      "Error preparing tool 'search_tools' (ID: inv-4): Error: Invalid arguments for tool 'search_tools': Required parameter 'query' is missing.",
    );
  });
});
