import { describe, it, expect } from 'vitest';
import { toolArgumentsRefusal, type ArgumentProblem } from '../../../src/tools/tool-argument-feedback.js';
import { ParameterDefinition, ParameterSchema, ParameterType } from '../../../src/utils/parameter-schema.js';

// autobyteus-88 AC-003: the one message a model reads when a tool refuses its arguments.

const parameter = (name: string, type: ParameterType, extra: Partial<ConstructorParameters<typeof ParameterDefinition>[0]> = {}) =>
  new ParameterDefinition({ name, type, description: `The ${name}.`, ...extra });

const refusal = (...problems: ArgumentProblem[]) => toolArgumentsRefusal('send_note', problems);
const message = (...lines: string[]) =>
  ['send_note was not run: its arguments do not fit.', ...lines, 'Call send_note again with corrected arguments.'].join('\n');

const typeProblem = (definition: ParameterDefinition, received: unknown): ArgumentProblem =>
  ({ kind: 'type', parameter: definition, received });

describe('toolArgumentsRefusal', () => {
  it('says the tool was not run, one line per problem, and to call it again', () => {
    expect(refusal(
      { kind: 'missing', parameter: parameter('content', ParameterType.STRING) },
      typeProblem(parameter('count', ParameterType.INTEGER), 'abc')
    )).toBe(message(
      '- content is required: a string.',
      '- count must be a whole number; you sent a string "abc".'
    ));
  });

  describe('what the parameter must be', () => {
    it.each([
      ['a string', parameter('p', ParameterType.STRING), 'a string'],
      ['a string with a pattern', parameter('p', ParameterType.STRING, { pattern: '^[a-z]+$' }), 'a string matching ^[a-z]+$'],
      ['an integer', parameter('p', ParameterType.INTEGER), 'a whole number'],
      ['a float', parameter('p', ParameterType.FLOAT), 'a number'],
      ['a boolean', parameter('p', ParameterType.BOOLEAN), 'true or false'],
      ['an enum', parameter('p', ParameterType.ENUM, { enumValues: ['a', 'b'] }), 'one of: a, b'],
      ['an object without properties', parameter('p', ParameterType.OBJECT), 'an object, for example {}']
    ])('%s', (_label, definition, expected) => {
      expect(refusal(typeProblem(definition, null))).toBe(message(`- p must be ${expected}; you sent null.`));
    });

    it('a list names its items: strings, whole numbers, numbers, true or false values, enum values, lists', () => {
      const listOf = (items: ParameterType | Record<string, unknown>) =>
        refusal(typeProblem(parameter('p', ParameterType.ARRAY, { arrayItemSchema: items }), 7));
      expect(listOf(ParameterType.STRING)).toContain('p must be a list of strings, for example ["text"];');
      expect(listOf(ParameterType.INTEGER)).toContain('p must be a list of whole numbers, for example [1];');
      expect(listOf(ParameterType.FLOAT)).toContain('p must be a list of numbers, for example [1.5];');
      expect(listOf(ParameterType.BOOLEAN)).toContain('p must be a list of true or false values, for example [true];');
      expect(listOf(ParameterType.ARRAY)).toContain('p must be a list of lists, for example [[]];');
      expect(listOf({ type: 'string', enum: ['x', 'y'] })).toContain('p must be a list of strings, each one of: x, y, for example ["x"];');
    });

    it('a list of unknown items is a list of values, with an empty example', () => {
      expect(refusal(typeProblem(parameter('p', ParameterType.ARRAY), 'x')))
        .toBe(message('- p must be a list of values, for example []; you sent a string "x". Send the list itself, not text.'));
    });

    it('a list of objects names the first three properties, and its example holds the required ones', () => {
      const items = new ParameterSchema([
        parameter('path', ParameterType.STRING, { required: true }),
        parameter('line', ParameterType.INTEGER, { required: true }),
        parameter('note', ParameterType.STRING),
        parameter('flag', ParameterType.BOOLEAN)
      ]);
      expect(refusal(typeProblem(parameter('p', ParameterType.ARRAY, { arrayItemSchema: items }), 'x')))
        .toBe(message(
          '- p must be a list of objects with path, line, note, for example [{"path": "text", "line": 1}]; ' +
          'you sent a string "x". Send the list itself, not text.'
        ));
    });

    it('a list of objects given as a JSON Schema is worded the same way', () => {
      const items = {
        type: 'object',
        properties: { index: { type: 'integer' }, flag: { type: 'boolean' } },
        required: ['index']
      };
      expect(refusal(typeProblem(parameter('p', ParameterType.ARRAY, { arrayItemSchema: items }), 3)))
        .toBe(message('- p must be a list of objects with index, flag, for example [{"index": 1}]; you sent a number.'));
    });

    it('an object names its first three properties; its example is the first one when none is required', () => {
      const settings = parameter('settings', ParameterType.OBJECT, {
        objectSchema: new ParameterSchema([
          parameter('label', ParameterType.STRING),
          parameter('retries', ParameterType.INTEGER),
          parameter('mode', ParameterType.ENUM, { enumValues: ['fast', 'slow'] }),
          parameter('extra', ParameterType.BOOLEAN)
        ])
      });
      expect(refusal(typeProblem(settings, 5)))
        .toBe(message('- settings must be an object with label, retries, mode, for example {"label": "text"}; you sent a number.'));
    });

    it('an object example holds every required property, each with an example of its own', () => {
      const settings = parameter('settings', ParameterType.OBJECT, {
        objectSchema: new ParameterSchema([
          parameter('mode', ParameterType.ENUM, { enumValues: ['fast', 'slow'], required: true }),
          parameter('limits', ParameterType.OBJECT, {
            required: true,
            objectSchema: new ParameterSchema([parameter('max', ParameterType.FLOAT, { required: true })])
          }),
          parameter('tags', ParameterType.ARRAY, { required: true, arrayItemSchema: ParameterType.STRING })
        ])
      });
      expect(refusal({ kind: 'missing', parameter: settings })).toBe(message(
        '- settings is required: an object with mode, limits, tags, ' +
        'for example {"mode": "fast", "limits": {"max": 1.5}, "tags": ["text"]}.'
      ));
    });
  });

  describe('what was sent', () => {
    const text = parameter('p', ParameterType.STRING, { pattern: '^[A-Z]+$' });

    it.each([
      ['a number', 4],
      ['true or false', false],
      ['a list', [1]],
      ['an object', { a: 1 }],
      ['null', null],
      ['null', undefined]
    ])('names %s', (expected, received) => {
      expect(refusal(typeProblem(parameter('p', ParameterType.STRING), received)))
        .toBe(message(`- p must be a string; you sent ${expected}.`));
    });

    it('shows the start of text on one line, with its quotes and line breaks written out', () => {
      expect(refusal({ kind: 'pattern', parameter: text, received: 'a "b"\nc' }))
        .toBe(message('- p must be a string matching ^[A-Z]+$; you sent a string "a \\"b\\"\\nc".'));
    });

    it('cuts long text at 60 characters and marks the cut', () => {
      const long = `${'x'.repeat(60)}tail`;
      expect(refusal({ kind: 'pattern', parameter: text, received: long }))
        .toBe(message(`- p must be a string matching ^[A-Z]+$; you sent a string "${'x'.repeat(60)}…".`));
      expect(refusal({ kind: 'pattern', parameter: text, received: 'x'.repeat(60) }))
        .toBe(message(`- p must be a string matching ^[A-Z]+$; you sent a string "${'x'.repeat(60)}".`));
    });

    it('tells a list or an object sent as text to send the list or the object itself, and no other value', () => {
      const list = parameter('files', ParameterType.ARRAY, { arrayItemSchema: ParameterType.STRING });
      const object = parameter('settings', ParameterType.OBJECT);
      expect(refusal(typeProblem(list, 'a.md'))).toContain('Send the list itself, not text.');
      expect(refusal(typeProblem(object, 'a'))).toContain('Send the object itself, not text.');
      expect(refusal(typeProblem(list, 4))).not.toContain('not text');
      expect(refusal(typeProblem(parameter('count', ParameterType.INTEGER), 'a'))).not.toContain('not text');
    });
  });

  it('says a missing list parameter is required, with its example', () => {
    expect(refusal({ kind: 'missing', parameter: parameter('files', ParameterType.ARRAY, { arrayItemSchema: ParameterType.STRING }) }))
      .toBe(message('- files is required: a list of strings, for example ["text"].'));
  });

  it('says an enum value outside the values: the values it may take', () => {
    expect(refusal({ kind: 'enum', parameter: parameter('mode', ParameterType.ENUM, { enumValues: ['fast', 'slow'] }), received: 'medium' }))
      .toBe(message('- mode must be one of: fast, slow; you sent a string "medium".'));
  });
});
