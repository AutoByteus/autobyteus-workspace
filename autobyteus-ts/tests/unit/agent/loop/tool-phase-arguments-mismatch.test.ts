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
import { ParameterDefinition, ParameterSchema, ParameterType } from '../../../../src/utils/parameter-schema.js';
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
      "create_task was not run: its arguments do not fit.\n- title is required: a string.\n" +
      "Call create_task again with corrected arguments.\n" + helpOf('create_task', context),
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

  it('answers a listed tool called directly with the tool\'s refusal alone and no schema line', async () => {
    const context = buildAgent({});
    const result = await run(context, new ToolInvocation('write_file', { path: 'a.txt' }, 'inv-9', 'turn-1'));
    expect(result.error).toBe(
      'write_file was not run: its arguments do not fit.\n- content is required: a string.\n' +
      'Call write_file again with corrected arguments.',
    );
  });

  it('answers a searchable tool called directly with the tool\'s refusal alone and no schema line', async () => {
    const context = buildAgent({});
    const result = await run(context, new ToolInvocation('create_task', {}, 'inv-8', 'turn-1'));
    expect(result.error).not.toContain('The argument schema');
    expect(result.error).toBe(
      'create_task was not run: its arguments do not fit.\n- project_id is required: a string.\n' +
      '- title is required: a string.\nCall create_task again with corrected arguments.',
    );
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
      'search_tools was not run: its arguments do not fit.\n- query is required: a string.\n' +
      'Call search_tools again with corrected arguments.',
    );
  });
});

/** A tool with one parameter of each kind that can be refused; `ran` shows whether its execution started. */
class SendNoteTool extends BaseTool {
  public ran = false;
  static getName(): string { return 'send_note'; }
  static getDescription(): string { return 'Send a note.'; }
  static getArgumentSchema(): ParameterSchema {
    const parameter = (name: string, type: ParameterType, extra: Partial<ConstructorParameters<typeof ParameterDefinition>[0]> = {}) =>
      new ParameterDefinition({ name, type, description: `The ${name}.`, ...extra });
    return new ParameterSchema([
      parameter('content', ParameterType.STRING, { required: true }),
      parameter('reference_files', ParameterType.ARRAY, { arrayItemSchema: ParameterType.STRING }),
      parameter('settings', ParameterType.OBJECT, {
        objectSchema: new ParameterSchema([
          parameter('label', ParameterType.STRING),
          parameter('retries', ParameterType.INTEGER),
        ]),
      }),
      parameter('mode', ParameterType.ENUM, { enumValues: ['fast', 'slow'] }),
      parameter('count', ParameterType.INTEGER),
      parameter('code', ParameterType.STRING, { pattern: '^[A-Z]+$' }),
    ]);
  }
  protected async _execute(): Promise<string> {
    this.ran = true;
    return 'sent';
  }
}

const refusal = (...lines: string[]) =>
  ['send_note was not run: its arguments do not fit.', ...lines, 'Call send_note again with corrected arguments.'].join('\n');

describe('ToolPhase: a tool that refuses its arguments answers with one plain message (autobyteus-88 AC-003)', () => {
  const callNote = async (args: Record<string, unknown>, notifier: unknown = null) => {
    const tool = new SendNoteTool();
    const context = buildAgent({ send_note: tool });
    const result = (await new ToolPhase().run(
      [new ToolInvocation('send_note', args, 'inv-1', 'turn-1')], context, new AgentTurn('turn-1'), notifier as never,
    ))[0]!;
    return { tool, result };
  };

  it.each([
    ['text that is not JSON for a list', { reference_files: 'a.md' },
      '- reference_files must be a list of strings, for example ["text"]; you sent a string "a.md". Send the list itself, not text.'],
    ['JSON text of an object for a list', { reference_files: '{}' },
      '- reference_files must be a list of strings, for example ["text"]; you sent a string "{}". Send the list itself, not text.'],
    ['JSON text of an array for an object', { settings: '[1]' },
      '- settings must be an object with label, retries, for example {"label": "text"}; you sent a string "[1]". Send the object itself, not text.'],
    ['a number for a list', { reference_files: 7 }, '- reference_files must be a list of strings, for example ["text"]; you sent a number.'],
    ['a value outside an enum', { mode: 'medium' }, '- mode must be one of: fast, slow; you sent a string "medium".'],
    ['text for an integer', { count: 'abc' }, '- count must be a whole number; you sent a string "abc".'],
    ['a string that does not match its pattern', { code: 'abc' }, '- code must be a string matching ^[A-Z]+$; you sent a string "abc".'],
  ])('refuses %s: the tool is not run, and the model reads the exact message', async (_label, bad, line) => {
    const { tool, result } = await callNote({ content: 'hello', ...bad });

    expect(result.error).toBe(refusal(line));
    expect(result.error).not.toContain('Error preparing tool');
    expect(result.result).toBeNull();
    expect(tool.ran).toBe(false);
  });

  it('names a missing required parameter', async () => {
    const { tool, result } = await callNote({});

    expect(result.error).toBe(refusal('- content is required: a string.'));
    expect(tool.ran).toBe(false);
  });

  it('gives one line per problem, the missing parameters first', async () => {
    const { result } = await callNote({ count: 'abc', reference_files: '["/a.md"' });

    expect(result.error).toBe(refusal(
      '- content is required: a string.',
      '- count must be a whole number; you sent a string "abc".',
      '- reference_files must be a list of strings, for example ["text"]; you sent a string "[\\"/a.md\\"". Send the list itself, not text.',
    ));
  });

  it('runs the tool with the list when the text is the list itself', async () => {
    const { tool, result } = await callNote({ content: 'hello', reference_files: '["/a.md"]' });

    expect(result.error).toBeUndefined();
    expect(result.result).toBe('sent');
    expect(tool.ran).toBe(true);
  });

  it('keeps the full text, with its prefix, in the tool log and the diagnostic event', async () => {
    const logs: Array<Record<string, unknown>> = [];
    const diagnostics: Array<Record<string, unknown>> = [];
    const notifier = new Proxy({}, {
      get: (_target, property) => {
        if (property === 'then' || typeof property === 'symbol') return undefined;
        if (property === 'notifyAgentDataToolLog') return (entry: Record<string, unknown>) => logs.push(entry);
        if (property === 'notifyAgentErrorOutputGeneration') return (entry: Record<string, unknown>) => diagnostics.push(entry);
        return () => undefined;
      },
    });

    const { result } = await callNote({ count: 'abc' }, notifier);

    const full = `Error preparing tool 'send_note' (ID: inv-1): Error: ${result.error}`;
    expect(String(logs.find((entry) => String(entry.log_entry).startsWith('[TOOL_PREPARE_EXCEPTION]'))?.log_entry)).toContain(full);
    expect(diagnostics.map((entry) => entry.message)).toEqual([full]);
  });
});
