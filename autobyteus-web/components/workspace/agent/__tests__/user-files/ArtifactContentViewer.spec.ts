import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, reactive } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import ArtifactContentViewer from '../../ArtifactContentViewer.vue';
import {
  toAgentArtifactViewerItem,
  type ArtifactViewerItem,
} from '../../artifactViewerItem';
import { useFileContentDisplayModeStore } from '~/stores/fileContentDisplayMode';
import type { AgentRunReadSubject } from '~/types/agent/agentRunReadSubject';

const {
  determineFileTypeMock,
  mockWindowNodeContextStore,
  createObjectURLMock,
  revokeObjectURLMock,
} = vi.hoisted(() => ({
  determineFileTypeMock: vi.fn(),
  mockWindowNodeContextStore: {
    getBoundEndpoints: vi.fn(() => ({ rest: 'http://localhost:3000/rest' })),
  },
  createObjectURLMock: vi.fn(() => 'blob:artifact-preview'),
  revokeObjectURLMock: vi.fn(),
}));

vi.mock('~/components/fileExplorer/FileViewer.vue', () => ({
  default: {
    name: 'FileViewer',
    props: ['file', 'mode', 'readOnly', 'error'],
    template:
      '<div data-testid="file-viewer" :data-file-type="file.type" :data-url="file.url || null" :data-read-only="String(readOnly)">{{ (file.content || file.url || "") + "||" + (error || "") }}</div>',
  },
}));

vi.mock('~/utils/fileExplorer/fileUtils', () => ({
  determineFileType: determineFileTypeMock,
}));

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => mockWindowNodeContextStore,
}));

describe('ArtifactContentViewer', () => {
  const mountedWrappers: Array<ReturnType<typeof mount>> = [];
  const defaultArtifact = {
    id: 'agent-1:src/test.md',
    runId: 'agent-1',
    path: 'src/test.md',
    type: 'file',
    status: 'streaming',
    sourceTool: 'write_file',
    content: '# Hello',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const toViewerItem = (artifact: any): ArtifactViewerItem | null => {
    if (!artifact) {
      return null;
    }
    if (artifact.kind === 'agent') {
      return artifact;
    }
    return toAgentArtifactViewerItem(artifact);
  };

  const runSubject: AgentRunReadSubject = { kind: 'run', runId: 'agent-1' };

  const mountComponent = (artifact: any, refreshSignal = 0, readSubject: AgentRunReadSubject | null = runSubject) =>
    mountedWrappers[mountedWrappers.length] = mount(ArtifactContentViewer, {
      props: { artifact: toViewerItem(artifact), readSubject, refreshSignal },
      global: {
        stubs: {
          Icon: true,
        },
      },
    });

  const mountReactiveHost = (artifact: any, refreshSignal = 0, readSubject: AgentRunReadSubject | null = runSubject) => {
    const state = reactive({
      artifact: toViewerItem(artifact),
      readSubject,
      refreshSignal,
    });

    const wrapper = mount(defineComponent({
      components: { ArtifactContentViewer },
      setup: () => ({ state }),
      template: `
        <ArtifactContentViewer
          :artifact="state.artifact"
          :read-subject="state.readSubject"
          :refresh-signal="state.refreshSignal"
        />
      `,
    }), {
      global: {
        stubs: {
          Icon: true,
        },
      },
    });

    mountedWrappers.push(wrapper);
    return { wrapper, state };
  };

  beforeEach(() => {
    setActivePinia(createPinia());
    determineFileTypeMock.mockReset();
    determineFileTypeMock.mockResolvedValue('Text');
    mockWindowNodeContextStore.getBoundEndpoints.mockReset();
    mockWindowNodeContextStore.getBoundEndpoints.mockReturnValue({ rest: 'http://localhost:3000/rest' });
    createObjectURLMock.mockReset();
    createObjectURLMock.mockReturnValue('blob:artifact-preview');
    revokeObjectURLMock.mockReset();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURLMock,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURLMock,
    });
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    while (mountedWrappers.length > 0) {
      mountedWrappers.pop()?.unmount();
    }
    document.body.innerHTML = '';
  });

  it('defaults to edit mode when artifact is streaming', async () => {
    const wrapper = mountComponent({ ...defaultArtifact, status: 'streaming' });
    await flushPromises();

    expect((wrapper.vm as any).viewMode).toBe('edit');
  });

  it('uses buffered write_file content and skips server fetch before availability', async () => {
    const fetchMock = vi.mocked(global.fetch);
    const wrapper = mountComponent({
      ...defaultArtifact,
      status: 'pending',
      sourceTool: 'write_file',
      content: 'buffered draft',
    });

    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('buffered draft');
    expect((wrapper.vm as any).viewMode).toBe('edit');
  });

  it('fetches available text artifacts from the run-scoped server route', async () => {
    const fetchMock = vi.mocked(global.fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => 'updated artifact content',
    } as Response);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: 'src/test.md',
      status: 'available',
      sourceTool: 'edit_file',
      content: 'stale local copy',
    });

    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/rest/runs/agent-1/file-change-content?path=src%2Ftest.md',
      { cache: 'no-store', headers: expect.any(Headers) },
    );
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('updated artifact content');
    expect((wrapper.vm as any).viewMode).toBe('preview');
  });

  it('fetches external absolute edit_file paths from the run-scoped server route', async () => {
    const fetchMock = vi.mocked(global.fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => 'downloads file content',
    } as Response);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/apply_patch_test.txt',
      status: 'available',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/rest/runs/agent-1/file-change-content?path=%2FUsers%2Fnormy%2FDownloads%2Fapply_patch_test.txt',
      { cache: 'no-store', headers: expect.any(Headers) },
    );
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('downloads file content');
  });

  it.each([
    [{ kind: 'teamMember', teamRunId: 'team-1', memberAddress: '/lead', agentRunId: 'agent-1' },
      'http://localhost:3000/rest/team-runs/team-1/agent-runs/agent-1/file-change-content?path=docs%2Fa.md'],
    [{ kind: 'agentOrgMember', orgRunId: 'org-1', memberAddress: '/research/writer', agentRunId: 'agent-1' },
      'http://localhost:3000/rest/agent-org-runs/org-1/agent-runs/agent-1/file-change-content?memberAddress=%2Fresearch%2Fwriter&path=docs%2Fa.md'],
  ] as Array<[AgentRunReadSubject, string]>)('reads a %o member artifact through its owner route', async (subject, url) => {
    const fetchMock = vi.mocked(global.fetch);
    fetchMock.mockResolvedValue({ ok: true, status: 200, text: async () => 'member content' } as Response);

    const wrapper = mountComponent({ ...defaultArtifact, path: 'docs/a.md', status: 'available', sourceTool: 'edit_file' }, 0, subject);
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(url, { cache: 'no-store', headers: expect.any(Headers) });
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('member content');
  });

  it("CR-461-099: a peer's run keeps its files on its node: no content is requested here", async () => {
    const fetchMock = vi.mocked(global.fetch);
    mountComponent({ ...defaultArtifact, path: 'docs/a.md', status: 'available', sourceTool: 'edit_file' }, 0,
      { kind: 'peerRun', nodeId: 'node-b', runId: 'studio-team', agentRunId: 'agent-1' });
    await flushPromises();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requests nothing while the owner subject names another run or is missing, then reads once it matches', async () => {
    const fetchMock = vi.mocked(global.fetch);
    const { wrapper, state } = mountReactiveHost(
      { ...defaultArtifact, path: 'docs/a.md', status: 'available', sourceTool: 'edit_file' },
      0,
      { kind: 'teamMember', teamRunId: 'team-1', memberAddress: '/other', agentRunId: 'agent-2' },
    );
    await flushPromises();
    expect(fetchMock).not.toHaveBeenCalled();

    state.readSubject = null;
    await flushPromises();
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue({ ok: true, status: 200, text: async () => 'matched content' } as Response);
    state.readSubject = { kind: 'teamMember', teamRunId: 'team-1', memberAddress: '/lead', agentRunId: 'agent-1' };
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      'http://localhost:3000/rest/team-runs/team-1/agent-runs/agent-1/file-change-content?path=docs%2Fa.md',
      { cache: 'no-store', headers: expect.any(Headers) },
    );
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('matched content');
  });

  it('keeps edit_file blank until a server-backed fetch URL is available, then refetches after path updates', async () => {
    const fetchMock = vi.mocked(global.fetch);
    const { wrapper, state } = mountReactiveHost(reactive({
      ...defaultArtifact,
      path: '',
      status: 'pending',
      sourceTool: 'edit_file',
      content: '@@ -1 +1 @@',
    }));

    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Content not available yet');
    expect(wrapper.text()).not.toContain('@@ -1 +1 @@');

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => 'workspace-backed content',
    } as Response);

    const artifact = state.artifact;
    if (!artifact) throw new Error('the host shows an artifact');
    artifact.path = '/Users/normy/Downloads/apply_patch_test.txt';
    artifact.status = 'available';
    artifact.updatedAt = new Date(Date.now() + 1_000).toISOString();

    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/rest/runs/agent-1/file-change-content?path=%2FUsers%2Fnormy%2FDownloads%2Fapply_patch_test.txt',
      { cache: 'no-store', headers: expect.any(Headers) },
    );
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('workspace-backed content');
  });

  it('does not prepend an extra slash for absolute artifact paths in the header', async () => {
    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/apply_patch_test.txt',
      status: 'available',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    const headerPath = wrapper.get('[data-testid="artifact-path-display"]').text();
    expect(headerPath).toBe('/Users/normy/Downloads/apply_patch_test.txt');
    expect(headerPath.startsWith('//')).toBe(false);
    expect(wrapper.text()).not.toContain('//Users/normy/Downloads/apply_patch_test.txt');
  });

  it('shows a maximize button and restores from maximized mode with Escape', async () => {
    const wrapper = mountComponent({
      ...defaultArtifact,
      status: 'available',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    expect(wrapper.get('[data-testid="artifact-viewer-zen-toggle"]').attributes('title')).toBe('Maximize view');

    await wrapper.get('[data-testid="artifact-viewer-zen-toggle"]').trigger('click');
    await flushPromises();

    const maximizedShell = document.body.querySelector('[data-testid="artifact-content-viewer-shell"]');
    const restoreButton = document.body.querySelector('[data-testid="artifact-viewer-zen-toggle"]');
    expect(maximizedShell?.className).toContain('fixed');
    expect(restoreButton?.getAttribute('title')).toBe('Restore view');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();

    expect(wrapper.get('[data-testid="artifact-viewer-zen-toggle"]').attributes('title')).toBe('Maximize view');
    expect(wrapper.get('[data-testid="artifact-content-viewer-shell"]').classes()).not.toContain('fixed');
  });

  it('keeps edit and preview controls available while maximized', async () => {
    const wrapper = mountComponent({
      ...defaultArtifact,
      status: 'available',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    await wrapper.get('button[title*="Edit"]').trigger('click');
    await wrapper.get('[data-testid="artifact-viewer-zen-toggle"]').trigger('click');
    await flushPromises();

    expect(document.body.querySelector('button[title*="Edit"]')).not.toBeNull();
    expect(document.body.querySelector('button[title*="Preview"]')).not.toBeNull();
  });

  // DC-011 (autobyteus-279, REQ-010): the phone shows an artifact read only: no Edit Mode / Preview switch.
  it('offers no Edit Mode or Preview switch when shown preview only, and offers both otherwise', async () => {
    const artifact = { ...defaultArtifact, status: 'available', sourceTool: 'edit_file' };
    const desktop = mountComponent(artifact);
    await flushPromises();
    expect(desktop.find('button[title*="Edit"]').exists()).toBe(true);
    const phone = mount(ArtifactContentViewer, {
      props: { artifact: toViewerItem(artifact), readSubject: runSubject, refreshSignal: 0, previewOnly: true },
      global: { stubs: { Icon: true } },
    });
    mountedWrappers[mountedWrappers.length] = phone;
    await flushPromises();
    expect(phone.find('button[title*="Edit"]').exists()).toBe(false);
    expect(phone.find('button[title*="Preview"]').exists()).toBe(false);
  });

  it('does not inherit maximize state from the file explorer viewer', async () => {
    const fileContentDisplayModeStore = useFileContentDisplayModeStore();
    fileContentDisplayModeStore.toggleZenMode();

    const wrapper = mountComponent({
      ...defaultArtifact,
      status: 'available',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    expect(wrapper.get('[data-testid="artifact-viewer-zen-toggle"]').attributes('title')).toBe('Maximize view');
    expect(wrapper.get('[data-testid="artifact-content-viewer-shell"]').classes()).not.toContain('fixed');
  });

  it('shows deleted state when the server artifact route returns 404', async () => {
    const fetchMock = vi.mocked(global.fetch);
    fetchMock.mockResolvedValue({
      ok: false,
      status: 404,
      text: async () => '',
    } as Response);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/missing.txt',
      status: 'available',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    expect(wrapper.text()).toContain('File not found');
  });

  it('shows a pending state for edit_file rows that are not available yet', async () => {
    const fetchMock = vi.mocked(global.fetch);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/pending.txt',
      status: 'pending',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Content not available yet');
    expect(wrapper.text()).not.toContain('File not found');
  });

  it('shows a pending state when the server reports content is not ready yet', async () => {
    const fetchMock = vi.mocked(global.fetch);
    fetchMock.mockResolvedValue({
      ok: false,
      status: 409,
      text: async () => '',
    } as Response);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/pending.txt',
      status: 'available',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Content not available yet');
    expect(wrapper.text()).not.toContain('File not found');
  });

  it('shows an explicit failure error for failed file-change rows', async () => {
    const fetchMock = vi.mocked(global.fetch);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/failed.txt',
      status: 'failed',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain(
      'This file change failed before the final content could be captured.',
    );
    expect(wrapper.text()).not.toContain('Content not available yet');
  });

  it('does not render buffered draft text for failed write_file rows', async () => {
    const fetchMock = vi.mocked(global.fetch);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/failed-write.txt',
      status: 'failed',
      sourceTool: 'write_file',
      content: 'draft that should not be shown',
    });

    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain(
      'This file change failed before the final content could be captured.',
    );
    expect(wrapper.find('[data-testid="file-viewer"]').text()).not.toContain(
      'draft that should not be shown',
    );
  });

  it('surfaces fetch errors for non-404 failures', async () => {
    const fetchMock = vi.mocked(global.fetch);
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => '',
    } as Response);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/apply_patch_test.txt',
      status: 'available',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('Failed to fetch content (500)');
  });

  it('renders an available SVG artifact through the metadata-first Image path and revokes its blob URL', async () => {
    const fetchMock = vi.mocked(global.fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      blob: async () => new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'], { type: 'image/svg+xml' }),
    } as Response);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: 'assets/diagram.SVG',
      type: 'image',
      status: 'available',
      sourceTool: 'generated_output',
      content: undefined,
    });

    await flushPromises();

    expect(determineFileTypeMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/rest/runs/agent-1/file-change-content?path=assets%2Fdiagram.SVG',
      { cache: 'no-store', headers: expect.any(Headers) },
    );
    expect(wrapper.find('[data-testid="file-viewer"]').attributes('data-file-type')).toBe('Image');
    expect(wrapper.find('[data-testid="file-viewer"]').attributes('data-url')).toBe('blob:artifact-preview');
    expect(wrapper.find('[data-testid="file-viewer"]').attributes('data-read-only')).toBe('true');

    wrapper.unmount();
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:artifact-preview');
  });

  it('renders an available SVG artifact through the shared-policy fallback path', async () => {
    const fetchMock = vi.mocked(global.fetch);
    determineFileTypeMock.mockResolvedValue('Image');
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      blob: async () => new Blob(['<svg'], { type: 'image/svg+xml' }),
    } as Response);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: 'assets/fallback.svg',
      type: 'file',
      status: 'available',
      sourceTool: 'edit_file',
      content: undefined,
    });

    await flushPromises();

    expect(determineFileTypeMock).toHaveBeenCalledWith('assets/fallback.svg');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/rest/runs/agent-1/file-change-content?path=assets%2Ffallback.svg',
      { cache: 'no-store', headers: expect.any(Headers) },
    );
    expect(wrapper.find('[data-testid="file-viewer"]').attributes('data-file-type')).toBe('Image');
    expect(wrapper.find('[data-testid="file-viewer"]').attributes('data-url')).toBe('blob:artifact-preview');
    expect(wrapper.find('[data-testid="file-viewer"]').attributes('data-read-only')).toBe('true');

    wrapper.unmount();
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:artifact-preview');
  });

  it('retries server fetch when the refresh signal changes', async () => {
    const fetchMock = vi.mocked(global.fetch);
    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => '',
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => 'retried artifact content',
      } as Response);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/apply_patch_test.txt',
      status: 'available',
      sourceTool: 'edit_file',
    });

    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('Failed to fetch content (500)');

    await wrapper.setProps({ refreshSignal: 1 });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('retried artifact content');
  });

  it('fetches binary file-change content and resolves an object URL for media previews', async () => {
    const fetchMock = vi.mocked(global.fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      blob: async () => new Blob(['image-bytes'], { type: 'image/png' }),
    } as Response);

    const wrapper = mountComponent({
      ...defaultArtifact,
      path: '/Users/normy/Downloads/image.png',
      type: 'image',
      status: 'available',
      sourceTool: 'generated_output',
      content: undefined,
    });

    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/rest/runs/agent-1/file-change-content?path=%2FUsers%2Fnormy%2FDownloads%2Fimage.png',
      { cache: 'no-store', headers: expect.any(Headers) },
    );
    expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    expect(wrapper.find('[data-testid="file-viewer"]').text()).toContain('blob:artifact-preview');

    wrapper.unmount();
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:artifact-preview');
  });
});
