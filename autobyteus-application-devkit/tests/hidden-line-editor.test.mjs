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

test('a CSI or SS3 sequence split across writes is still ignored as a whole', () => {
  assert.deepEqual(typeLine('ab\u001b[', 'D', 'c\r'), { state: 'done', value: 'abc' });
  assert.deepEqual(typeLine('ab\u001b[', '3~c\r'), { state: 'done', value: 'abc' }, 'API/E2E case 21: Delete split after ESC [');
  assert.deepEqual(typeLine('x\u001b[3', '~y\r'), { state: 'done', value: 'xy' });
  assert.deepEqual(typeLine('ab\u001bO', 'Pc\r'), { state: 'done', value: 'abc' }, 'F1 split after ESC O');
});

// CR-007: a bare Escape key arrives alone at the end of its write; it has no effect on what is typed before or after it.
test('a bare Escape before the first character has no effect', () => {
  assert.deepEqual(typeLine('\u001b', 'abc\r'), { state: 'done', value: 'abc' });
});

test('a bare Escape between characters has no effect on the text after it', () => {
  assert.deepEqual(typeLine('abc\u001b', 'de\r'), { state: 'done', value: 'abcde' });
});

test('a bare Escape before a capital O or a [ does not start a sequence', () => {
  assert.deepEqual(typeLine('ab\u001b', 'Ocd\r'), { state: 'done', value: 'abOcd' });
  assert.deepEqual(typeLine('ab\u001b', '[x\r'), { state: 'done', value: 'ab[x' });
});

test('a bare Escape before Enter: the line still ends at that Enter', () => {
  assert.deepEqual(typeLine('abc\u001b', '\r'), { state: 'done', value: 'abc' });
  assert.deepEqual(typeLine('abc', '\u001b', '\r', 'ignored'), { state: 'done', value: 'abc' });
});

test('ESC and one character in the same write (an Alt key) is still dropped as one key', () => {
  assert.deepEqual(typeLine('ab\u001bx', 'c\r'), { state: 'done', value: 'abc' });
});

test('Ctrl-C cancels; Ctrl-D cancels on an empty line and is ignored otherwise; other control characters are ignored', () => {
  assert.equal(typeLine('half\u0003rest\r').state, 'cancelled');
  assert.equal(typeLine('\u0004').state, 'cancelled');
  assert.deepEqual(typeLine('ab\u0004c\r'), { state: 'done', value: 'abc' });
  assert.deepEqual(typeLine('a\u0000\u0007\t\u000b\u001f\u0085b\r'), { state: 'done', value: 'ab' });
  assert.equal(typeLine('abc').state, 'editing');
});
