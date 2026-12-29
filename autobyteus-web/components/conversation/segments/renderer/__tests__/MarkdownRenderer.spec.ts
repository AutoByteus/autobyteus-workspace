import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, reactive } from 'vue';
import MarkdownRenderer from '~/components/conversation/segments/renderer/MarkdownRenderer.vue';
import MermaidDiagram from '~/components/conversation/segments/renderer/MermaidDiagram.vue';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { useMobileNodeSessionStore } from '~/stores/mobileNodeSessionStore';
import type { MobileNodeSession } from '~/types/remoteAccess';
import { RUN_VIEW_FILES_KEY } from '~/composables/remoteRuns/remoteRunFile';
import { provideKeepPlace } from '~/composables/workspace/useKeepPlace';
import { stubImageLoading } from '~/test-support/imageLoading';

// Mock components
vi.mock('~/components/conversation/segments/renderer/MermaidDiagram.vue', () => ({
  default: {
    name: 'MermaidDiagram',
    template: `
      <div class="mermaid-diagram-mock">
        <button class="viewer-link-mock" @click="$emit('external-link', 'https://example.com/diagram')"></button>
        <svg xmlns:xlink="http://www.w3.org/1999/xlink">
          <a class="inline-mermaid-xlink" xlink:href="https://example.com/inline-mermaid"><text>linked node</text></a>
          <a class="inline-native-link" href="mailto:hello@example.com"><text>email node</text></a>
        </svg>
      </div>
    `,
    props: ['content'],
    emits: ['external-link'],
  }
}));

const phoneSession: MobileNodeSession = {
  entryId: 'mobile-paired-node',
  serverBaseUrl: 'http://node.example',
  credential: 'credential-a',
  pairedAt: '2026-07-12T00:00:00.000Z',
  device: {
    deviceId: 'device-1',
    displayName: 'Phone',
    clientFacingBaseUrl: 'http://node.example',
    connectionWay: null,
    createdAt: '2026-07-12T00:00:00.000Z',
    lastSeenAt: null,
    revokedAt: null,
  },
};

describe('MarkdownRenderer', () => {
  let pinia: Pinia;

  beforeEach(() => {
    vi.clearAllMocks();
    pinia = createPinia();
    setActivePinia(pinia);
    stubImageLoading(() => 'load');
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should render markdown content correctly', () => {
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '# Hello World'
      },
      global: { plugins: [pinia] },
    });

    expect(wrapper.html()).toContain('<h1 id="user-content-hello-world">Hello World</h1>');
  });

  it('keeps the generic renderer inert and enables scoped file actions only when opted in', async () => {
    const generic = mount(MarkdownRenderer, {
      props: { content: '/tmp/result.md' },
      global: { plugins: [pinia] },
    });
    expect(generic.find('[data-event-monitor-file-action-id]').exists()).toBe(false);

    const monitor = mount(MarkdownRenderer, {
      props: {
        content: '[result.md](/tmp/result.md) and `/tmp/inline.txt`\n\n```text\n/tmp/fenced.csv\n```',
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();
    expect(monitor.findAll('[data-event-monitor-file-action-id]')).toHaveLength(3);
    expect(monitor.text()).toContain('/tmp/inline.txt');
    expect(monitor.text()).toContain('/tmp/fenced.csv');
    expect(monitor.find('code').text()).toBe('/tmp/inline.txt');
  });

  it('emits the raw-token action on explicit click without classifying anchor.href', async () => {
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '[report.md](/Users/name/report.md), /tmp/result.png',
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    const controls = wrapper.findAll('[data-event-monitor-file-action-id]');
    await controls[0].trigger('click');
    const action = wrapper.emitted('file-path-action')?.[0]?.[0] as { normalizedCandidate: string };
    expect(action.normalizedCandidate).toBe('/Users/name/report.md');
    expect(wrapper.find('a').attributes('href')).toBe('#');
  });

  it('decodes encoded POSIX and Windows link destinations while retaining source text', async () => {
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '[posix](/tmp/my%20file.md) [windows](C%3A%5CWork%5Cmy%20report.md)',
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    const controls = wrapper.findAll('[data-event-monitor-file-action-id]');
    await controls[0].trigger('click');
    await controls[1].trigger('click');
    const actions = wrapper.emitted('file-path-action')?.map((entry) => entry[0] as { normalizedCandidate: string });
    expect(actions).toEqual([
      expect.objectContaining({ normalizedCandidate: '/tmp/my file.md' }),
      expect.objectContaining({ normalizedCandidate: 'C:/Work/my report.md' }),
    ]);
    expect(wrapper.text()).toContain('posix');
    expect(wrapper.text()).toContain('windows');
  });

  it('renders valid file URIs as authored-label actions with raw provenance', async () => {
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '[requirements.md](file:///tmp/requirements.md) [report.md](file:///C:/Work/report.md)',
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    const controls = wrapper.findAll('[data-event-monitor-file-action-id]');
    expect(controls).toHaveLength(2);
    expect(controls.map((control) => control.text())).toEqual(['requirements.md', 'report.md']);
    expect(controls[0].attributes('aria-label')).toContain('Open');
    expect(controls[0].attributes('title')).toBe('/tmp/requirements.md');
    expect(wrapper.html()).not.toContain('file:///tmp/requirements.md');
    expect(wrapper.html()).not.toContain('file:///C:/Work/report.md');

    await controls[0].trigger('click');
    expect(wrapper.emitted('file-path-action')?.[0]?.[0]).toEqual(expect.objectContaining({
      rawCandidate: 'file:///tmp/requirements.md',
      rawDestination: 'file:///tmp/requirements.md',
      normalizedCandidate: '/tmp/requirements.md',
      sourceKind: 'markdown-link',
    }));
  });

  it('neutralizes invalid and unsupported file links without exposing the raw URI', async () => {
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '[truncated](file:///tmp/.../report.md) [archive](file:///tmp/archive.zip) [host](file://other-host/tmp/report.md)',
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    const inertLinks = wrapper.findAll('[data-event-monitor-invalid-file-link="true"]');
    expect(inertLinks).toHaveLength(3);
    expect(wrapper.findAll('a')).toHaveLength(0);
    expect(wrapper.findAll('[data-event-monitor-file-action-id]')).toHaveLength(0);
    expect(wrapper.html()).not.toContain('file:///tmp/.../report.md');
    expect(wrapper.html()).not.toContain('file:///tmp/archive.zip');
    expect(wrapper.text()).toContain('truncated');
    expect(wrapper.text()).toContain('archive');
    expect(wrapper.text()).toContain('host');

    await inertLinks[0].trigger('click');
    await inertLinks[0].trigger('keydown', { key: 'Enter' });
    await inertLinks[0].trigger('keydown', { key: ' ' });
    expect(wrapper.emitted('file-path-action')).toBeUndefined();
  });

  it('renders unsupported bare absolute Markdown destinations as inert labels', async () => {
    const destinations = [
      '/tmp/AutoByteus.dmg',
      '/tmp/archive.zip',
      '/tmp/setup.pkg',
      '/tmp/application.app',
      '/tmp/payload.bin',
      '/tmp/unknown.custom',
    ];
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: destinations.map((destination) => `[artifact](${destination})`).join(' '),
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    const inertLinks = wrapper.findAll('[data-event-monitor-invalid-file-link="true"]');
    expect(inertLinks).toHaveLength(destinations.length);
    expect(wrapper.findAll('a')).toHaveLength(0);
    expect(wrapper.findAll('[data-event-monitor-file-action-id]')).toHaveLength(0);
    expect(wrapper.text()).toBe(destinations.map(() => 'artifact').join(' '));
    for (const destination of destinations) {
      expect(wrapper.html()).not.toContain(destination);
    }

    for (const inertLink of inertLinks) {
      await inertLink.trigger('click');
      await inertLink.trigger('keydown', { key: 'Enter' });
      await inertLink.trigger('keydown', { key: ' ' });
    }
    expect(wrapper.emitted('file-path-action')).toBeUndefined();
  });

  it('leaves file links unchanged when Event Monitor actions are disabled', () => {
    const wrapper = mount(MarkdownRenderer, {
      props: { content: '[requirements.md](file:///tmp/requirements.md)' },
      global: { plugins: [pinia] },
    });

    expect(wrapper.find('[data-event-monitor-invalid-file-link="true"]').exists()).toBe(false);
    expect(wrapper.find('[data-event-monitor-file-action-id]').exists()).toBe(false);
    expect(wrapper.text()).toContain('requirements.md');
  });

  it('keeps fenced code text unchanged while exposing complete space-containing paths', async () => {
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '```text\n/tmp/my file.md\n[report](C:\\Work\\my report.md)\n```',
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    expect(wrapper.find('code').text()).toContain('/tmp/my file.md');
    expect(wrapper.find('code').text()).toContain('[report](C:\\Work\\my report.md)');
    expect(wrapper.findAll('[data-event-monitor-file-action-id]')).toHaveLength(2);
    expect(wrapper.findAll('.event-monitor-file-action')).toHaveLength(0);
    expect(wrapper.findAll('.event-monitor-file-action-link')).toHaveLength(2);
    expect(wrapper.findAll('.event-monitor-file-action-link')[0].text()).toBe('my file.md');
  });

  it('renders supported paths as compact inline links while preserving labels and source text', async () => {
    const inlinePath = '/tmp/inline.txt';
    const fencedPath = '/tmp/fenced.csv';
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: `[compaction-lifecycle-contract.md](/tmp/compaction-lifecycle-contract.md)\n\n${inlinePath}\n\n\`${inlinePath}\`\n\n\`\`\`text\n${fencedPath}\n\`\`\``,
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    const controls = wrapper.findAll('[data-event-monitor-file-action-id]');
    expect(controls).toHaveLength(4);
    expect(wrapper.findAll('.event-monitor-file-action')).toHaveLength(0);
    expect(controls.every((control) => control.element.tagName === 'A')).toBe(true);
    expect(wrapper.find('a').text()).toBe('compaction-lifecycle-contract.md');
    expect(controls[1].text()).toBe(inlinePath);
    expect(controls[2].text()).toBe(inlinePath);
    expect(wrapper.text()).toContain(inlinePath);
    expect(wrapper.findAll('code')[0].text()).toBe(inlinePath);
    expect(wrapper.find('pre code').text()).toBe(fencedPath);
    expect(controls[3].text()).toBe('fenced.csv');
    expect(controls.every((control) => !control.text().includes('Open'))).toBe(true);
    expect(controls.every((control) => !control.text().includes('in Files'))).toBe(true);
    expect(controls[0].attributes('aria-label')).toContain('Open');
    expect(controls[0].attributes('aria-label')).toContain('in Files');
    expect(controls[0].attributes('title')).toBe('/tmp/compaction-lifecycle-contract.md');
    expect(wrapper.findAll('button')).toHaveLength(0);
  });

  it('keeps inline file links keyboard accessible for Enter and Space', async () => {
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '/tmp/keyboard.md',
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    const control = wrapper.get('[data-event-monitor-file-action-id]');
    await control.trigger('keydown', { key: 'Enter' });
    await control.trigger('keydown', { key: ' ' });

    expect(wrapper.emitted('file-path-action')).toHaveLength(2);
    expect(wrapper.findAll('.event-monitor-file-action')).toHaveLength(0);
  });

  it('activates SVG Event Monitor actions by click, Enter, and Space while retaining focusable action semantics', async () => {
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '[diagram](file:///tmp/DIAGRAM.SVG) /tmp/second.svg',
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    const controls = wrapper.findAll('[data-event-monitor-file-action-id]');
    expect(controls).toHaveLength(2);
    expect(controls.every((control) => control.element.tagName === 'A')).toBe(true);
    expect(controls.every((control) => control.attributes('role') === 'button')).toBe(true);
    expect(controls[0].attributes('aria-label')).toContain('Open');
    expect(controls[0].attributes('title')).toBe('/tmp/DIAGRAM.SVG');

    expect(controls[0].attributes('href')).toBe('#');

    await controls[0].trigger('click');
    await controls[1].trigger('keydown', { key: 'Enter' });
    await controls[1].trigger('keydown', { key: ' ' });

    const actions = wrapper.emitted('file-path-action')?.map((entry) => entry[0] as {
      normalizedCandidate: string;
      previewType: string;
    });
    expect(actions).toEqual([
      expect.objectContaining({ normalizedCandidate: '/tmp/DIAGRAM.SVG', previewType: 'Image' }),
      expect.objectContaining({ normalizedCandidate: '/tmp/second.svg', previewType: 'Image' }),
      expect.objectContaining({ normalizedCandidate: '/tmp/second.svg', previewType: 'Image' }),
    ]);
  });

  it('keeps unsupported archive, installer, and binary paths source-faithful without actions', async () => {
    const source = '/tmp/archive.zip /tmp/installer.dmg /tmp/setup.pkg /tmp/payload.bin /tmp/unknown.custom';
    const fencedSource = '```text\n/tmp/archive.tar.gz\n/tmp/application.app\n```';
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: `${source}\n\n${fencedSource}`,
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    expect(wrapper.findAll('[data-event-monitor-file-action-id]')).toHaveLength(0);
    expect(wrapper.text()).toContain(source);
    expect(wrapper.find('code').text()).toBe('/tmp/archive.tar.gz\n/tmp/application.app');
  });

  it('renders supported Lua code paths as Event Monitor actions', async () => {
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '/tmp/script.lua',
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    const actionControl = wrapper.get('[data-event-monitor-file-action-id]');
    await actionControl.trigger('click');

    expect(wrapper.emitted('file-path-action')?.[0]?.[0]).toEqual(expect.objectContaining({
      normalizedCandidate: '/tmp/script.lua',
      previewType: 'Text',
    }));
  });

  it('keeps incomplete absolute paths unchanged across links, prose, inline code, and fences', async () => {
    const incompletePath = '/Users/normy/.../compaction-lifecycle-contract.md';
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: [
          `[truncated](${incompletePath})`,
          incompletePath,
          `\`${incompletePath}\``,
          `\`\`\`text\n${incompletePath}\n\`\`\``,
        ].join('\n'),
        enableEventMonitorFileActions: true,
      },
      global: { plugins: [pinia] },
    });
    await flushPromises();

    expect(wrapper.findAll('[data-event-monitor-file-action-id]')).toHaveLength(0);
    expect(wrapper.find('a').attributes('href')).toBe(incompletePath);
    expect(wrapper.text()).toContain(incompletePath);
    expect(wrapper.findAll('code').map((code) => code.text())).toContain(incompletePath);
    expect(wrapper.find('pre code').text()).toBe(incompletePath);
    expect(wrapper.emitted('file-path-action')).toBeUndefined();
  });

  it('should render MermaidDiagram component for mermaid blocks', () => {
    // We rely on useMarkdownSegments to parse this. 
    // Since useMarkdownSegments is a real composable (not mocked here), 
    // we need to ensure it processes the fence rule correctly.
    // However, in a unit test for the Renderer, typically we want to see if it renders the child component.
    
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '```mermaid\ngraph TD;\nA-->B;\n```'
      },
      global: {
        plugins: [pinia],
        stubs: {
          MermaidDiagram: true // Stub it to verify it's rendered
        }
      }
    });

    // Check if MermaidDiagram is present
    const mermaidComponent = wrapper.findComponent(MermaidDiagram);
    expect(mermaidComponent.exists()).toBe(true);
    expect(mermaidComponent.props('content')).toContain('graph TD;\nA-->B;');
  });

  it('routes a teleported Mermaid external-link event through the existing link authority', async () => {
    const openExternalLink = vi.fn();
    const priorElectronApi = window.electronAPI;
    window.electronAPI = {
      ...window.electronAPI,
      openExternalLink,
    } as typeof window.electronAPI;
    const wrapper = mount(MarkdownRenderer, {
      props: { content: '```mermaid\ngraph TD;\nA-->B;\n```' },
      global: { plugins: [pinia] },
    });

    await wrapper.get('.viewer-link-mock').trigger('click');

    expect(openExternalLink).toHaveBeenCalledWith('https://example.com/diagram');
    window.electronAPI = priorElectronApi;
  });

  it('routes ordinary HTML href and inline Mermaid xlink anchors through one authority', async () => {
    const openExternalLink = vi.fn();
    const priorElectronApi = window.electronAPI;
    window.electronAPI = {
      ...window.electronAPI,
      openExternalLink,
    } as typeof window.electronAPI;
    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '[HTML docs](https://example.com/html)\n\n```mermaid\ngraph TD;\nA-->B;\n```',
      },
      global: { plugins: [pinia] },
    });

    await wrapper.get('.markdown-body a').trigger('click');
    await wrapper.get('.inline-mermaid-xlink text').trigger('click');
    await wrapper.get('.inline-native-link text').trigger('click');

    expect(openExternalLink.mock.calls).toEqual([
      ['https://example.com/html'],
      ['https://example.com/inline-mermaid'],
    ]);
    window.electronAPI = priorElectronApi;
  });

  it('binds a managed image only after authorized resolution completes', async () => {
    useMobileNodeSessionStore().$patch({ session: phoneSession });
    let resolveFetch!: (response: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise((resolve) => {
      resolveFetch = resolve;
    }));
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:managed-image');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    const wrapper = mount(MarkdownRenderer, {
      props: {
        content: '![Diagram](assets/diagram.svg)',
        imageResourceResolver: () => ({
          kind: 'managed',
          fetchUrl: '/rest/workspaces/ws/content?path=docs%2Fassets%2Fdiagram.svg',
          fragment: '#node-a',
        }),
      },
      global: { plugins: [pinia] },
    });

    const image = wrapper.get('img');
    expect(image.attributes('src')).toBeUndefined();
    expect(image.attributes('alt')).toBe('Diagram');

    resolveFetch({
      ok: true,
      status: 200,
      statusText: 'OK',
      blob: () => Promise.resolve(new Blob(['image'], { type: 'image/svg+xml' })),
    } as Response);
    await flushPromises();

    expect(image.attributes('src')).toBe('blob:managed-image#node-a');
    wrapper.unmount();
  });

  // autobyteus-1002: in a run's conversation the run view says how a message's pictures load.
  describe('pictures of a run\'s conversation', () => {
    const managed = (source: string) => ({ kind: 'managed' as const, fetchUrl: `/rest/node-files/content?path=${encodeURIComponent(source)}`, fragment: null });
    const inRunView = (content: string, props: Record<string, unknown> = {}) => mount(MarkdownRenderer, {
      props: { content, enableEventMonitorFileActions: true, ...props },
      global: { plugins: [pinia], provide: { [RUN_VIEW_FILES_KEY as symbol]: { refuseRemoteRunPath: () => false, imageResourceResolver: managed } } },
    });

    it('load by the run view\'s rule; a resolver of the content\'s own wins; outside a run view they stay as written', async () => {
      const shown = inRunView('![Chart](/tmp/chart.png) ![Uri](file:///tmp/uri.png)');
      await flushPromises();
      expect(shown.findAll('img').map((image) => image.attributes('src')))
        .toEqual(['/rest/node-files/content?path=%2Ftmp%2Fchart.png', '/rest/node-files/content?path=file%3A%2F%2F%2Ftmp%2Furi.png']);

      const own = inRunView('![Chart](/tmp/chart.png)', { imageResourceResolver: () => ({ kind: 'direct', url: '/own.png' }) });
      await flushPromises();
      expect(own.get('img').attributes('src')).toBe('/own.png');

      const outside = mount(MarkdownRenderer, { props: { content: '![Chart](/tmp/chart.png)' }, global: { plugins: [pinia] } });
      await flushPromises();
      expect(outside.get('img').attributes('src')).toBe('/tmp/chart.png');
    });

    it('a shown picture is left alone when the next one arrives, and is read once while the answer grows', async () => {
      useMobileNodeSessionStore().$patch({ session: phoneSession });
      const answers: Array<(response: Response) => void> = [];
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise((resolve) => { answers.push(resolve); }));
      let objectUrls = 0;
      vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:${++objectUrls}`);
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
      const wrapper = inRunView('![One](/tmp/one.png) ![Two](/tmp/two.png)');
      const sources = () => wrapper.findAll('img').map((image) => image.attributes('src'));

      answers[0]!(new Response('one'));
      await flushPromises();
      expect(sources()).toEqual(['blob:1', undefined]);
      const first = wrapper.findAll('img')[0]!.element as HTMLImageElement;
      const changed = vi.spyOn(first, 'removeAttribute');
      const reassigned = vi.spyOn(first, 'src', 'set');
      answers[1]!(new Response('two'));
      await flushPromises();
      expect(sources()).toEqual(['blob:1', 'blob:2']);
      expect(changed).not.toHaveBeenCalledWith('src');
      expect(reassigned).not.toHaveBeenCalled();

      await wrapper.setProps({ content: '![One](/tmp/one.png) ![Two](/tmp/two.png)\n\nMore text.' });
      await flushPromises();
      expect(wrapper.text()).toContain('More text.');
      expect(sources()).toEqual(['blob:1', 'blob:2']);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      wrapper.unmount();
    });

    it.each([[404, 'Not Found'], [403, 'Forbidden']])('a picture the node answers %i for shows its name, and the next one still shows', async (status, statusText) => {
      useMobileNodeSessionStore().$patch({ session: phoneSession });
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => (
        String(input).includes('closed') ? new Response('', { status, statusText }) : new Response('image')));
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:shown');
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
      const wrapper = inRunView('![Closed](/tmp/closed.png) ![Open](/tmp/open.png)');
      await flushPromises();
      const [closed, open] = wrapper.findAll('img');
      expect(closed!.attributes()).toMatchObject({ alt: 'Closed', 'data-markdown-image-error': 'load-failed' });
      expect(closed!.attributes('src')).toBeUndefined();
      expect(open!.attributes('src')).toBe('blob:shown');
      wrapper.unmount();
    });

    it('a file that is not a picture shows its name', async () => {
      stubImageLoading((address) => (address.includes('notes') ? 'fail' : 'load'));
      const wrapper = inRunView('![Notes](/tmp/notes.txt) ![Chart](/tmp/chart.png)');
      await flushPromises();
      const [notes, chart] = wrapper.findAll('img');
      expect(notes!.attributes()).toMatchObject({ alt: 'Notes', 'data-markdown-image-error': 'load-failed' });
      expect(notes!.attributes('src')).toBeUndefined();
      expect(chart!.attributes('src')).toContain('chart.png');
    });

    it('a picture is put in when it is loaded, not before', async () => {
      const { loads } = stubImageLoading();
      const wrapper = inRunView('![Chart](/tmp/chart.png)');
      await flushPromises();
      expect(wrapper.get('img').attributes('src')).toBeUndefined();
      loads[0]!.load();
      expect(wrapper.get('img').attributes('src')).toContain('chart.png');
    });

    // The feed around the message is at its latest message, with a finger on it: what goes through it waits.
    describe('in a feed that keeps its place', () => {
      const inFeed = (content: string) => {
        const state = reactive({ content });
        const touch = { down: true };
        const wrapper = mount(defineComponent({
          setup() {
            provideKeepPlace({ container: () => document.body, content: () => document.body, isAtLatest: () => true, isTouched: () => touch.down });
            return () => h(MarkdownRenderer, { content: state.content, enableEventMonitorFileActions: true });
          },
        }), {
          attachTo: document.body,
          global: { plugins: [pinia], provide: { [RUN_VIEW_FILES_KEY as symbol]: { refuseRemoteRunPath: () => false, imageResourceResolver: managed } } },
        });
        const shown = () => wrapper.findAll('img').map((image) => image.attributes('src') !== undefined);
        /** The finger goes up and the feed rests: what waits is put in. */
        const rest = () => { touch.down = false; vi.advanceTimersByTime(150); touch.down = true; };
        return { wrapper, state, shown, rest };
      };
      beforeEach(() => { vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }); });
      afterEach(() => { vi.useRealTimers(); });

      it('a new picture is put in by the feed; drawn again with a longer answer, it is there in the same flush', async () => {
        const { wrapper, state, shown, rest } = inFeed('![One](/tmp/one.png)');
        await flushPromises();
        expect(shown()).toEqual([false]);
        rest();
        expect(shown()).toEqual([true]);

        const drawnFirst = wrapper.get('img').element;
        state.content = '![One](/tmp/one.png) and ![Two](/tmp/two.png)';
        await wrapper.vm.$nextTick();
        expect(wrapper.findAll('img')[0]!.element).not.toBe(drawnFirst);
        expect(shown()).toEqual([true, false]);
        await flushPromises();
        expect(shown()).toEqual([true, false]);
        rest();
        expect(shown()).toEqual([true, true]);
        wrapper.unmount();
      });

      it('a picture named twice is put in by the feed at both places, also when the second place comes later', async () => {
        const { wrapper, state, shown, rest } = inFeed('![One](/tmp/one.png)');
        await flushPromises();
        rest();
        state.content = '![One](/tmp/one.png) again ![One](/tmp/one.png)';
        await flushPromises();
        expect(shown()).toEqual([true, false]);
        rest();
        expect(shown()).toEqual([true, true]);
        wrapper.unmount();
      });

      it('a picture that waits when its message stops naming it is not put in', async () => {
        const { wrapper, state, shown, rest } = inFeed('![One](/tmp/one.png)');
        await flushPromises();
        state.content = '![Two](/tmp/two.png)';
        await flushPromises();
        rest();
        expect(shown()).toEqual([true]);
        expect(wrapper.get('img').attributes('src')).toContain('two.png');
        wrapper.unmount();
      });
    });
  });

  it('shapes an html segment with a very long unbroken run cheaply, and leaves prose as it is (autobyteus-358 DS-007)', () => {
    const long = mount(MarkdownRenderer, { props: { content: `Result: ${'y'.repeat(1200)}` }, global: { plugins: [pinia] } });
    const prose = mount(MarkdownRenderer, { props: { content: 'A long paragraph of words. '.repeat(400) }, global: { plugins: [pinia] } });
    expect(long.get('.markdown-body').classes()).toContain('long-unbroken-text');
    expect(prose.get('.markdown-body').classes()).not.toContain('long-unbroken-text');
  });

  // autobyteus-609 D-H: in a run's conversation (file actions on) a link to a path relative to the run's folder is a file
  // link the opener resolves; an absolute path stays the absolute file action it was; outside a conversation a relative
  // link stays a relative link (576).
  it('in a run\'s conversation a relative link is a run-relative file link; elsewhere it stays a relative link', async () => {
    const content = '[clip](media/clip.mp4) [notes](docs/a.md#x) [up](../outside.md) [root](/x.md) [site](https://example.com/a)';
    const conversation = mount(MarkdownRenderer, { props: { content, enableEventMonitorFileActions: true }, global: { plugins: [pinia] } });
    await flushPromises();
    const tap = async (wrapper: ReturnType<typeof mount>, text: string) => {
      const anchor = wrapper.findAll('a').find((a) => a.text() === text);
      if (!anchor) throw new Error(`no link ${text}`);
      await anchor.trigger('click');
    };
    for (const text of ['clip', 'notes', 'up', 'root']) await tap(conversation, text);
    expect(conversation.emitted('file-path-action')).toEqual([
      [{ kind: 'run-relative', href: 'media/clip.mp4' }],
      [{ kind: 'run-relative', href: 'docs/a.md#x' }],
      [{ kind: 'run-relative', href: '../outside.md' }],
      [expect.objectContaining({ kind: 'absolute', normalizedCandidate: '/x.md' })],
    ]);
    expect(conversation.emitted('relative-link')).toBeUndefined();

    const preview = mount(MarkdownRenderer, { props: { content }, global: { plugins: [pinia] } });
    await flushPromises();
    await tap(preview, 'clip');
    expect(preview.emitted('file-path-action')).toBeUndefined();
    expect(preview.emitted('relative-link')).toEqual([['media/clip.mp4']]);
  });
});

