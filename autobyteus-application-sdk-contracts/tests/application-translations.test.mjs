import test from 'node:test';
import assert from 'node:assert/strict';
import { ApplicationTranslationsParseError, parseApplicationTranslations } from '../dist/index.js';

test('translations absent, null or empty are none', () => {
  for (const value of [undefined, null, {}]) assert.equal(parseApplicationTranslations(value), null);
});

test('translations give a name, a description or both by language tag, trimmed, also for a language AutoByteus does not offer', () => {
  const parsed = parseApplicationTranslations({
    'zh-CN': { name: ' 花园规划 ', description: '规划你的花圃。' },
    fr: { name: 'Jardin' },
    'pt-BR': { description: 'Planeje seus canteiros.' },
  });
  assert.deepEqual(parsed, {
    'zh-CN': { name: '花园规划', description: '规划你的花圃。' },
    fr: { name: 'Jardin' },
    'pt-BR': { description: 'Planeje seus canteiros.' },
  });
  assert.equal(Object.isFrozen(parsed), true);
  assert.equal(Object.isFrozen(parsed['zh-CN']), true);
});

const refused = (value, message) => assert.throws(
  () => parseApplicationTranslations(value),
  (error) => error instanceof ApplicationTranslationsParseError && error.message === message,
);

test('translations that are not an object are refused, naming the field', () => {
  for (const value of ['花园规划', 7, true, [{ name: '花园规划' }]]) refused(value, 'translations must be an object of languages.');
});

test('a key that is not a language tag in its canonical form is refused, with the right tag when there is one', () => {
  refused({ 'zh-cn': { name: '花园规划' } }, "translations has the key 'zh-cn': use the language tag 'zh-CN'.");
  for (const key of ['zh_CN', '', '中文']) {
    refused({ [key]: { name: '花园规划' } }, `translations has the key '${key}': use a language tag such as 'zh-CN'.`);
  }
  refused(JSON.parse('{ "__proto__": { "name": "花园规划" } }'), "translations has the key '__proto__': use a language tag such as 'zh-CN'.");
});

test('the texts of a language that are wrong are refused, naming the language and the field', () => {
  refused({ 'zh-CN': '花园规划' }, 'translations.zh-CN must be an object.');
  refused({ 'zh-CN': {} }, 'translations.zh-CN must have a name or a description.');
  refused({ 'zh-CN': { nmae: '花园规划' } }, "translations.zh-CN contains unsupported key 'nmae'.");
  for (const text of ['', '  ', 7, null]) {
    refused({ 'zh-CN': { name: text } }, 'translations.zh-CN.name must be a non-empty text.');
    refused({ 'zh-CN': { name: '花园规划', description: text } }, 'translations.zh-CN.description must be a non-empty text.');
  }
});
