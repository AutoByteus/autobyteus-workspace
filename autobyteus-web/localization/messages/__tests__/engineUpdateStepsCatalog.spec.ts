import { describe, expect, it } from 'vitest';
import type { TranslationCatalog } from '../../runtime/types';
import enSharedFoldersMessages from '../en/sharedFolders';
import zhCnSharedFoldersMessages from '../zh-CN/sharedFolders';

const KEYS = ['title', 'again', 'restart', 'keep'].map((step) => `computerEngine.updateFailed.${step}`);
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
    expect(placeholders(en['computerEngine.updateFailed.title']!)).toEqual(['installed', 'version']);
    expect(placeholders(en['computerEngine.updateFailed.keep']!)).toEqual(['installed']);
  });
});
