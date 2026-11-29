import { afterEach, describe, expect, it } from 'vitest';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { contextFileFailureMessage } from '../contextFileFailureMessage';
import type { ContextFileFailureGroup } from '../contextFileUploadFailure';

const MB = 1024 * 1024;
const group = (failure: ContextFileFailureGroup['failure'], ...fileNames: string[]): ContextFileFailureGroup => ({ key: failure.reason, failure, fileNames });
const message = (g: ContextFileFailureGroup) =>
  contextFileFailureMessage(g, (key, params) => localizationRuntime.translate(key, params), localizationRuntime.resolvedLocale.value);

describe('context-file failure messages', () => {
  afterEach(async () => { await localizationRuntime.setPreference('en'); });

  it('says each reason in English, with the names and the limit', async () => {
    await localizationRuntime.setPreference('en');
    // autobyteus-673 REQ-004: the limit is the node owner's, and the message says where to change it.
    expect(message(group({ reason: 'too_large', maxBytes: 2048 * MB }, 'VID_1.mp4', 'VID_2.mp4')))
      .toBe("Couldn't attach VID_1.mp4, VID_2.mp4: over the 2 GB limit set on this node (Settings → Server Settings).");
    expect(message(group({ reason: 'disk_full' }, 'film.mp4'))).toBe("Couldn't attach film.mp4: the node has no free disk space for this file.");
    expect(message(group({ reason: 'unsupported_type' }, 'tool.exe'))).toBe("Couldn't attach tool.exe: this file type isn't supported.");
    expect(message(group({ reason: 'interrupted' }, 'a.mp4'))).toBe("Couldn't attach a.mp4: the upload was interrupted. Check your connection and try again.");
    expect(message(group({ reason: 'other' }, 'a.mp4'))).toBe("Couldn't attach a.mp4.");
  });

  it('says each reason in Simplified Chinese, with the names and the limit', async () => {
    await localizationRuntime.setPreference('zh-CN');
    expect(message(group({ reason: 'too_large', maxBytes: 2048 * MB }, 'VID_1.mp4', 'VID_2.mp4', 'VID_3.mp4')))
      .toBe('无法附加 VID_1.mp4, VID_2.mp4, VID_3.mp4：文件超过此节点设置的 2 GB 限制（设置 → 服务器设置）。');
    expect(message(group({ reason: 'too_large', maxBytes: 25 * MB }, 'b.pdf'))).toBe('无法附加 b.pdf：文件超过此节点设置的 25 MB 限制（设置 → 服务器设置）。');
    expect(message(group({ reason: 'disk_full' }, 'film.mp4'))).toBe('无法附加 film.mp4：节点没有足够的磁盘空间存放此文件。');
    expect(message(group({ reason: 'unsupported_type' }, 'b.exe'))).toBe('无法附加 b.exe：不支持此文件类型。');
    expect(message(group({ reason: 'interrupted' }, 'a.mp4'))).toBe('无法附加 a.mp4：上传中断，请检查网络后重试。');
    expect(message(group({ reason: 'other' }, 'a.mp4'))).toBe('无法附加 a.mp4。');
  });
});
