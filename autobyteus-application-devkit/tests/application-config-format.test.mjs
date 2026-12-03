// The reader rule of `config`'s output (autobyteus-39 SR-008): the devkit maps only the words it knows, shows an
// unknown word as given and never as another state, ignores unknown properties, shows a missing optional property as
// `(none)`, and never throws on a result it does not fully understand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatChangedField, formatConfigList, typeConfigValue } from '../dist/commands/config-format.js';

const field = (overrides) => ({
  key: 'f', kind: 'text', required: false, value: null, valueSource: null, secretState: null, issue: null, ...overrides,
});
const stateOf = (overrides) => formatConfigList({ fields: [field(overrides)], ready: true, issues: [] })[0].replace(/^f +\S+(, required)? +/, '');

test('known secret states map to Set, Not set and Vault unavailable', () => {
  assert.equal(stateOf({ kind: 'secret', secretState: 'SET' }), 'Set');
  assert.equal(stateOf({ kind: 'secret', secretState: 'NOT_SET' }), 'Not set');
  assert.equal(stateOf({ kind: 'secret', secretState: 'UNAVAILABLE' }), 'Vault unavailable');
});

test('known value sources map to "= value", "= value (default)" and "(none)"', () => {
  assert.equal(stateOf({ value: 'hi', valueSource: 'SAVED' }), '= hi');
  assert.equal(stateOf({ value: 25, valueSource: 'DEFAULT' }), '= 25 (default)');
  assert.equal(stateOf({ value: ['a', 'b'], valueSource: 'SAVED' }), '= a, b');
  assert.equal(stateOf({ value: false, valueSource: 'SAVED' }), '= false');
  assert.equal(stateOf({ value: null, valueSource: 'NONE' }), '(none)');
  assert.equal(stateOf({ value: null, valueSource: 'SAVED' }), '(none)');
});

test('an unknown secret state is shown as given, never as another state', () => {
  assert.equal(stateOf({ kind: 'secret', secretState: 'EXPIRED' }), 'EXPIRED');
});

test('an unknown value source is shown with its word, or (none) without a value', () => {
  assert.equal(stateOf({ value: 'eu', valueSource: 'POLICY' }), '= eu (POLICY)');
  assert.equal(stateOf({ value: null, valueSource: 'POLICY' }), '(none)');
});

test('an unknown kind is shown as given', () => {
  assert.equal(
    formatConfigList({ fields: [field({ kind: 'oauthToken', required: true, secretState: 'SET' })], ready: true, issues: [] })[0],
    'f  oauthToken, required  Set',
  );
});

test('extra properties are ignored and missing optional properties are (none)', () => {
  const lines = formatConfigList({
    fields: [{ key: 'bare', kind: 'text' }, { ...field({ key: 'extra', value: 'x', valueSource: 'SAVED' }), connectedAt: '2027-02-01' }],
    ready: false,
  });
  assert.deepEqual(lines, ['bare   text  (none)', 'extra  text  = x', 'Not ready: 0 issue(s)']);
});

test('a field\'s readiness issues and its own issue are printed once each', () => {
  const lines = formatConfigList({
    fields: [field({ key: 'maxLeads', kind: 'number', value: 99, valueSource: 'SAVED', issue: 'Maximum leads must be at most 50.' })],
    ready: false,
    issues: [{ fieldKey: 'maxLeads', message: 'Maximum leads must be at most 50.' }],
  });
  assert.deepEqual(lines, ['maxLeads  number  = 99  Maximum leads must be at most 50.', 'Not ready: 1 issue(s)']);
});

test('the changed field\'s line, or its key when the result does not have it', () => {
  const result = { fields: [field({ key: 'greeting', value: 'hi', valueSource: 'SAVED' })], ready: true, issues: [] };
  assert.equal(formatChangedField(result, 'greeting'), 'greeting  text  = hi');
  assert.equal(formatChangedField(result, 'other'), 'other');
});

test('values are typed by the declared kind; text that is not of the kind\'s form, and an unknown kind, stay text', () => {
  assert.equal(typeConfigValue('number', '25'), 25);
  assert.equal(typeConfigValue('number', ' 2.5e1 '), 25);
  assert.equal(typeConfigValue('number', 'many'), 'many');
  assert.equal(typeConfigValue('boolean', 'false'), false);
  assert.equal(typeConfigValue('boolean', 'yes'), 'yes');
  assert.deepEqual(typeConfigValue('multiChoice', 'a, b,,'), ['a', 'b']);
  assert.equal(typeConfigValue('text', '25'), '25');
  assert.equal(typeConfigValue('oauthToken', '25'), '25');
  assert.equal(typeConfigValue(undefined, '25'), '25');
});
