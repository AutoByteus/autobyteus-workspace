import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPLICATION_REQUIRED_EXTENSION_STATES,
  ApplicationRequiredExtensionsDeclarationParseError,
  parseApplicationRequiredExtensions,
} from '../dist/index.js';

test('the six states a required extension can be in', () => {
  assert.deepEqual([...APPLICATION_REQUIRED_EXTENSION_STATES], [
    'ready', 'notInstalled', 'off', 'notReady', 'needsNewerAutoByteus', 'notAvailable',
  ]);
});

test('requiredExtensions absent, null or empty declares none', () => {
  for (const value of [undefined, null, []]) assert.deepEqual([...parseApplicationRequiredExtensions(value)], []);
});

test('requiredExtensions keeps the declared ids in their order, whatever their form', () => {
  const ids = ['computer-engine', 'voice-input', 'My Extension.2'];
  const parsed = parseApplicationRequiredExtensions(ids);
  assert.deepEqual([...parsed], ids);
  assert.equal(Object.isFrozen(parsed), true);
});

const refused = (value, message) => assert.throws(
  () => parseApplicationRequiredExtensions(value),
  (error) => error instanceof ApplicationRequiredExtensionsDeclarationParseError && error.message === message,
);

test('requiredExtensions that is not an array is refused, naming the field', () => {
  for (const value of ['computer-engine', 7, true, { id: 'computer-engine' }]) {
    refused(value, 'requiredExtensions must be an array of extension ids.');
  }
});

test('an entry that is not a non-empty text is refused, naming its place', () => {
  for (const entry of ['', '   ', 7, null, undefined, {}, ['computer-engine']]) {
    refused(['voice-input', entry], 'requiredExtensions[1] must be an extension id.');
  }
});

test('an id declared twice is refused, naming the id', () => {
  refused(['computer-engine', 'computer-engine'], "requiredExtensions contains duplicate id 'computer-engine'.");
});
