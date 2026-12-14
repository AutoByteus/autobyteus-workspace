import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import UserMessageComponent from '../../UserMessage.vue';
import { applyEarlierHistoryPage } from '~/services/agentStreaming/earlierHistory';
import { buildRecentEventMonitorPresentationWitness, areRecentEventMonitorPresentationWitnessesEqual } from '~/services/eventMonitor/recentEventMonitorPresentationWitness';
import { foldHistory, historyFrame, type HistoryFrame } from '~/test-support/historyFrames';
import type { UserMessage } from '~/types/conversation';

vi.mock('~/stores/fileExplorer', () => ({ useFileExplorerStore: () => ({ openFile: vi.fn(), openFilePreview: vi.fn() }) }));
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({ isEmbeddedWindow: false }) }));
vi.mock('~/stores/workspace', () => ({ useWorkspaceStore: () => ({ activeWorkspace: null }) }));
const uri = '/rest/agent-org-runs/root/agent-runs/task-repeat/context-files/ctx_t__notes.txt';
const reference = { uri, fileType: 'text', fileName: 'accepted label.txt' };
type File = { uri: string; fileType: string; fileName?: string | null };
/** A stored input's history frame (autobyteus-688 C-2). */
const stored = (messageId: string, files: File[] = [reference], ts = 10): HistoryFrame =>
  historyFrame.user({ turnId: `turn-${messageId}`, messageId, content: '', files, ts });
const users = (frames: HistoryFrame[]) => foldHistory('exact-run', frames).state.conversation.messages as UserMessage[];
const witness = (message: UserMessage) => buildRecentEventMonitorPresentationWitness([
  { kind: 'message', key: 'user', messageIndex: 0, message, showsUsage: true },
]);

describe('reopened and earlier-page user file associations use shared UserMessage Open', () => {
  beforeEach(() => { window.open = vi.fn(); setActivePinia(createPinia()); });
  it.each(['reopened', 'earlier page'])('%s displays a file-only label and opens its saved owner, not a selected peer', async source => {
    let message: UserMessage;
    if (source === 'reopened') {
      message = users([stored('m-1')])[0]!;
    } else {
      const view = foldHistory('exact-run', [stored('m-2', [])]);
      applyEarlierHistoryPage(view, { frames: [stored('m-1')], earlier: null });
      message = view.state.conversation.messages[0] as UserMessage;
    }
    const wrapper = mount(UserMessageComponent, { props: { message }, global: { mocks: { $t: (key: string) => key } } });
    expect(wrapper.text()).toContain(reference.fileName);
    expect(message.contextFilePaths![0]).toMatchObject({ locator: uri, type: 'Text', displayName: reference.fileName, phase: 'final' });
    await wrapper.get('button.message-attachment-chip').trigger('click');
    expect(window.open).toHaveBeenCalledExactlyOnceWith('http://localhost:8000' + uri, '_blank', 'noopener,noreferrer');
    wrapper.unmount();
  });

  it('does not merge distinct file identities/types/names; witnesses change for each attachment fact', () => {
    const message = users([stored('m-1')])[0]!;
    for (const change of [{ uri: uri.replace('task-repeat', 'configured') }, { fileType: 'pdf' }, { fileName: 'different.txt' }]) {
      const other = users([stored('m-2', [{ ...reference, ...change }])])[0]!;
      expect(users([stored('m-1'), stored('m-2', [{ ...reference, ...change }])])).toHaveLength(2);
      expect(areRecentEventMonitorPresentationWitnessesEqual(witness(message), witness(other))).toBe(false);
    }
    // The same stored row twice (a repeated frame) is one row.
    expect(users([stored('m-1'), stored('m-1')])).toHaveLength(1);
  });

  it('preserves an image (a stored row\'s media is one of its files), nullable-name/unknown type, and rows without files', () => {
    const [media, unknown, old] = users([
      stored('m-media', [{ uri: '/rest/runs/r/context-files/ctx_i__image.png', fileType: 'image' }], 10),
      stored('m-unknown', [{ uri, fileType: 'unknown', fileName: null }], 11),
      stored('m-old', [], 12),
    ]);
    expect(media!.contextFilePaths).toHaveLength(1);
    expect(media!.contextFilePaths![0].type).toBe('Image');
    expect(unknown!.contextFilePaths![0].type).toBe('Unknown');
    expect(old!.contextFilePaths).toEqual([]);
  });
});
