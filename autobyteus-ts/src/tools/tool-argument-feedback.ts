import {
  ParameterDefinition,
  ParameterSchema,
  ParameterType,
  parameterTypeOfJsonType
} from '../utils/parameter-schema.js';

/**
 * What the model reads when a tool refuses its arguments: the tool was not run, one plain line per
 * problem (what the parameter must be, a correct JSON example for a list or an object, what was
 * sent), and to call the tool again. This file owns that wording for every native tool; `BaseTool`
 * finds the problems and does not word them.
 */

export type ArgumentProblem =
  | { kind: 'missing'; parameter: ParameterDefinition }
  | { kind: 'type' | 'enum' | 'pattern'; parameter: ParameterDefinition; received: unknown };

/** What a parameter, a list item or a JSON Schema property must be, in the terms the wording needs. */
type Shape = {
  type: ParameterType;
  enumValues?: string[];
  pattern?: string;
  items?: Shape;
  properties?: Array<{ name: string; required: boolean; shape: Shape }>;
};

const MAX_NAMED_PROPERTIES = 3;
const MAX_PREVIEW_LENGTH = 60;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const shapeOfSchema = (schema: ParameterSchema): NonNullable<Shape['properties']> =>
  schema.parameters.map((parameter) => ({ name: parameter.name, required: parameter.required, shape: shapeOfParameter(parameter) }));

const shapeOfJsonSchema = (schema: Record<string, unknown>): Shape => {
  if (Array.isArray(schema.enum) && schema.enum.length > 0) {
    return { type: ParameterType.ENUM, enumValues: schema.enum.map(String) };
  }
  const type = parameterTypeOfJsonType(String(schema.type ?? 'string'));
  const shape: Shape = { type };
  if (type === ParameterType.ARRAY && isRecord(schema.items)) {
    shape.items = shapeOfJsonSchema(schema.items);
  }
  if (type === ParameterType.OBJECT && isRecord(schema.properties)) {
    const required = Array.isArray(schema.required) ? schema.required : [];
    shape.properties = Object.entries(schema.properties).map(([name, property]) => ({
      name,
      required: required.includes(name),
      shape: shapeOfJsonSchema(isRecord(property) ? property : {})
    }));
  }
  return shape;
};

const shapeOfItems = (items: ParameterDefinition['arrayItemSchema']): Shape | undefined => {
  if (items === undefined || items === null) return undefined;
  if (items instanceof ParameterSchema) return { type: ParameterType.OBJECT, properties: shapeOfSchema(items) };
  if (typeof items === 'string') return { type: items };
  return shapeOfJsonSchema(items);
};

function shapeOfParameter(parameter: ParameterDefinition): Shape {
  return {
    type: parameter.type,
    enumValues: parameter.enumValues,
    pattern: parameter.pattern,
    items: parameter.type === ParameterType.ARRAY ? shapeOfItems(parameter.arrayItemSchema) : undefined,
    properties: parameter.type === ParameterType.OBJECT && parameter.objectSchema
      ? shapeOfSchema(parameter.objectSchema)
      : undefined
  };
}

const propertyNames = (shape: Shape): string => (shape.properties ?? [])
  .slice(0, MAX_NAMED_PROPERTIES)
  .map((property) => property.name)
  .join(', ');

const itemWords = (items: Shape | undefined): string => {
  switch (items?.type) {
    case ParameterType.STRING:
      return 'strings';
    case ParameterType.INTEGER:
      return 'whole numbers';
    case ParameterType.FLOAT:
      return 'numbers';
    case ParameterType.BOOLEAN:
      return 'true or false values';
    case ParameterType.ENUM:
      return `strings, each one of: ${(items.enumValues ?? []).join(', ')}`;
    case ParameterType.ARRAY:
      return 'lists';
    case ParameterType.OBJECT:
      return propertyNames(items) ? `objects with ${propertyNames(items)}` : 'objects';
    default:
      return 'values';
  }
};

/** What the parameter must be, in plain words. */
const expectedWords = (shape: Shape): string => {
  switch (shape.type) {
    case ParameterType.INTEGER:
      return 'a whole number';
    case ParameterType.FLOAT:
      return 'a number';
    case ParameterType.BOOLEAN:
      return 'true or false';
    case ParameterType.ENUM:
      return `one of: ${(shape.enumValues ?? []).join(', ')}`;
    case ParameterType.ARRAY:
      return `a list of ${itemWords(shape.items)}`;
    case ParameterType.OBJECT:
      return propertyNames(shape) ? `an object with ${propertyNames(shape)}` : 'an object';
    default:
      return shape.pattern ? `a string matching ${shape.pattern}` : 'a string';
  }
};

/** A correct JSON value of the shape: its required properties, or the first when none is required. */
const exampleOf = (shape: Shape): string => {
  switch (shape.type) {
    case ParameterType.INTEGER:
      return '1';
    case ParameterType.FLOAT:
      return '1.5';
    case ParameterType.BOOLEAN:
      return 'true';
    case ParameterType.ENUM:
      return JSON.stringify(shape.enumValues?.[0] ?? 'value');
    case ParameterType.ARRAY:
      return `[${shape.items ? exampleOf(shape.items) : ''}]`;
    case ParameterType.OBJECT: {
      const properties = shape.properties ?? [];
      const required = properties.filter((property) => property.required);
      const shown = required.length > 0 ? required : properties.slice(0, 1);
      return `{${shown.map((property) => `${JSON.stringify(property.name)}: ${exampleOf(property.shape)}`).join(', ')}}`;
    }
    default:
      return '"text"';
  }
};

const isListOrObject = (shape: Shape): boolean =>
  shape.type === ParameterType.ARRAY || shape.type === ParameterType.OBJECT;

/** What was sent: its kind, and for text its start on one line. */
const receivedWords = (value: unknown): string => {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'string') {
    const preview = JSON.stringify(value.slice(0, MAX_PREVIEW_LENGTH)).slice(1, -1);
    return `a string "${preview}${value.length > MAX_PREVIEW_LENGTH ? '…' : ''}"`;
  }
  if (typeof value === 'number') return 'a number';
  if (typeof value === 'boolean') return 'true or false';
  if (Array.isArray(value)) return 'a list';
  return isRecord(value) ? 'an object' : `a ${typeof value}`;
};

const problemLine = (problem: ArgumentProblem): string => {
  const { parameter } = problem;
  const shape = shapeOfParameter(parameter);
  const example = isListOrObject(shape) ? `, for example ${exampleOf(shape)}` : '';
  if (problem.kind === 'missing') {
    return `- ${parameter.name} is required: ${expectedWords(shape)}${example}.`;
  }
  const sentAsText = typeof problem.received === 'string' && isListOrObject(shape)
    ? ` Send the ${shape.type === ParameterType.ARRAY ? 'list' : 'object'} itself, not text.`
    : '';
  return `- ${parameter.name} must be ${expectedWords(shape)}${example}; you sent ${receivedWords(problem.received)}.${sentAsText}`;
};

export const toolArgumentsRefusal = (toolName: string, problems: ArgumentProblem[]): string => [
  `${toolName} was not run: its arguments do not fit.`,
  ...problems.map(problemLine),
  `Call ${toolName} again with corrected arguments.`
].join('\n');
