// autobyteus-738 D-1 (REQ-005, REQ-008, AC-006, AC-011, QR-003): the composer and its mention mirror take their font size
// from one custom property whose default is the desktop's 15 px; only the `/mobile` root sets it (16 px, so WebKit does
// not zoom a focused composer); pinch zoom stays possible. Read from the sources: the unit environment applies no SFC
// styles, and the rendered sizes are checked in the browser (implementation handoff, Checks Run).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const web = process.cwd();
const source = (path: string) => readFileSync(resolve(web, path), 'utf-8');
const rule = (css: string, selector: string) => new RegExp(`\\${selector}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';

describe('the composer font size', () => {
  it('the composer and its mention mirror read the same property, 15 px by default', () => {
    const fontOf = (path: string, selector: string) => /font-size:\s*([^;]+);/.exec(rule(source(path), selector))?.[1];
    expect(fontOf('components/agentInput/AgentUserInputTextArea.vue', '.composer-text')).toBe('var(--composer-font-size, 0.9375rem)');
    expect(fontOf('components/agentInput/ComposerMentionMirror.vue', '.mention-mirror')).toBe('var(--composer-font-size, 0.9375rem)');
  });

  it('sizes both actions to 44 px on the phone and 36 px by default', () => {
    expect(rule(source('components/mobile/MobileRemoteAccessShell.vue'), '.mobile-remote-access-shell')).toContain('--composer-action-size: 44px;');
    const actions = rule(source('components/agentInput/AgentUserInputTextArea.vue'), '.composer-action');
    for (const axis of ['width', 'height']) expect(actions).toContain(axis + ': var(--composer-action-size, 36px);');
  });

  it('only the /mobile root sets it, to 16 px', () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (['node_modules', '.nuxt', '.output', 'dist', 'electron-dist', '__tests__', 'tests'].includes(name)) return [];
      return statSync(path).isDirectory() ? files(path) : /\.(vue|ts|css)$/.test(name) ? [path] : [];
    });
    const setters = ['components', 'pages', 'layouts', 'assets', 'composables']
      .flatMap((dir) => files(resolve(web, dir)))
      .filter((path) => /--composer-font-size\s*:/.test(readFileSync(path, 'utf-8')));
    expect(setters.map((path) => path.slice(web.length + 1))).toEqual(['components/mobile/MobileRemoteAccessShell.vue']);
    expect(rule(source('components/mobile/MobileRemoteAccessShell.vue'), '.mobile-remote-access-shell')).toMatch(/--composer-font-size:\s*1rem;/);
    expect(source('components/mobile/MobileRemoteAccessShell.vue')).toMatch(/<main class="mobile-remote-access-shell /);
  });

  it('the page keeps pinch zoom: no maximum-scale or user-scalable=no', () => {
    expect(source('nuxt.config.ts')).not.toMatch(/maximum-scale|user-scalable\s*=\s*no/);
  });
});
