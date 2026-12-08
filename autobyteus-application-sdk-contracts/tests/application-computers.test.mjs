import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPLICATION_COMPUTERS_ERROR_CODES,
  ApplicationComputersError,
  isApplicationComputersErrorCode,
} from '../dist/index.js';

test('the computers error codes are the three of the contract', () => {
  assert.deepEqual([...APPLICATION_COMPUTERS_ERROR_CODES], ['COMPUTERS_NEED_STUDIO', 'COMPUTERS_UNAVAILABLE', 'COMPUTER_NOT_FOUND']);
  for (const code of APPLICATION_COMPUTERS_ERROR_CODES) assert.equal(isApplicationComputersErrorCode(code), true);
  for (const value of ['COMPUTER_NOT_YOURS', '', null, 4404]) assert.equal(isApplicationComputersErrorCode(value), false);
});

test('ApplicationComputersError carries its code and message', () => {
  const error = new ApplicationComputersError('COMPUTER_NOT_FOUND', 'Computer cmp_1 is not one of this application\'s.');
  assert.equal(error.name, 'ApplicationComputersError');
  assert.equal(error.code, 'COMPUTER_NOT_FOUND');
  assert.equal(error.message, 'Computer cmp_1 is not one of this application\'s.');
  assert.ok(error instanceof Error);
  assert.ok(error instanceof ApplicationComputersError);
});

test('instanceof recognises another copy of the class by name and code, and nothing else', () => {
  // An application bundle carries its own copy of the class; the host bridge throws the host's copy.
  class OtherCopy extends Error {
    constructor(code, message) { super(message); this.name = 'ApplicationComputersError'; this.code = code; }
  }
  assert.ok(new OtherCopy('COMPUTERS_NEED_STUDIO', 'Computers need AutoByteus Studio.') instanceof ApplicationComputersError);
  assert.equal(new OtherCopy('SOMETHING_ELSE', 'x') instanceof ApplicationComputersError, false);
  assert.equal(Object.assign(new Error('x'), { code: 'COMPUTER_NOT_FOUND' }) instanceof ApplicationComputersError, false);
  assert.equal({ name: 'ApplicationComputersError', code: 'COMPUTER_NOT_FOUND' } instanceof ApplicationComputersError, false);
});
