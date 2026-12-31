import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick, reactive } from 'vue';
import UserMessage from '../../UserMessage.vue';
import {
  createUploadedContextAttachment,
  createWorkspaceContextAttachment,
  hydrateContextAttachment,
} from '~/utils/contextFiles/contextAttachmentModel';

const fileExplorerStoreMock = reactive({
  openFile: vi.fn(),
  openFilePreview: vi.fn(),
});

const windowNodeContextStoreMock = reactive({
  sharesThisComputersFiles: true,
});

const workspaceStoreMock = reactive({
  activeWorkspace: { workspaceId: 'ws-1' },
});
const windowOpenMock = vi.fn();

vi.mock('~/stores/fileExplorer', () => ({
  useFileExplorerStore: () => fileExplorerStoreMock,
}));

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => windowNodeContextStoreMock,
}));

vi.mock('~/stores/workspace', () => ({
  useWorkspaceStore: () => workspaceStoreMock,
}));

describe('UserMessage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (window as any).electronAPI = {};
    window.open = windowOpenMock as typeof window.open;
    windowOpenMock.mockReset();
  });

  // autobyteus-677 W-2 and autobyteus-685 D2: who wrote the message, from its peer-owner mark and the run's node. On a run
  // another node runs, only this node can have posted (`admitsOwner`, RC-35), so the mark means this node's person.
  it.each([
    ['a run of this node, unmarked', undefined, undefined, 'You', '/me.png', null],
    ['a run of this node, marked', 'studio', undefined, 'Owner of node studio', null, 'studio'],
    ['a peer run, marked (this node\'s owner wrote it)', 'alpha-as-studio-names-it', 'studio', 'You', '/me.png', null],
    ['a peer run, unmarked (the run\'s node\'s owner wrote it)', undefined, 'studio', 'Owner of node studio', null, 'studio'],
    ['a peer run, a blank mark (unmarked)', '  ', 'studio', 'Owner of node studio', null, 'studio'],
  ] as const)('%s', (_case, peerOwnerNode, peerRunNode, name, avatarUrl, ownerAttr) => {
    const wrapper = mount(UserMessage, {
      props: { message: { type: 'user', text: 'status?', timestamp: new Date(), ...(peerOwnerNode !== undefined ? { peerOwnerNode } : {}) } as any,
        userDisplayName: 'You', userAvatarUrl: '/me.png', peerRunNode },
      global: { stubs: { PersonAvatar: true } },
    });
    const avatar = wrapper.findComponent({ name: 'PersonAvatar' });
    expect(avatar.props('label')).toBe(name);
    expect(avatar.props('avatarUrl')).toBe(avatarUrl);
    expect(avatar.attributes('data-peer-owner-node')).toBe(ownerAttr ?? undefined);
    expect(wrapper.get('.conv-speaker').text()).toBe(name);
  });

  it('projects held and queued status without replacing content or retaining a stale badge', async () => {
    const message: any = { type:'user', text:'Original request', timestamp:new Date(),
      pendingInput:{ state:'held', sequence:1, turnId:'A' } };
    const wrapper=mount(UserMessage,{props:{message},global:{mocks:{$t:(key:string)=>key}}});
    expect(wrapper.get('[role="status"]').text()).toContain('.compaction_held');
    expect(wrapper.text()).toContain('Original request');
    await wrapper.setProps({message:{...message,pendingInput:{...message.pendingInput,state:'queued'}}});
    expect(wrapper.get('[role="status"]').text()).toContain('.queued');
    await wrapper.setProps({message:{...message,pendingInput:{...message.pendingInput,state:'forwarded'}}});
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
    await wrapper.setProps({message:{...message,pendingInput:undefined}});
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
  });

  it('renders uploaded image attachments as thumbnails, routes thumbnail clicks into the file viewer, and falls back to a chip on preview failure', async () => {
    const uploadedImage = createUploadedContextAttachment({
      storedFilename: 'ctx_upload__proof.png',
      locator: 'https://node.example/rest/runs/run-1/context-files/ctx_upload__proof.png',
      displayName: 'proof.png',
      phase: 'final',
      type: 'Image',
    });

    const wrapper = mount(UserMessage, {
      props: {
        message: {
          type: 'user',
          text: 'Here is the context',
          timestamp: new Date(),
          contextFilePaths: [
            uploadedImage,
            createWorkspaceContextAttachment('/Users/normy/project/notes.txt', 'Text'),
          ],
        },
      },
      global: {
        mocks: {
          $t: (key: string) => key,
        },
      },
    });

    const thumbnail = wrapper.find('img.message-attachment-thumbnail');
    expect(thumbnail.exists()).toBe(true);
    expect(thumbnail.attributes('src')).toBe('https://node.example/rest/runs/run-1/context-files/ctx_upload__proof.png');
    expect(wrapper.text()).toContain('notes.txt');

    await wrapper.find('button.message-attachment-thumbnail-button').trigger('click');
    expect(fileExplorerStoreMock.openFilePreview).toHaveBeenCalledWith(
      'https://node.example/rest/runs/run-1/context-files/ctx_upload__proof.png',
      'ws-1',
      { accessIntent: { source: 'context-file', readOnly: true } },
    );
    expect(fileExplorerStoreMock.openFile).not.toHaveBeenCalledWith(
      'https://node.example/rest/runs/run-1/context-files/ctx_upload__proof.png',
      'ws-1',
    );

    const chipButtons = wrapper.findAll('button.message-attachment-chip');
    await chipButtons[0]?.trigger('click');
    expect(fileExplorerStoreMock.openFile).toHaveBeenCalledWith('/Users/normy/project/notes.txt', 'ws-1');

    await thumbnail.trigger('error');
    await nextTick();

    expect(wrapper.find('img.message-attachment-thumbnail').exists()).toBe(false);
    expect(wrapper.text()).toContain('proof.png');

    await wrapper.findAll('button.message-attachment-chip')[0]?.trigger('click');
    expect(windowOpenMock).toHaveBeenCalledWith(
      'https://node.example/rest/runs/run-1/context-files/ctx_upload__proof.png',
      '_blank',
      'noopener,noreferrer',
    );
  });

  it('renders unsupported local-file metadata as a non-interactive label chip', async () => {
    const unsupported = hydrateContextAttachment({
      locator: 'local-file://opaque/image.png',
      type: 'Image',
      displayName: 'opaque image.png',
    });
    const wrapper = mount(UserMessage, {
      props: {
        message: {
          type: 'user',
          text: 'Keep the label only',
          timestamp: new Date(),
          contextFilePaths: [unsupported],
        },
      },
      global: { mocks: { $t: (key: string) => key } },
    });

    expect(wrapper.text()).toContain('opaque image.png');
    expect(wrapper.find('span.message-attachment-chip').exists()).toBe(true);
    expect(wrapper.find('button.message-attachment-chip').exists()).toBe(false);
    expect(wrapper.find('img.message-attachment-thumbnail').exists()).toBe(false);
    expect(fileExplorerStoreMock.openFile).not.toHaveBeenCalled();
    expect(fileExplorerStoreMock.openFilePreview).not.toHaveBeenCalled();
    expect(windowOpenMock).not.toHaveBeenCalled();
  });

  it('renders skill tags as chips with the exact sent text in the tooltip and shows only the user text', () => {
    const sent = 'Use these skills for this request: skill-optimizer, writer.\n\nHelp me tune this.';
    const wrapper = mount(UserMessage, {
      props: { message: { type: 'user', text: sent, timestamp: new Date(), contextFilePaths: [] } },
      global: { mocks: { $t: (key: string) => key } },
    });

    const chips = wrapper.get('[data-test="skill-request-chips"]');
    expect(chips.text()).toContain('/skill-optimizer');
    expect(chips.text()).toContain('/writer');
    const tooltip = wrapper.get('[data-test="skill-request-sent-as"]');
    expect(tooltip.attributes('role')).toBe('tooltip');
    expect(tooltip.find('.whitespace-pre-wrap').text()).toBe(sent);
    expect(chips.attributes('aria-describedby')).toBe(tooltip.attributes('id'));
    expect(wrapper.text()).toContain('Help me tune this.');
  });

  it('renders a tags-only message as chips without an empty text block', () => {
    const wrapper = mount(UserMessage, {
      props: { message: { type: 'user', text: 'Use the writer skill for this request.', timestamp: new Date(), contextFilePaths: [] } },
      global: { mocks: { $t: (key: string) => key } },
    });

    expect(wrapper.get('[data-test="skill-request-chips"]').text()).toContain('/writer');
    expect(wrapper.findAll('.leading-6.text-gray-900')).toHaveLength(0);
  });

  it('renders plain messages unchanged', () => {
    const wrapper = mount(UserMessage, {
      props: { message: { type: 'user', text: 'Just text', timestamp: new Date(), contextFilePaths: [] } },
      global: { mocks: { $t: (key: string) => key } },
    });

    expect(wrapper.find('[data-test="skill-request-chips"]').exists()).toBe(false);
    expect(wrapper.text()).toContain('Just text');
  });

  // autobyteus-83 REQ-011: the next message typed after a Settings switch carried the hand-over; the row shows what was typed.
  it('shows the message as typed, with the hand-over it carried under "Show the full message"; a message without one has no toggle', () => {
    const HANDOVER = '[Platform notice — runtime changed]\n\nYour earlier work is in the journals.';
    const mountMessage = (preface?: string) => mount(UserMessage, {
      props: { message: { type: 'user', text: 'Carry on.', timestamp: new Date(), contextFilePaths: [], ...(preface ? { preface } : {}) } },
      global: { mocks: { $t: (key: string) => key } },
    });
    const withPreface = mountMessage(HANDOVER);
    expect(withPreface.text()).toContain('Carry on.');
    expect(withPreface.get('[data-testid="full-message-text"]').text()).toBe(`${HANDOVER}\n\nCarry on.`);
    expect(mountMessage().find('[data-testid="full-message"]').exists()).toBe(false);
  });

  it('shapes a message with a very long unbroken run cheaply, and leaves prose as it is (autobyteus-358 DS-007)', () => {
    const token = 'QmFzZTY0'.repeat(200);
    const long = mount(UserMessage, { props: { message: { type: 'user', text: `Decode ${token}`, timestamp: new Date() } as any },
      global: { mocks: { $t: (key: string) => key } } });
    const prose = mount(UserMessage, { props: { message: { type: 'user', text: 'Please review the plan. '.repeat(300), timestamp: new Date() } as any },
      global: { mocks: { $t: (key: string) => key } } });
    expect(long.find('.whitespace-pre-wrap').classes()).toContain('long-unbroken-text');
    expect(long.text()).toContain(token); // the text itself is unchanged
    expect(prose.find('.whitespace-pre-wrap').classes()).not.toContain('long-unbroken-text');
  });
});

it.each([
  ['', ['Bath', null, 'May'], ['1.Bath','2.No answer','3.May']],
  ['Also', ['Bath', null, 'May'], ['1.Bath','3.May']],
  ['', [null, null], ['No answer']],
  ['', ['Bath'], ['Bath']],
] as const)('shows just the answers with their original places beside "%s": %j', (words, parts, expected) => {
  const blocks = parts.map(answer => '> Original question?\n' + (answer ?? '(no answer)'));
  const text = (words ? words + '\n\n' : '') + '[Answers to your request_user_action]\n' + blocks.join('\n\n');
  const wrapper = mount(UserMessage, {
    props: { message: { type: 'user', text, timestamp: new Date() }, userDisplayName: 'You' },
    global: { stubs: { PersonAvatar: true } },
  });
  const result = wrapper.get('[data-testid=user-request-answer]');
  expect(result.findAll('li,p').map(row => row.text())).toEqual(expected);
  expect(wrapper.text()).not.toContain('Original question');
  expect(wrapper.text()).not.toContain('request_user_action');
  if (words) expect(wrapper.text().endsWith(words)).toBe(true);
});
