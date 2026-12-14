/**
 * autobyteus-654 K2: the Server Settings table shows each predefined setting's description by its key
 * (`settings.server.description.<KEY>`). The English catalog is the server's own text and the Chinese one names every
 * setting, so neither side drifts: a setting the server adds or rewords fails here until both catalogs follow it.
 * Production: the server's `ServerSettingsService` (its predefined settings) and the web's en and zh-CN catalogs.
 */
import { describe, expect, it } from 'vitest';
import { ServerSettingsService } from '../../../../autobyteus-server-ts/src/services/server-settings-service';
import enMessages from '../../../localization/messages/en/serverSettingDescriptions';
import zhCnMessages from '../../../localization/messages/zh-CN/serverSettingDescriptions';

const PREFIX = 'settings.server.description.';

describe('server setting descriptions: the server and the web catalogs', () => {
  const predefined = [...(new ServerSettingsService() as unknown as { settingsInfo: Map<string, { description: string }> })
    .settingsInfo.entries()].map(([key, info]) => [key, info.description] as const);

  it('the English catalog holds exactly the server\'s predefined settings, with the server\'s text', () => {
    expect(predefined.length).toBeGreaterThan(30);
    expect(Object.fromEntries(Object.entries(enMessages).map(([key, text]) => [key.slice(PREFIX.length), text])))
      .toEqual(Object.fromEntries(predefined));
  });

  it('the Chinese catalog names the same settings, each with its own text', () => {
    expect(Object.keys(zhCnMessages).sort()).toEqual(Object.keys(enMessages).sort());
    for (const [key, text] of Object.entries(zhCnMessages)) {
      expect(text.trim(), key).not.toBe('');
      expect(text, key).not.toBe(enMessages[key as keyof typeof enMessages]);
    }
  });
});
