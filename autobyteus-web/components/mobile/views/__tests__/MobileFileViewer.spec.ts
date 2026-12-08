import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import MobileFileViewer from '../MobileFileViewer.vue';
import type { FileDataType, OpenFileState } from '~/stores/fileExplorerState';

let pinia: Pinia;


function mountSubject(fileState: OpenFileState, path = fileState.path, progress: { loaded: number; total: number | null } | null = null) {
  return mount(MobileFileViewer, {
    props: { path, fileState, openError: null, progress },
    global: {
      plugins: [pinia],
      stubs: {
        FileViewer: {
          props: ['file', 'mode', 'readOnly', 'loading', 'error'],
          template: '<div data-testid="file-viewer-stub">{{ file.type }}:{{ file.url || file.content }}:{{ mode }}:{{ readOnly }}</div>',
        },
      },
    },
  });
}

describe('MobileFileViewer', () => {
  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
  });

  // autobyteus-572 D-4: a node media file loading shows what is loading and how much has arrived; text says "Opening…".
  it.each([
    ['Video', '/w/clip.mp4', 'Loading video'],
    ['Audio', '/w/tone.mp3', 'Loading audio'],
    ['Image', '/w/pic.png', 'Loading file'],
  ] satisfies Array<[FileDataType, string, string]>)('a loading %s node file shows the loading view with its progress', (type, path, label) => {
    const wrapper = mountSubject({ path, type, mode: 'edit', content: null, url: null, contentRevision: 0,
      relativeResourceContext: null, isLoading: true, error: null }, path, { loaded: 2_000_000, total: 8_000_000 });
    const loading = wrapper.get('[data-testid="mobile-file-preview-loading"]');
    expect(loading.attributes('role')).toBe('status');
    expect(loading.text()).toContain(label);
    expect(loading.text()).toContain('2.0 of 8.0 MB');
    expect(loading.text()).not.toContain('Opening…');
  });

  // autobyteus-572 D-7: the viewer's own failure state offers Retry when reading again can help.
  const failed = (path: string, type: FileDataType, retryable: boolean, errorMessage: string) => mount(MobileFileViewer, {
    props: { path, fileState: { path, type, mode: 'edit', content: null, url: null, contentRevision: 0, relativeResourceContext: null, isLoading: false, error: errorMessage },
      openError: null, errorMessage, retryable },
    global: { plugins: [pinia], stubs: { FileViewer: true } },
  });

  it.each([
    ['Video', '/w/gone.mp4', 'This file was not found on the computer.'],
    ['Text', '/w/notes.md', 'The file preview could not be opened.'],
  ] satisfies Array<[FileDataType, string, string]>)('a %s file that failed shows its plain message with Retry, which asks its owner to read it again', async (type, path, message) => {
    const wrapper = failed(path, type, true, message);
    expect(wrapper.get('[data-testid="mobile-file-preview-error"]').text()).toBe(message);
    expect(wrapper.get('[data-testid="mobile-file-preview-error"]').attributes('role')).toBe('alert');
    const retry = wrapper.get('[data-testid="mobile-file-preview-retry"]');
    expect(retry.text()).toBe('Retry');
    expect(retry.classes()).toContain('min-h-[2.75rem]');
    await retry.trigger('click');
    expect(wrapper.emitted('retry')).toHaveLength(1);
    expect(wrapper.find('[data-testid="mobile-file-preview-loading"]').exists()).toBe(false);
  });

  it('a path that is a folder shows its message without Retry', () => {
    const wrapper = failed('/w/reports', 'Text', false, 'This path is a folder, not a file.');
    expect(wrapper.get('[data-testid="mobile-file-preview-error"]').text()).toBe('This path is a folder, not a file.');
    expect(wrapper.find('[data-testid="mobile-file-preview-retry"]').exists()).toBe(false);
  });

  it('a loading text file still says "Opening…"', () => {
    const wrapper = mountSubject({ path: '/w/notes.md', type: 'Text', mode: 'edit', content: null, url: null, contentRevision: 0,
      relativeResourceContext: null, isLoading: true, error: null });
    expect(wrapper.get('[data-testid="mobile-file-preview-loading"]').text()).toBe('Opening…');
  });

  it.each([
    ['Image', 'images/pic.png'],
    ['Image', 'images/diagram.svg'],
    ['Audio', 'audio/clip.mp3'],
    ['Video', 'video/demo.mp4'],
    ['PDF', 'docs/spec.pdf'],
    ['Excel', 'sheets/data.csv'],
  ] satisfies Array<[FileDataType, string]>)('renders protected %s workspace files through the shared read-only FileViewer', (type, path) => {
    const wrapper = mountSubject({
      path,
      type,
      mode: 'preview',
      content: null,
      url: `http://127.0.0.1:4100/rest/workspaces/workspace-1/content?path=${encodeURIComponent(path)}`,
      contentRevision: 0, relativeResourceContext: { kind: 'workspace', workspaceId: 'workspace-1' },
      isLoading: false,
      error: null,
    }, path);

    expect(wrapper.get('[data-testid="mobile-file-preview-content"]').text()).toContain(`${type}:http://127.0.0.1:4100/rest/workspaces/workspace-1/content`);
    expect(wrapper.get('[data-testid="mobile-file-preview-content"]').text()).toContain('edit:true');
    // An opened file has no Attach (DEC-004): the composer's own + attaches.
    expect(wrapper.find('[data-testid="mobile-file-attach"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('Attach');
    expect(wrapper.find('[data-testid="mobile-file-preview-unsupported"]').exists()).toBe(false);
  });

  it('keeps HTML workspace files in raw read-only mode on mobile instead of static iframe preview', () => {
    const wrapper = mountSubject({
      path: 'docs/page.html',
      type: 'Text',
      mode: 'preview',
      content: '<h1>Page</h1>',
      url: null,
      contentRevision: 0, relativeResourceContext: { kind: 'workspace', workspaceId: 'workspace-1' },
      isLoading: false,
      error: null,
    });

    expect(wrapper.get('[data-testid="mobile-file-preview-content"]').text()).toContain('Text:<h1>Page</h1>:edit:true');
  });

  it.each([
    ['loading', { isLoading: true, error: null, type: 'Text' as FileDataType }, 'Opening…'],
    ['an error', { isLoading: false, error: 'boom', type: 'Text' as FileDataType }, 'Couldn’t open this file.'],
    ['an unsupported file', { isLoading: false, error: null, type: 'Unsupported' as FileDataType }, 'This file can’t be shown on the phone.'],
  ])('shows the spec\'s line while %s (TR-019)', (_name, patch, text) => {
    const wrapper = mountSubject({ path: 'docs/a.txt', mode: 'preview', content: '', url: null, contentRevision: 0, relativeResourceContext: null, ...patch } as OpenFileState);
    expect(wrapper.text()).toContain(text);
    expect(wrapper.find('[data-testid="mobile-file-preview-content"]').exists()).toBe(false);
  });

  it('shows a text file of any size in full: no limit, no "too large" state (autobyteus-471 REQ-004)', () => {
    const content = `${'x'.repeat(129_990)}\nLAST-LINE-471`;
    const wrapper = mountSubject({ path: '/w/big.md', type: 'Text', mode: 'preview', content, url: null, contentRevision: 0,
      relativeResourceContext: null, isLoading: false, error: null });
    expect(content.length).toBeGreaterThan(130_000);
    expect(wrapper.get('[data-testid="mobile-file-preview-content"]').text()).toContain('LAST-LINE-471');
    expect(wrapper.text()).not.toMatch(/too large/i);
  });

  it('its bar is ← and the file name', async () => {
    const wrapper = mountSubject({ path: 'docs/notes.md', type: 'Text', mode: 'preview', content: '# a', url: null, contentRevision: 0, relativeResourceContext: null, isLoading: false, error: null });
    expect(wrapper.get('[data-testid="mobile-screen-title"]').text()).toBe('notes.md');
    await wrapper.get('[data-testid="mobile-screen-back"]').trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // autobyteus-101 SR-003: an attached file of any type opens here. A phone browser can download any file it fetched;
  // the phone apps save only PDFs and images (their `saveFile` refuses the rest), so there a file the phone cannot show
  // says so with no Download button, never a button that does nothing. `window.AutoByteusShell` is the app shell.
  describe('Download of a file the phone cannot show (autobyteus-101 SR-003)', () => {
    const loaded = (path: string, type: FileDataType): OpenFileState => ({ path, type, mode: 'edit', content: null,
      url: `blob:http://node/${path}`, contentRevision: 0, relativeResourceContext: null, isLoading: false, error: null });
    const inAppShell = () => {
      (window as unknown as { AutoByteusShell?: unknown }).AutoByteusShell = { postMessage: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };
    };
    afterEach(() => { delete (window as unknown as { AutoByteusShell?: unknown }).AutoByteusShell; });

    it.each(['ctx_a1__app.zip', 'ctx_b2__logs.tar.gz', 'ctx_c3__tool.exe', 'ctx_d4__README.bin'])('in a phone browser %s says it cannot be shown and has Download', (name) => {
      const wrapper = mountSubject(loaded(name, 'Unsupported'));
      expect(wrapper.get('[data-testid="mobile-file-preview-unsupported"]').text()).toBe('This file can’t be shown on the phone.');
      expect(wrapper.get('[data-testid="mobile-file-download"]').attributes('aria-label')).toBe('Download');
    });

    it.each(['ctx_a1__app.zip', 'ctx_c3__tool.exe'])('in the phone apps %s says it cannot be shown with no Download button', (name) => {
      inAppShell();
      const wrapper = mountSubject(loaded(name, 'Unsupported'));
      expect(wrapper.get('[data-testid="mobile-file-preview-unsupported"]').text()).toBe('This file can’t be shown on the phone.');
      expect(wrapper.find('[data-testid="mobile-file-download"]').exists()).toBe(false);
    });

    it.each([
      ['ctx_e5__resume.pdf', 'PDF'],
      ['ctx_f6__shot.png', 'Image'],
    ] satisfies Array<[string, FileDataType]>)('in the phone apps %s keeps its Download button', (name, type) => {
      inAppShell();
      expect(mountSubject(loaded(name, type)).get('[data-testid="mobile-file-download"]').attributes('aria-label')).toBe('Download');
    });
  });
});
