import { afterEach, describe, expect, it } from 'vitest';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { contextFileFailureMessage } from '../contextFileFailureMessage';
import type { ContextFileFailureGroup } from '../contextFileUploadFailure';

const group = (failure: ContextFileFailureGroup['failure'], ...fileNames: string[]): ContextFileFailureGroup => ({ key: failure.reason, failure, fileNames });
const message = (g: ContextFileFailureGroup) =>
  contextFileFailureMessage(g, (key, params) => localizationRuntime.translate(key, params));

describe('context-file failure messages', () => {
  afterEach(async () => { await localizationRuntime.setPreference('en'); });

  it('says each reason in English, with the names', async () => {
    await localizationRuntime.setPreference('en');
    expect(message(group({ reason: 'disk_full' }, 'film.mp4'))).toBe("Couldn't attach film.mp4: the node has no free disk space for this file.");
    expect(message(group({ reason: 'unsupported_type' }, 'tool.exe'))).toBe("Couldn't attach tool.exe: this file type isn't supported.");
    expect(message(group({ reason: 'interrupted' }, 'a.mp4'))).toBe("Couldn't attach a.mp4: the upload was interrupted. Check your connection and try again.");
    expect(message(group({ reason: 'other' }, 'a.mp4'))).toBe("Couldn't attach a.mp4.");
  });

  it('says each reason in Simplified Chinese, with the names', async () => {
    await localizationRuntime.setPreference('zh-CN');
    expect(message(group({ reason: 'disk_full' }, 'film.mp4'))).toBe('无法附加 film.mp4：节点没有足够的磁盘空间存放此文件。');
    expect(message(group({ reason: 'unsupported_type' }, 'b.exe'))).toBe('无法附加 b.exe：不支持此文件类型。');
    expect(message(group({ reason: 'interrupted' }, 'a.mp4'))).toBe('无法附加 a.mp4：上传中断，请检查网络后重试。');
    expect(message(group({ reason: 'other' }, 'a.mp4'))).toBe('无法附加 a.mp4。');
  });
});
