import { describe, expect, it } from 'vitest';
import { getCatalog } from '~/localization/runtime/catalogRegistry';

// autobyteus-458 REQ-009 / AC-007: the phone's run Settings texts; autobyteus-525 REQ-009 / AC-008: the run list's
// menu with the Text size; autobyteus-902: its name "Menu" and the Accounts screen's texts. English and Chinese.
const KEYS = [
  'mobile.settings.menuEntry', 'mobile.settings.title', 'mobile.settings.stopRun', 'mobile.settings.save',
  'mobile.menu.title', 'mobile.menu.close', 'mobile.menu.textSize',
  'mobile.menu.textSize.standard', 'mobile.menu.textSize.large', 'mobile.menu.textSize.largest',
] as const;

describe('mobile.settings and mobile.menu catalogs', () => {
  it('carries every key in English and Chinese', () => {
    const en = getCatalog('en') as Record<string, string>;
    const zh = getCatalog('zh-CN') as Record<string, string>;
    for (const key of KEYS) {
      expect(en[key], key).toBeTruthy();
      expect(zh[key], key).toBeTruthy();
    }
    expect(KEYS.map((key) => en[key])).toEqual(['Settings', 'Settings', 'Stop run', 'Save', 'Menu', 'Close menu', 'Text size', 'Standard', 'Large', 'Largest']);
    // autobyteus-534: no Small step.
    expect(en['mobile.menu.textSize.small']).toBeUndefined();
    expect(zh['mobile.menu.textSize.small']).toBeUndefined();
    expect(zh['mobile.menu.title']).toBe('菜单');
    expect(Object.keys({ ...en, ...zh }).filter((key) => key.startsWith('mobile.onThisPhone'))).toEqual([]);
    // The Text size texts moved: the run's Settings no longer carries them.
    expect(Object.keys(en).filter((key) => key.startsWith('mobile.settings.textSize'))).toEqual([]);
    expect(Object.keys(zh).filter((key) => key.startsWith('mobile.settings.textSize'))).toEqual([]);
  });

  it('carries the Accounts screen texts in both languages', () => {
    const en = getCatalog('en') as Record<string, string>;
    const zh = getCatalog('zh-CN') as Record<string, string>;
    const keys = (catalog: Record<string, string>) => Object.keys(catalog).filter((key) => key.startsWith('mobile.accounts.')).sort();
    expect(keys(en)).toHaveLength(17);
    expect(keys(zh)).toEqual(keys(en));
    expect([en['mobile.accounts.title'], zh['mobile.accounts.title']]).toEqual(['Accounts', '账号']);
  });
});
