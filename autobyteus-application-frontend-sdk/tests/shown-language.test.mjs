import test from 'node:test';
import assert from 'node:assert/strict';
import { dateLocaleOf, shownLanguageOf } from '../dist/shown-language.js';
import { languageFor } from '../dist/application-language.js';

test('only Simplified Chinese and unqualified Chinese tags select Chinese', () => {
  for (const tag of ['zh', 'zh-CN', 'ZH-sg', 'zh-Hans', 'zh-Hans-CN', 'ZH-hANS-SG']) {
    assert.equal(shownLanguageOf(tag), 'zh-CN', tag);
  }
  for (const tag of ['en', 'en-GB', 'fr', 'zh-TW', 'zh-Hant', 'zh-Hant-HK', 'zh-MO', 'zh-HK']) {
    assert.equal(shownLanguageOf(tag), 'en', tag);
  }
});

test('without a host the browser decides; a date only keeps a matching regional preference', (t) => {
  t.after(() => { delete navigator.language; });
  for (const [browser, shown, dates] of [
    ['zh-CN', 'zh-CN', 'zh-CN'], ['zh-SG', 'zh-CN', 'zh-SG'], ['en-GB', 'en', 'en-GB'],
    ['fr', 'en', 'en'], ['zh-TW', 'en', 'en'],
  ]) {
    Object.defineProperty(navigator, 'language', { configurable: true, value: browser });
    assert.equal(shownLanguageOf(languageFor({}).current()), shown);
    assert.equal(dateLocaleOf(shown), dates);
    if (shown === 'en') assert.equal(dateLocaleOf('zh-CN'), browser === 'zh-TW' ? 'zh-TW' : 'zh-CN');
    else assert.equal(dateLocaleOf('en'), 'en');
  }
});
