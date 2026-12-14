import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createRecordedUploadLabelFixture, recordedUploadLabelCases } from '../../../../../autobyteus-server-ts/tests/fixtures/recorded-upload-labels';
import UserMessageComponent from '../../UserMessage.vue';
import { applyEarlierHistoryPage } from '~/services/agentStreaming/earlierHistory';
import { foldHistory, historyFrame, type HistoryFrame } from '~/test-support/historyFrames';
import type { UserMessage } from '~/types/conversation';

vi.mock('~/stores/fileExplorer', () => ({ useFileExplorerStore: () => ({ openFile: vi.fn(), openFilePreview: vi.fn() }) }));
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({ isEmbeddedWindow: false }) }));
vi.mock('~/stores/workspace', () => ({ useWorkspaceStore: () => ({ activeWorkspace: null }) }));
const download = vi.hoisted(() => ({ downloadContextFile: vi.fn(() => Promise.resolve()) }));
vi.mock('~/utils/contextFiles/contextFileDownload', () => download);

/** The stored row as a view shows it: its history frames folded into a reopened view, or put first as an earlier page. */
const shownRow = (surface: string, frames: HistoryFrame[]): UserMessage => {
  if (surface !== 'page') return foldHistory('exact-run', frames).state.conversation.messages[0] as UserMessage;
  const view = foldHistory('exact-run', [historyFrame.user({ turnId: 'later', messageId: 'later', content: 'later' })]);
  applyEarlierHistoryPage(view, { frames, earlier: null });
  return view.state.conversation.messages[0] as UserMessage;
};

describe('ordinary stored upload names through raw/history/page/shared Open', () => {
  beforeEach(() => { window.open = vi.fn(); download.downloadContextFile.mockClear(); setActivePinia(createPinia()); });
  it.each(['initial', 'cold', 'page'])('%s formats only the recognized ordinary upload basename', async surface => {
    for (const input of recordedUploadLabelCases) {
      // Actual server-owned ContextFile default, raw codec and history frames (autobyteus-688 C-2).
      const { raw, bytes, savedRow, recordedFileName, eventId, frames } =
        createRecordedUploadLabelFixture(input, surface !== 'initial');
      if (!input.name) expect(recordedFileName).toBe(input.uri.split('/').at(-1));
      const message = shownRow(surface, frames);
      const attachment = message.contextFilePaths![0];
      expect(attachment.displayName).toBe(input.label);
      expect(attachment.locator).toBe(input.uri);
      expect(attachment.type).toBe(input.type === 'unknown' ? 'Unknown' : input.type === 'image' ? 'Image' : 'Text');
      const wrapper = mount(UserMessageComponent, { props: { message } });
      const button = wrapper.get('button');
      expect(button.attributes('aria-label')).toBe(`Open ${input.label}`);
      expect(button.attributes('title')).toBe(`Open ${input.label}`);
      const opens = vi.mocked(window.open).mock.calls.length;
      await button.trigger('click');
      const url = input.uri.startsWith('https:') ? input.uri : 'http://localhost:8000' + input.uri;
      if (input.uri.endsWith('.bin')) {
        // autobyteus-101 SR-002: an uploaded file the viewer cannot show downloads under its shown name.
        expect(download.downloadContextFile).toHaveBeenLastCalledWith(url, input.label);
        expect(window.open).toHaveBeenCalledTimes(opens);
      } else {
        expect(window.open).toHaveBeenLastCalledWith(url, '_blank', 'noopener,noreferrer');
      }
      expect(JSON.stringify(raw)).toBe(bytes);
      expect(JSON.stringify(savedRow)).toBe(bytes);
      expect(eventId).toContain('recorded-user');
      wrapper.unmount();
    }
  });
});
