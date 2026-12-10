import { describe, it, expect } from 'vitest';
import { BaseTool } from '../../../src/tools/base-tool.js';
import { ToolArgumentsError } from '../../../src/tools/tool-arguments-error.js';
import { ParameterSchema, ParameterDefinition, ParameterType } from '../../../src/utils/parameter-schema.js';

class RecordingTool extends BaseTool {
  public lastArgs: Record<string, unknown> | null = null;
  protected _execute(_context: unknown, args: Record<string, unknown>): Promise<Record<string, unknown>> {
    this.lastArgs = args;
    return Promise.resolve(args);
  }
  static getDescription() { return 'Recording tool'; }
  static getArgumentSchema() { return RecordingTool.schema; }

  static schema: ParameterSchema | null = null;
}

class ExternalPreparationTool extends BaseTool<unknown, Record<string, unknown>, Record<string, unknown>> {
  public executeCalls = 0;

  static schema: ParameterSchema | null = null;

  static getDescription() { return 'External preparation tool'; }
  static getArgumentSchema() { return ExternalPreparationTool.schema; }

  protected getToolResultExecutionMode(): 'external_result' {
    return 'external_result';
  }

  protected _execute(_context: unknown, args: Record<string, unknown>): Promise<Record<string, unknown>> {
    this.executeCalls += 1;
    return Promise.resolve(args);
  }
}

class FailingModeTool extends ExternalPreparationTool {
  static getDescription() { return 'Failing mode tool'; }

  protected getToolResultExecutionMode(): 'external_result' {
    throw new Error('mode unavailable');
  }
}

describe('BaseTool', () => {
  it('test_set_agent_id_validates', () => {
    const tool = new RecordingTool();
    tool.setAgentId('agent-1');
    expect((tool as any).agentId).toBe('agent-1');

    tool.setAgentId('');
    expect((tool as any).agentId).toBe('agent-1');

    tool.setAgentId(null as any);
    expect((tool as any).agentId).toBe('agent-1');
  });

  it('test_execute_coerces_and_sets_agent_id', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'count',
      type: ParameterType.INTEGER,
      description: 'Count',
      required: true
    }));
    schema.addParameter(new ParameterDefinition({
      name: 'ratio',
      type: ParameterType.FLOAT,
      description: 'Ratio',
      required: false
    }));
    schema.addParameter(new ParameterDefinition({
      name: 'enabled',
      type: ParameterType.BOOLEAN,
      description: 'Enabled',
      required: false
    }));
    schema.addParameter(new ParameterDefinition({
      name: 'items',
      type: ParameterType.ARRAY,
      description: 'Items',
      required: false,
      arrayItemSchema: {
        type: 'object',
        properties: {
          index: { type: 'integer', description: 'Index' },
          flag: { type: 'boolean', description: 'Flag' }
        },
        required: ['index']
      }
    }));

    RecordingTool.schema = schema;
    const tool = new RecordingTool();

    const result = await tool.execute(
      { agentId: 'agent-123' },
      {
        count: '12',
        ratio: '3.5',
        enabled: 'yes',
        items: [{ index: '4', flag: 'false' }]
      }
    );

    expect((tool as any).agentId).toBe('agent-123');
    expect(result).toEqual({
      count: 12,
      ratio: 3.5,
      enabled: true,
      items: [{ index: 4, flag: false }]
    });
  });

  it('test_execute_missing_required_raises', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'count',
      type: ParameterType.INTEGER,
      description: 'Count',
      required: true
    }));
    RecordingTool.schema = schema;
    const tool = new RecordingTool();

    await expect(tool.execute({ agentId: 'agent-1' }, {})).rejects.toThrow(
      'RecordingTool was not run: its arguments do not fit.'
    );
  });

  it('test_execute_invalid_type_raises', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'count',
      type: ParameterType.INTEGER,
      description: 'Count',
      required: true
    }));
    RecordingTool.schema = schema;
    const tool = new RecordingTool();

    await expect(tool.execute({ agentId: 'agent-1' }, { count: 'not-a-number' })).rejects.toThrow(
      'RecordingTool was not run: its arguments do not fit.'
    );
  });

  it('marks an argument mismatch with ToolArgumentsError and keeps the text a model reads (AC-003)', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'count',
      type: ParameterType.INTEGER,
      description: 'Count',
      required: true
    }));
    RecordingTool.schema = schema;

    const error = await new RecordingTool().execute({ agentId: 'agent-1' }, {}).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ToolArgumentsError);
    expect(String(error)).toBe(
      'Error: RecordingTool was not run: its arguments do not fit.\n' +
      '- count is required: a whole number.\n' +
      'Call RecordingTool again with corrected arguments.'
    );
  });

  it('test_execute_allows_args_without_schema', async () => {
    RecordingTool.schema = null;
    const tool = new RecordingTool();
    const result = await tool.execute({ agentId: 'agent-1' }, { message: 'hello' });
    expect(result).toEqual({ message: 'hello' });
  });

  it('test_array_empty_string_coerces_to_empty_list', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'items',
      type: ParameterType.ARRAY,
      description: 'Items',
      required: false,
      arrayItemSchema: ParameterType.STRING
    }));
    RecordingTool.schema = schema;
    const tool = new RecordingTool();

    const result = await tool.execute({ agentId: 'agent-1' }, { items: '' });
    expect(result).toEqual({ items: [] });
  });

  it('test_prepare_execution_coerces_validates_and_does_not_execute', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'count',
      type: ParameterType.INTEGER,
      description: 'Count',
      required: true
    }));
    ExternalPreparationTool.schema = schema;
    const tool = new ExternalPreparationTool();

    const preparation = await tool.prepareExecution({ agentId: 'agent-1' }, { count: '9' });

    expect(preparation).toEqual({
      toolName: 'ExternalPreparationTool',
      args: { count: 9 },
      resultExecutionMode: 'external_result'
    });
    expect((tool as any).agentId).toBe('agent-1');
    expect(tool.executeCalls).toBe(0);
  });

  it('test_prepare_execution_preserves_validation_errors_and_mode_errors', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'count',
      type: ParameterType.INTEGER,
      description: 'Count',
      required: true
    }));
    ExternalPreparationTool.schema = schema;
    const tool = new ExternalPreparationTool();

    await expect(tool.prepareExecution({ agentId: 'agent-1' }, {})).rejects.toThrow(
      'ExternalPreparationTool was not run: its arguments do not fit.'
    );
    expect(tool.executeCalls).toBe(0);

    const failingModeTool = new FailingModeTool();
    await expect(failingModeTool.prepareExecution({ agentId: 'agent-1' }, { count: '1' })).rejects.toThrow(
      'mode unavailable'
    );
    expect(failingModeTool.executeCalls).toBe(0);
  });
});

// autobyteus-88: a model that writes an array or object argument as JSON text (observed through
// `call_tool`, whose `arguments` carries no per-tool schema) has that text accepted as the value.
describe('BaseTool JSON text for array and object arguments', () => {
  // The recorded `send_message_to` argument of the Product designer's call `toolu_01SZzB2Yn61iamxUqjZ87xpM`.
  const recordedReferenceFiles =
    '["/home/autobyteus/workspace/autobyteus-web-prototype-worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/product-ticket.md"]';

  const sendMessageSchema = (): ParameterSchema => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'content',
      type: ParameterType.STRING,
      description: 'Content',
      required: true
    }));
    schema.addParameter(new ParameterDefinition({
      name: 'reference_files',
      type: ParameterType.ARRAY,
      description: 'Reference files',
      required: false,
      arrayItemSchema: ParameterType.STRING
    }));
    return schema;
  };

  const settingsSchema = (): ParameterSchema => {
    const options = new ParameterSchema();
    options.addParameter(new ParameterDefinition({
      name: 'retries',
      type: ParameterType.INTEGER,
      description: 'Retries',
      required: false
    }));
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'settings',
      type: ParameterType.OBJECT,
      description: 'Settings',
      required: false,
      objectSchema: new ParameterSchema([
        new ParameterDefinition({ name: 'label', type: ParameterType.STRING, description: 'Label', required: false }),
        new ParameterDefinition({
          name: 'options',
          type: ParameterType.OBJECT,
          description: 'Options',
          required: false,
          objectSchema: options
        })
      ])
    }));
    return schema;
  };

  const refusalOf = async (schema: ParameterSchema, args: Record<string, unknown>): Promise<unknown> => {
    RecordingTool.schema = schema;
    return new RecordingTool().execute({ agentId: 'agent-1' }, args).then(
      () => undefined,
      (caught: unknown) => caught
    );
  };

  it('accepts the recorded reference_files JSON text as that array (AC-001)', async () => {
    RecordingTool.schema = sendMessageSchema();

    const result = await new RecordingTool().execute(
      { agentId: 'agent-1' },
      { content: 'see the file', reference_files: recordedReferenceFiles }
    );

    expect(result).toEqual({ content: 'see the file', reference_files: JSON.parse(recordedReferenceFiles) });
    expect(Array.isArray((result as Record<string, unknown>).reference_files)).toBe(true);
  });

  it('accepts array JSON text with surrounding whitespace and an empty array (AC-001)', async () => {
    RecordingTool.schema = sendMessageSchema();
    const tool = new RecordingTool();

    await expect(
      tool.execute({ agentId: 'agent-1' }, { content: 'x', reference_files: '\n  ["/a.md", "/b.md"]\n' })
    ).resolves.toEqual({ content: 'x', reference_files: ['/a.md', '/b.md'] });
    await expect(
      tool.execute({ agentId: 'agent-1' }, { content: 'x', reference_files: '[]' })
    ).resolves.toEqual({ content: 'x', reference_files: [] });
  });

  it('accepts object JSON text and coerces the parsed value like a real object (AC-002)', async () => {
    RecordingTool.schema = settingsSchema();

    const result = await new RecordingTool().execute(
      { agentId: 'agent-1' },
      { settings: '{"label":"a","options":{"retries":"3"}}' }
    );

    expect(result).toEqual({ settings: { label: 'a', options: { retries: 3 } } });
  });

  it('accepts a nested object property written as JSON text (AC-002)', async () => {
    RecordingTool.schema = settingsSchema();

    const result = await new RecordingTool().execute(
      { agentId: 'agent-1' },
      { settings: { label: 'a', options: '{"retries":"4"}' } }
    );

    expect(result).toEqual({ settings: { label: 'a', options: { retries: 4 } } });
  });

  it('coerces the items of an array given as JSON text like the items of a real array (AC-002)', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({
      name: 'items',
      type: ParameterType.ARRAY,
      description: 'Items',
      required: false,
      arrayItemSchema: {
        type: 'object',
        properties: { index: { type: 'integer', description: 'Index' }, flag: { type: 'boolean', description: 'Flag' } },
        required: ['index']
      }
    }));
    RecordingTool.schema = schema;

    const result = await new RecordingTool().execute(
      { agentId: 'agent-1' },
      { items: '[{"index":"4","flag":"false"}]' }
    );

    expect(result).toEqual({ items: [{ index: 4, flag: false }] });
  });

  const refusalText = (...lines: string[]) => [
    'Error: RecordingTool was not run: its arguments do not fit.',
    ...lines,
    'Call RecordingTool again with corrected arguments.'
  ].join('\n');

  it.each([
    ['text that is not JSON', 'not json', 'not json'],
    ['JSON text of an object', '{}', '{}'],
    ['JSON text of a string', '"a.md"', '\\"a.md\\"'],
    ['a single path', 'a.md', 'a.md']
  ])('leaves %s for a list as text and refuses it, saying to send the list itself (AC-003)', async (_label, text, shown) => {
    const error = await refusalOf(sendMessageSchema(), { content: 'x', reference_files: text });

    expect(error).toBeInstanceOf(ToolArgumentsError);
    expect(String(error)).toBe(refusalText(
      `- reference_files must be a list of strings, for example ["text"]; you sent a string "${shown}". Send the list itself, not text.`
    ));
  });

  it('leaves JSON text of an array for an object as text and refuses it, saying to send the object itself (AC-003)', async () => {
    const error = await refusalOf(settingsSchema(), { settings: '[1]' });

    expect(error).toBeInstanceOf(ToolArgumentsError);
    expect(String(error)).toBe(refusalText(
      '- settings must be an object with label, options, for example {"label": "text"}; you sent a string "[1]". Send the object itself, not text.'
    ));
  });

  it('says what kind of value arrived when it is not text (AC-003)', async () => {
    expect(String(await refusalOf(sendMessageSchema(), { content: 'x', reference_files: 7 }))).toBe(refusalText(
      '- reference_files must be a list of strings, for example ["text"]; you sent a number.'
    ));
    expect(String(await refusalOf(sendMessageSchema(), { content: 'x', reference_files: { a: 1 } }))).toBe(refusalText(
      '- reference_files must be a list of strings, for example ["text"]; you sent an object.'
    ));
    expect(String(await refusalOf(settingsSchema(), { settings: ['a'] }))).toBe(refusalText(
      '- settings must be an object with label, options, for example {"label": "text"}; you sent a list.'
    ));
  });

  it('leaves every other argument as before (AC-004)', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({ name: 'text', type: ParameterType.STRING, description: 'Text', required: false }));
    schema.addParameter(new ParameterDefinition({ name: 'count', type: ParameterType.INTEGER, description: 'Count', required: false }));
    schema.addParameter(new ParameterDefinition({ name: 'ratio', type: ParameterType.FLOAT, description: 'Ratio', required: false }));
    schema.addParameter(new ParameterDefinition({ name: 'enabled', type: ParameterType.BOOLEAN, description: 'Enabled', required: false }));
    schema.addParameter(new ParameterDefinition({
      name: 'mode',
      type: ParameterType.ENUM,
      description: 'Mode',
      required: false,
      enumValues: ['fast', 'slow']
    }));
    schema.addParameter(new ParameterDefinition({
      name: 'files',
      type: ParameterType.ARRAY,
      description: 'Files',
      required: false,
      arrayItemSchema: ParameterType.STRING
    }));
    schema.addParameter(new ParameterDefinition({
      name: 'meta',
      type: ParameterType.OBJECT,
      description: 'Meta',
      required: false,
      objectSchema: new ParameterSchema([
        new ParameterDefinition({ name: 'n', type: ParameterType.INTEGER, description: 'N', required: false })
      ])
    }));
    RecordingTool.schema = schema;
    const tool = new RecordingTool();

    // A string parameter keeps JSON-looking text as text.
    await expect(tool.execute({ agentId: 'agent-1' }, { text: '[1,2]' })).resolves.toEqual({ text: '[1,2]' });
    await expect(tool.execute({ agentId: 'agent-1' }, { text: '{"a":1}' })).resolves.toEqual({ text: '{"a":1}' });
    // Text coerced for integer, float and boolean as before.
    await expect(
      tool.execute({ agentId: 'agent-1' }, { count: '12', ratio: '3.5', enabled: 'no', mode: 'fast' })
    ).resolves.toEqual({ count: 12, ratio: 3.5, enabled: false, mode: 'fast' });
    // A real array and a real object, and the empty text for an array, as before.
    await expect(
      tool.execute({ agentId: 'agent-1' }, { files: ['/a.md'], meta: { n: '5' } })
    ).resolves.toEqual({ files: ['/a.md'], meta: { n: 5 } });
    await expect(tool.execute({ agentId: 'agent-1' }, { files: '' })).resolves.toEqual({ files: [] });
    // A refusal that is not about an array or object is still a refusal.
    expect(await refusalOf(schema, { count: 'many' })).toBeInstanceOf(ToolArgumentsError);
  });

  it('words every refusal the same way, not only those for arrays and objects (AC-003)', async () => {
    const schema = new ParameterSchema();
    schema.addParameter(new ParameterDefinition({ name: 'count', type: ParameterType.INTEGER, description: 'Count', required: false }));

    expect(String(await refusalOf(schema, { count: 'many' }))).toBe(refusalText(
      '- count must be a whole number; you sent a string "many".'
    ));
  });
});
