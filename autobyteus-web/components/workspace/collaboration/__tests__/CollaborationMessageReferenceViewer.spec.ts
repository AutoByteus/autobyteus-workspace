import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import CollaborationMessageReferenceViewer from '../CollaborationMessageReferenceViewer.vue';
import { useMobileNodeSessionStore } from '~/stores/mobileNodeSessionStore';
import type { TeamReferenceFileType } from '~/types/teamReferenceFile';
import type { FileDataType } from '~/stores/fileExplorerState';
import { mobileCredentialStorage } from '~/utils/remoteAccess/mobileCredentialStorage';
import type { MobileNodeSession } from '~/types/remoteAccess';

const { determineFileTypeMock } = vi.hoisted(() => ({
  determineFileTypeMock: vi.fn(),
}));

const windowNodeContextStoreMock = {
  getBoundEndpoints: vi.fn(() => ({ rest: 'http://127.0.0.1:4100/rest/' })),
  bindNodeContext: vi.fn(),
};

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => windowNodeContextStoreMock,
}));

vi.mock('~/utils/fileExplorer/fileUtils', () => ({
  determineFileType: determineFileTypeMock,
}));

const labels: Record<string, string> = {
  'workspace.components.workspace.team.TeamCommunicationPanel.loading_reference': 'Loading reference file...',
  'workspace.components.workspace.team.TeamCommunicationPanel.reference_unavailable': 'Reference file unavailable',
  'workspace.components.workspace.team.TeamCommunicationPanel.reference_unavailable_detail': 'The file may have been deleted, moved, or become unreadable.',
  'workspace.components.workspace.team.TeamCommunicationPanel.reference_not_found_detail': "This file's message could not be found in this conversation.",
  'workspace.components.workspace.team.TeamCommunicationPanel.preview': 'Preview',
  'workspace.components.workspace.team.TeamCommunicationPanel.raw': 'Raw',
  'workspace.components.workspace.team.TeamCommunicationPanel.maximize_view': 'Maximize view',
  'workspace.components.workspace.team.TeamCommunicationPanel.restore_view': 'Restore view',
};

const baseReference = {
  referenceId: 'ref:with/slash',
  path: '/tmp/handoff.md',
  type: 'file' as const,
  createdAt: '2026-04-12T10:00:00.000Z',
  updatedAt: '2026-04-12T10:00:00.000Z',
};

const storedSession = (): MobileNodeSession => ({
  entryId: 'mobile-paired-node',
  serverBaseUrl: 'http://127.0.0.1:4100',
  credential: 'mra_secret',
  pairedAt: '2026-05-16T00:00:00.000Z',
  device: {
    deviceId: 'device-1',
    displayName: 'Phone',
    clientFacingBaseUrl: 'http://127.0.0.1:4100',
    connectionWay: null,
    createdAt: '2026-05-16T00:00:00.000Z',
    lastSeenAt: null,
    revokedAt: null,
  },
});

/** How many times the FileViewer stub has mounted (a remount restarts the viewer's player). */
let fileViewerMounts = 0;

const mountSubject = (props: Record<string, unknown> = {}) => mount(CollaborationMessageReferenceViewer, {
  props: {
    contentPath: 'collaboration-messages/agent_team/team%20run%2F1/messages/message%2F1/references/ref%3Awith%2Fslash/content',
    reference: baseReference,
    ...props,
  },
  global: {
    stubs: {
      Icon: true,
      FileViewer: {
        props: ['file', 'error', 'mode'],
        mounted() { fileViewerMounts += 1; },
        template: '<div data-test="file-viewer"><span data-test="type">{{ file.type }}</span><span data-test="content">{{ file.content }}</span><span data-test="url">{{ file.url }}</span><span data-test="mode">{{ mode }}</span><span data-test="error">{{ error }}</span></div>',
      },
    },
    mocks: {
      $t: (key: string) => labels[key] ?? key,
    },
  },
});

describe('CollaborationMessageReferenceViewer.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    window.localStorage.clear();
    vi.clearAllMocks();
    determineFileTypeMock.mockResolvedValue('Text');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  // autobyteus-654 L10: the first render already shows the loading state, never an empty viewer or "unavailable".
  it.each([
    ['video', '/tmp/clip.mp4'],
    ['file', '/tmp/handoff.md'],
  ] as const)('shows the loading state from the first render of a %s reference until its read answers', async (type, path) => {
    let answer: (value: unknown) => void = () => undefined;
    vi.stubGlobal('fetch', vi.fn(() => new Promise((resolve) => { answer = resolve; })));
    const wrapper = mountSubject({ reference: { ...baseReference, type, path } });
    expect(wrapper.text()).toContain('Loading reference file...');
    expect(wrapper.find('[data-test="file-viewer"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('Reference file unavailable');
    await flushPromises();
    expect(wrapper.text()).toContain('Loading reference file...');
    answer({ status: 200, ok: true, text: async () => '# Handoff', body: { cancel: async () => undefined } });
    await flushPromises();
    expect(wrapper.text()).not.toContain('Loading reference file...');
    expect(wrapper.find('[data-test="file-viewer"]').exists()).toBe(true);
  });

  it('fetches text reference bytes from the team-communication message-owned content route', async () => {
    mobileCredentialStorage.save(storedSession());
    useMobileNodeSessionStore().initializeFromStorage();
    vi.stubGlobal('fetch', vi.fn(async () => ({
      status: 200,
      ok: true,
      text: async () => '# Handoff',
    })));

    const wrapper = mountSubject();
    await flushPromises();

    expect(fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:4100/rest/collaboration-messages/agent_team/team%20run%2F1/messages/message%2F1/references/ref%3Awith%2Fslash/content',
      expect.objectContaining({
        cache: 'no-store',
        headers: expect.any(Headers),
      }),
    );
    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect((init?.headers as Headers).get('Authorization')).toBe('Bearer mra_secret');
    expect(wrapper.get('[data-test="content"]').text()).toBe('# Handoff');
  });

  it.each([
    ['image', 'Image', '/tmp/screenshot.png'],
    ['pdf', 'PDF', '/tmp/spec.pdf'],
    ['csv', 'Excel', '/tmp/data.csv'],
    ['excel', 'Excel', '/tmp/report.xlsx'],
  ] satisfies Array<[TeamReferenceFileType, FileDataType, string]>)(
    'fetches %s reference bytes through the authorized route and passes a blob URL to FileViewer',
    async (referenceType, expectedFileType, path) => {
      mobileCredentialStorage.save(storedSession());
      useMobileNodeSessionStore().initializeFromStorage();
      const blob = new Blob(['binary'], { type: 'application/octet-stream' });
      const createObjectURL = vi.fn(() => `blob:${referenceType}-reference`);
      vi.stubGlobal('fetch', vi.fn(async () => ({
        status: 200,
        ok: true,
        blob: async () => blob,
      })));
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        value: createObjectURL,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        configurable: true,
        value: vi.fn(),
      });

      const wrapper = mountSubject({
        contentPath: `collaboration-messages/agent_team/team%20run%2F1/messages/message%2F1/references/${referenceType}-ref/content`,
        reference: {
          ...baseReference,
          referenceId: `${referenceType}-ref`,
          path,
          type: referenceType,
        },
      });
      await flushPromises();

      expect(fetch).toHaveBeenCalledWith(
        `http://127.0.0.1:4100/rest/collaboration-messages/agent_team/team%20run%2F1/messages/message%2F1/references/${referenceType}-ref/content`,
        expect.objectContaining({
          cache: 'no-store',
          headers: expect.any(Headers),
        }),
      );
      const [, init] = vi.mocked(fetch).mock.calls[0];
      expect((init?.headers as Headers).get('Authorization')).toBe('Bearer mra_secret');
      expect(createObjectURL).toHaveBeenCalledWith(blob);
      expect(wrapper.get('[data-test="type"]').text()).toBe(expectedFileType);
      expect(wrapper.get('[data-test="url"]').text()).toBe(`blob:${referenceType}-reference`);
    },
  );

  // autobyteus-642 SR-003 (UC-001): a video or audio reference is not downloaded here. One byte is asked (so a gone
  // reference still says so), and FileViewer gets the route's own URL, which its player streams by range (the desktop
  // element, the phone app's player) or downloads itself (a phone browser).
  it.each([
    ['audio', 'Audio', '/tmp/clip.mp3'],
    ['video', 'Video', '/tmp/demo.mp4'],
  ] satisfies Array<[TeamReferenceFileType, FileDataType, string]>)(
    'asks one byte of a %s reference and passes the route URL itself to FileViewer',
    async (referenceType, expectedFileType, path) => {
      mobileCredentialStorage.save(storedSession());
      useMobileNodeSessionStore().initializeFromStorage();
      const blob = vi.fn();
      const cancel = vi.fn(async () => undefined);
      vi.stubGlobal('fetch', vi.fn(async () => ({ status: 206, ok: true, blob, body: { cancel } })));
      const createObjectURL = vi.fn();
      Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
      const url = `http://127.0.0.1:4100/rest/collaboration-messages/agent_team/team%20run%2F1/messages/message%2F1/references/${referenceType}-ref/content`;

      const wrapper = mountSubject({
        contentPath: `collaboration-messages/agent_team/team%20run%2F1/messages/message%2F1/references/${referenceType}-ref/content`,
        reference: { ...baseReference, referenceId: `${referenceType}-ref`, path, type: referenceType },
      });
      await flushPromises();

      expect(fetch).toHaveBeenCalledTimes(1);
      const [requested, init] = vi.mocked(fetch).mock.calls[0];
      expect(requested).toBe(url);
      expect(init).toMatchObject({ cache: 'no-store' });
      expect((init?.headers as Headers).get('Range')).toBe('bytes=0-0');
      expect((init?.headers as Headers).get('Authorization')).toBe('Bearer mra_secret');
      expect(blob).not.toHaveBeenCalled();
      expect(createObjectURL).not.toHaveBeenCalled();
      expect(cancel).toHaveBeenCalled();
      expect(wrapper.get('[data-test="type"]').text()).toBe(expectedFileType);
      expect(wrapper.get('[data-test="url"]').text()).toBe(url);
    },
  );

  it.each([
    ['REFERENCE_NOT_FOUND', { code: 'REFERENCE_NOT_FOUND' }, "This file's message could not be found in this conversation."],
    ['REFERENCE_CONTENT_UNAVAILABLE', { code: 'REFERENCE_CONTENT_UNAVAILABLE' }, 'deleted, moved, or become unreadable'],
  ])('a video reference whose probe answers 404 %s shows the unavailable state', async (_code, body, detail) => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 404, ok: false, json: async () => body })));
    const wrapper = mountSubject({ reference: { ...baseReference, path: '/tmp/demo.mp4', type: 'video' } });
    await flushPromises();
    expect(wrapper.text()).toContain('Reference file unavailable');
    expect(wrapper.text()).toContain(detail);
    expect(wrapper.find('[data-test="file-viewer"]').exists()).toBe(false);
  });

  // autobyteus-647 D-2 as revised in SR-003 (REQ-002): only an empty file has no byte 0, so a 416 to the media probe
  // (`Range: bytes=0-0`) means an empty file, and the viewer reaches the media player (which reports that it cannot be
  // played). The status alone decides: the desktop renderer calls the node cross-origin and the node exposes no headers,
  // so `Content-Range` reads null there (CRR-001 F-1).
  it('a zero-byte video reference (416 to the probe, Content-Range unreadable) reaches the player, with no error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 416, ok: false, headers: new Headers(), body: { cancel: async () => undefined } })));
    const wrapper = mountSubject({ reference: { ...baseReference, path: '/tmp/empty.mp4', type: 'video' } });
    await flushPromises();
    expect((vi.mocked(fetch).mock.calls[0][1]?.headers as Headers).get('Range')).toBe('bytes=0-0');
    expect(wrapper.get('[data-test="error"]').text()).toBe('');
    expect(wrapper.get('[data-test="type"]').text()).toBe('Video');
    expect(wrapper.get('[data-test="url"]').text()).toContain('/content');
  });

  it('a 416 to a fetch that is not the media probe (no Range sent) is still an error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 416, ok: false, headers: new Headers() })));
    const wrapper = mountSubject({ reference: { ...baseReference, path: '/tmp/notes.txt', type: 'text' } });
    await flushPromises();
    expect((vi.mocked(fetch).mock.calls[0][1]?.headers as Headers | undefined)?.get?.('Range') ?? null).toBeNull();
    expect(wrapper.get('[data-test="error"]').text()).toContain('Failed to fetch reference content (416)');
  });

  it('a video reference whose probe fails otherwise passes the error to FileViewer', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 403, ok: false })));
    const wrapper = mountSubject({ reference: { ...baseReference, path: '/tmp/demo.mp4', type: 'video' } });
    await flushPromises();
    expect(wrapper.get('[data-test="error"]').text()).toContain('Failed to fetch reference content (403)');
    expect(wrapper.get('[data-test="url"]').text()).toBe('');
  });

  // autobyteus-642 CR-002: the phone's message list re-projects every reference as a new object on each message update.
  // An equal new reference neither refetches nor remounts the viewer, whose player in the phone app would open again by
  // itself; a changed file (`updatedAt`) or a re-click (`refreshSignal`) does reload it.
  it('an equal new reference object neither refetches nor remounts the viewer; a new updatedAt or refreshSignal does', async () => {
    const reference = { ...baseReference, path: '/tmp/demo.mp4', type: 'video' as const };
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 206, ok: true, body: { cancel: async () => undefined } })));
    fileViewerMounts = 0;
    const wrapper = mountSubject({ reference, refreshSignal: 0 });
    await flushPromises();
    // The first load renders the viewer before its probe (no URL yet, so no player opens) and again after it.
    const loaded = fileViewerMounts;
    expect(vi.mocked(fetch).mock.calls.length).toBe(1);

    await wrapper.setProps({ reference: { ...reference } });
    await wrapper.setProps({ reference: Object.freeze({ ...reference }) });
    await flushPromises();
    expect({ fetches: vi.mocked(fetch).mock.calls.length, mounts: fileViewerMounts }).toEqual({ fetches: 1, mounts: loaded });

    await wrapper.setProps({ reference: { ...reference, updatedAt: '2026-04-12T10:05:00.000Z' } });
    await flushPromises();
    expect(vi.mocked(fetch).mock.calls.length).toBe(2);
    await wrapper.setProps({ refreshSignal: 1 });
    await flushPromises();
    expect(vi.mocked(fetch).mock.calls.length).toBe(3);
  });

  // autobyteus-615 (REQ-003, AC-004, DEC-003): a 404 reads the node's code; only a missing message or reference reads as
  // such, and a missing file (or an answer without a code) keeps today's text.
  it.each([
    ['a file that is gone (REFERENCE_CONTENT_UNAVAILABLE)', { code: 'REFERENCE_CONTENT_UNAVAILABLE' }, 'deleted, moved, or become unreadable'],
    ['a message or reference not in this conversation (REFERENCE_NOT_FOUND)', { code: 'REFERENCE_NOT_FOUND' }, "This file's message could not be found in this conversation."],
    ['an answer without a code', null, 'deleted, moved, or become unreadable'],
  ])('shows the unavailable state for %s', async (_label, body, detail) => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      status: 404,
      ok: false,
      text: async () => '',
      json: async () => { if (!body) throw new SyntaxError('no JSON body'); return body; },
    })));

    const wrapper = mountSubject();
    await flushPromises();

    expect(wrapper.text()).toContain('Reference file unavailable');
    expect(wrapper.text()).toContain(detail);
    if (body?.code === 'REFERENCE_NOT_FOUND') expect(wrapper.text()).not.toContain('deleted, moved');
  });

  it('uses the shared-policy fallback for an SVG team reference and revokes its blob URL', async () => {
    determineFileTypeMock.mockResolvedValue('Image');
    mobileCredentialStorage.save(storedSession());
    useMobileNodeSessionStore().initializeFromStorage();
    const blob = new Blob(['<svg'], { type: 'image/svg+xml' });
    const createObjectURL = vi.fn(() => 'blob:svg-team-reference');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async () => ({
      status: 200,
      ok: true,
      blob: async () => blob,
    })));
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });

    const wrapper = mountSubject({
      reference: {
        ...baseReference,
        referenceId: 'svg-ref',
        path: '/tmp/DIAGRAM.SVG',
        type: 'file',
      },
    });
    await flushPromises();

    expect(determineFileTypeMock).toHaveBeenCalledWith('/tmp/DIAGRAM.SVG');
    expect(wrapper.get('[data-test="type"]').text()).toBe('Image');
    expect(wrapper.get('[data-test="url"]').text()).toBe('blob:svg-team-reference');
    expect(createObjectURL).toHaveBeenCalledWith(blob);

    wrapper.unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:svg-team-reference');
  });

  it('passes non-404 content failures to FileViewer as a read-only error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      status: 403,
      ok: false,
      text: async () => '',
    })));

    const wrapper = mountSubject();
    await flushPromises();

    expect(wrapper.get('[data-test="error"]').text()).toContain('Failed to fetch reference content (403)');
  });

  it('maximizes and restores the Team Communication reference viewer with Escape', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      status: 200,
      ok: true,
      text: async () => '# Handoff',
    })));

    const wrapper = mountSubject();
    await flushPromises();

    expect(wrapper.get('[data-test="team-reference-viewer-maximize-toggle"]').attributes('title')).toBe('Maximize view');

    await wrapper.get('[data-test="team-reference-viewer-maximize-toggle"]').trigger('click');
    await flushPromises();

    const maximizedShell = document.body.querySelector('[data-test="team-reference-viewer-shell"]');
    const restoreButton = document.body.querySelector('[data-test="team-reference-viewer-maximize-toggle"]');
    expect(maximizedShell?.className).toContain('fixed');
    expect(restoreButton?.getAttribute('title')).toBe('Restore view');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();

    expect(wrapper.get('[data-test="team-reference-viewer-maximize-toggle"]').attributes('title')).toBe('Maximize view');
    expect(wrapper.get('[data-test="team-reference-viewer-shell"]').classes()).not.toContain('fixed');
  });

  it('keeps Raw and Preview controls available and functional while maximized', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      status: 200,
      ok: true,
      text: async () => '# Handoff',
    })));

    const wrapper = mountSubject();
    await flushPromises();

    await wrapper.get('[data-test="team-reference-viewer-maximize-toggle"]').trigger('click');
    await flushPromises();

    const rawButton = document.body.querySelector('button[title="Raw"]');
    const previewButton = document.body.querySelector('button[title="Preview"]');
    expect(rawButton).not.toBeNull();
    expect(previewButton).not.toBeNull();
    expect(document.body.querySelector('[data-test="mode"]')?.textContent).toBe('preview');

    rawButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushPromises();
    expect(document.body.querySelector('[data-test="mode"]')?.textContent).toBe('edit');

    previewButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushPromises();
    expect(document.body.querySelector('[data-test="mode"]')?.textContent).toBe('preview');
  });

  it('can disable rich HTML preview for mobile while keeping raw authorized content', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      status: 200,
      ok: true,
      text: async () => '<h1>Safe raw view</h1>',
    })));

    const wrapper = mountSubject({
      disableRichTextPreview: true,
      reference: {
        ...baseReference,
        referenceId: 'html-ref',
        path: '/tmp/page.html',
      },
    });
    await flushPromises();

    expect(wrapper.get('[data-test="mode"]').text()).toBe('edit');
    expect(wrapper.find('button[title="Preview"]').exists()).toBe(false);
    expect(wrapper.get('[data-test="content"]').text()).toContain('Safe raw view');
  });

  // autobyteus-277 CRR-003 F-04: the phone's reference screen has its own bar; the desktop keeps the header.
  it('shows its header by default, and none when the host has its own bar (hideHeader)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, ok: true, text: async () => '# Handoff' })));
    const desktop = mountSubject();
    await flushPromises();
    expect(desktop.find('[data-test="team-reference-viewer-header"]').exists()).toBe(true);
    const phone = mountSubject({ hideHeader: true, disableRichTextPreview: true });
    await flushPromises();
    expect(phone.find('[data-test="team-reference-viewer-header"]').exists()).toBe(false);
    expect(phone.find('[data-test="team-reference-viewer-maximize-toggle"]').exists()).toBe(false);
    expect(phone.find('[data-test="file-viewer"]').exists()).toBe(true);
  });
});
