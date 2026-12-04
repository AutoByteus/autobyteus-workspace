import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  StandaloneConfigurationChange,
  StandaloneConfigurationResult,
} from '../engine/engine-protocol.js';

type ResultField = StandaloneConfigurationResult['fields'][number];
type ConfigValue = Extract<StandaloneConfigurationChange, { action: 'SET_VALUE' }>['value'];

const NUMBER_TEXT = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/**
 * The typed value of `set <key> <value>` for the field's declared kind. Text that is not of the kind's form stays text,
 * and so does a kind this devkit does not know: the engine's validator then decides, with the field's own message.
 */
export const typeConfigValue = (kind: string | undefined, raw: string): ConfigValue => {
  switch (kind) {
    case 'number':
      return NUMBER_TEXT.test(raw.trim()) && Number.isFinite(Number(raw)) ? Number(raw) : raw;
    case 'boolean':
      return raw === 'true' ? true : raw === 'false' ? false : raw;
    case 'multiChoice':
      return raw.split(',').map((item) => item.trim()).filter((item) => item.length > 0);
    default:
      return raw;
  }
};

/**
 * The kind a field declares in the package `config` works on (`applications/<id>/application.json`, the file the engine
 * validates too); undefined when the package or the field cannot be read, so the value is sent as text.
 */
export const readDeclaredFieldKind = async (
  target: { packageRoot: string; localApplicationId: string },
  key: string,
): Promise<string | undefined> => {
  try {
    const manifest = JSON.parse(await fs.readFile(
      path.join(target.packageRoot, 'applications', target.localApplicationId, 'application.json'),
      'utf8',
    )) as { configurationFields?: unknown };
    const fields = Array.isArray(manifest.configurationFields) ? manifest.configurationFields : [];
    const field = fields.find((candidate) => (candidate as { key?: unknown } | null)?.key === key) as
      | { kind?: unknown }
      | undefined;
    return typeof field?.kind === 'string' ? field.kind : undefined;
  } catch {
    return undefined;
  }
};

const isWord = (value: unknown): value is string => typeof value === 'string';

const formatValue = (value: ResultField['value']): string =>
  Array.isArray(value) ? value.join(', ') : String(value);

const SECRET_STATE_TEXT: Readonly<Record<string, string>> = { SET: 'Set', NOT_SET: 'Not set', UNAVAILABLE: 'Vault unavailable' };

/**
 * The reader rule (autobyteus-39 SR-008): only known words are mapped; an unknown word is shown as given, never as
 * another state; a missing optional property is `(none)`. A field is a secret field when it has a `secretState`.
 */
const stateText = (field: ResultField): string => {
  if (isWord(field.secretState)) return SECRET_STATE_TEXT[field.secretState] ?? field.secretState;
  if (!isWord(field.valueSource) || field.value === null || field.value === undefined) return '(none)';
  switch (field.valueSource) {
    case 'SAVED':
      return `= ${formatValue(field.value)}`;
    case 'DEFAULT':
      return `= ${formatValue(field.value)} (default)`;
    case 'NONE':
      return '(none)';
    default:
      return `= ${formatValue(field.value)} (${field.valueSource})`;
  }
};

const kindText = (field: ResultField): string =>
  `${isWord(field.kind) ? field.kind : '(none)'}${field.required === true ? ', required' : ''}`;

/** One field's line: `<key>  <kind>[, required]  <state>[  <issues>]`, padded to the result's widest key and kind. */
const fieldLine = (result: StandaloneConfigurationResult, field: ResultField): string => {
  const keyWidth = Math.max(...result.fields.map((candidate) => candidate.key.length)) + 2;
  const kindWidth = Math.max(...result.fields.map((candidate) => kindText(candidate).length)) + 2;
  const messages = [
    ...(result.issues ?? []).filter((issue) => issue.fieldKey === field.key).map((issue) => issue.message),
    ...(isWord(field.issue) ? [field.issue] : []),
  ];
  const issues = [...new Set(messages)];
  const line = `${field.key.padEnd(keyWidth)}${kindText(field).padEnd(kindWidth)}${stateText(field)}`;
  return issues.length > 0 ? `${line}  ${issues.join(' ')}` : line;
};

export const formatConfigList = (result: StandaloneConfigurationResult): string[] => [
  ...result.fields.map((field) => fieldLine(result, field)),
  result.ready ? 'Ready' : `Not ready: ${(result.issues ?? []).length} issue(s)`,
];

/** The changed field's line after a save. */
export const formatChangedField = (result: StandaloneConfigurationResult, key: string): string => {
  const field = result.fields.find((candidate) => candidate.key === key);
  return field ? fieldLine(result, field) : key;
};
