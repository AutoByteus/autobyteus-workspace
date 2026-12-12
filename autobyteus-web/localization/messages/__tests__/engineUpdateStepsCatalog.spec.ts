import { describe, expect, it } from 'vitest';
import type { TranslationCatalog } from '../../runtime/types';
import enSharedFoldersMessages from '../en/sharedFolders';
import zhCnSharedFoldersMessages from '../zh-CN/sharedFolders';

const KEYS = ['title', 'again', 'restart', 'help'].map((step) => `computerEngine.updateFailed.${step}`);
const placeholders = (text: string) => [...text.matchAll(/{{(\w+)}}/g)].map((match) => match[1]).sort();

describe('The steps after a failed Update of the Computer Engine (autobyteus-808 C-J)', () => {
  it('zh-CN has every step text, with the same placeholders as English', () => {
    const en = enSharedFoldersMessages as TranslationCatalog;
    const zh = zhCnSharedFoldersMessages as TranslationCatalog;
    for (const key of KEYS) {
      expect(en[key], key).toBeTruthy();
      expect(zh[key], key).toBeTruthy();
      expect(placeholders(zh[key]!), key).toEqual(placeholders(en[key]!));
    }
    // SR-025: the steps name only the version tried; they promise nothing about the installed one.
    expect(placeholders(en['computerEngine.updateFailed.title']!)).toEqual(['version']);
    for (const step of ['again', 'restart', 'help']) expect(placeholders(en[`computerEngine.updateFailed.${step}`]!)).toEqual([]);
    expect(en['computerEngine.updateFailed.keep']).toBeUndefined();
    expect(zh['computerEngine.updateFailed.keep']).toBeUndefined();
  });
});
