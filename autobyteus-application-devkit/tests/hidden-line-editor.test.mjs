// The `config set-secret` hidden prompt's line editing (autobyteus-39 CR-005): no control character ever reaches the
// secret. The pseudo-terminal test (application-config-terminal.test.mjs) drives the same keys through a real terminal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HiddenLineEditor } from '../dist/commands/hidden-line-editor.js';

const typeLine = (...chunks) => {
  const editor = new HiddenLineEditor();
  for (const chunk of chunks) if (editor.feed(chunk) !== 'editing') break;
  return { state: editor.state, value: editor.value };
};

test('Enter ends the line; printable text, pasted text and non-ASCII are kept as typed', () => {
  assert.deepEqual(typeLine('sk-Abc 123/+=_\r'), { state: 'done', value: 'sk-Abc 123/+=_' });
  assert.deepEqual(typeLine('pässwörd-密钥\n'), { state: 'done', value: 'pässwörd-密钥' });
  assert.deepEqual(typeLine('a', 'b', 'c\r', 'ignored after Enter'), { state: 'done', value: 'abc' });
});

test('Backspace removes the last character; Ctrl-U clears the line', () => {
  assert.deepEqual(typeLine('abx\u007fc\bd\r'), { state: 'done', value: 'abd' });
  assert.deepEqual(typeLine('abc\u0015d\r'), { state: 'done', value: 'd' });
  assert.deepEqual(typeLine('\u007f\u007fa\r'), { state: 'done', value: 'a' });
});

test('arrow keys, Delete, Home, function keys and bracketed-paste markers are ignored as whole sequences', () => {
  assert.deepEqual(typeLine('ab\u001b[Dc\r'), { state: 'done', value: 'abc' });
  assert.deepEqual(typeLine('abc\u001b[3~d\r'), { state: 'done', value: 'abcd' });
  assert.deepEqual(typeLine('a\u001bOHb\u001b[1;5Cc\u001b[15~\r'), { state: 'done', value: 'abc' });
  assert.deepEqual(typeLine('\u001b[200~pasted-key\u001b[201~\r'), { state: 'done', value: 'pasted-key' });
  assert.deepEqual(typeLine('a\u001bbc\r'), { state: 'done', value: 'ac' }, 'ESC + one character (Alt-b) is one key');
});

test('an escape sequence split across chunks is still ignored as a whole', () => {
  assert.deepEqual(typeLine('ab\u001b', '[', 'D', 'c\r'), { state: 'done', value: 'abc' });
  assert.deepEqual(typeLine('x\u001b[3', '~y\r'), { state: 'done', value: 'xy' });
});

test('Ctrl-C cancels; Ctrl-D cancels on an empty line and is ignored otherwise; other control characters are ignored', () => {
  assert.equal(typeLine('half\u0003rest\r').state, 'cancelled');
  assert.equal(typeLine('\u0004').state, 'cancelled');
  assert.deepEqual(typeLine('ab\u0004c\r'), { state: 'done', value: 'abc' });
  assert.deepEqual(typeLine('a\u0000\u0007\t\u000b\u001f\u0085b\r'), { state: 'done', value: 'ab' });
  assert.equal(typeLine('abc').state, 'editing');
});
