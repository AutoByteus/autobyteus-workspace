import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStandaloneExternalLinks,
  createStudioIframeExternalLinks,
} from '../dist/application-external-links.js';

/** autobyteus-749 (DS-003): the SDK turns a click on an outside web link into event L; AutoByteus decides. */
const PAGE = 'http://127.0.0.1:43123/rest/application-pages/bundle-app__pkg__desk/tok3n/ui/index.html?autobyteusContractVersion=4';
const hints = {
  contractVersion: '4',
  applicationId: 'bundle-app__pkg__desk',
  iframeLaunchId: 'bundle-app__pkg__desk::iframe-launch-1',
  hostOrigin: 'http://localhost:3000',
};

const fakeWindow = () => {
  const listeners = { click: [], auxclick: [] };
  const posted = [];
  const opened = [];
  return {
    posted,
    opened,
    listeners,
    location: { href: PAGE },
    document: { baseURI: PAGE },
    parent: { postMessage: (message, targetOrigin) => posted.push({ message, targetOrigin }) },
    open: (...args) => { opened.push(args); return null; },
    addEventListener: (type, listener) => listeners[type].push(listener),
    removeEventListener: (type, listener) => { listeners[type] = listeners[type].filter((item) => item !== listener); },
    dispatch(type, init) {
      const event = {
        type,
        button: type === 'click' ? 0 : 1,
        defaultPrevented: false,
        prevented: false,
        preventDefault() { this.prevented = true; },
        ...init,
      };
      for (const listener of listeners[type]) listener(event);
      return event;
    },
  };
};

const anchor = (attributes) => ({
  localName: 'a',
  getAttribute: (name) => (name in attributes ? attributes[name] : null),
  hasAttribute: (name) => name in attributes,
});
const span = { localName: 'span' };
const onPath = (...nodes) => ({ composedPath: () => nodes });

test('a new-tab link and a plain link to an outside address become one request each, and the page stays', () => {
  const win = fakeWindow();
  createStudioIframeExternalLinks(win, hints);
  const newTab = win.dispatch('click', onPath(span, anchor({ href: 'https://x.com/status/1', target: '_blank' })));
  const plain = win.dispatch('click', onPath(anchor({ href: 'https://news.ycombinator.com/item?id=2' })));
  assert.equal(newTab.prevented, true);
  assert.equal(plain.prevented, true);
  assert.deepEqual(win.posted.map(({ message, targetOrigin }) => [message.eventName, message.contractVersion, message.payload, targetOrigin]), [
    ['autobyteus.application.ui.open-link', '4', { applicationId: hints.applicationId, iframeLaunchId: hints.iframeLaunchId, url: 'https://x.com/status/1' }, 'http://localhost:3000'],
    ['autobyteus.application.ui.open-link', '4', { applicationId: hints.applicationId, iframeLaunchId: hints.iframeLaunchId, url: 'https://news.ycombinator.com/item?id=2' }, 'http://localhost:3000'],
  ]);
});

test('links within the app, download links, other schemes and links an app handles itself are left alone', () => {
  const win = fakeWindow();
  createStudioIframeExternalLinks(win, hints);
  const cases = [
    onPath(anchor({ href: '#leads' })),
    onPath(anchor({ href: './settings.html' })),
    onPath(anchor({ href: '/rest/application-pages/bundle-app__pkg__desk/tok3n/other.html' })),
    onPath(anchor({ href: 'https://x.com/file.csv', download: '' })),
    onPath(anchor({ href: 'mailto:someone@example.com' })),
    onPath(anchor({ href: 'javascript:alert(1)' })),
    onPath(anchor({ href: 'data:text/html,x' })),
    { ...onPath(anchor({ href: 'https://x.com/handled' })), defaultPrevented: true },
    onPath(span),
    { ...onPath(anchor({ href: 'https://x.com/right' })), button: 2 },
  ];
  for (const init of cases) assert.equal(win.dispatch('click', init).prevented, false);
  assert.deepEqual(win.posted, []);
});

test('a middle click, a link in a shadow root and an SVG link are routed too', () => {
  const win = fakeWindow();
  createStudioIframeExternalLinks(win, hints);
  win.dispatch('auxclick', onPath(anchor({ href: 'https://a.test/middle' })));
  // In a shadow root the event's target is retargeted to the host; the composed path still holds the link.
  win.dispatch('click', { target: { localName: 'lead-card' }, ...onPath(span, anchor({ href: 'https://b.test/shadow' }), { localName: 'lead-card' }) });
  win.dispatch('click', onPath(anchor({ 'xlink:href': 'https://c.test/svg' })));
  // A secondary auxclick (button 2) is not a link open.
  win.dispatch('auxclick', { ...onPath(anchor({ href: 'https://d.test/context' })), button: 2 });
  assert.deepEqual(win.posted.map(({ message }) => message.payload.url), ['https://a.test/middle', 'https://b.test/shadow', 'https://c.test/svg']);
});

test('openExternalLink asks AutoByteus for web addresses only; the packaged desktop host is reached with "*"', () => {
  const win = fakeWindow();
  const links = createStudioIframeExternalLinks(win, { ...hints, hostOrigin: 'file://' });
  links.openExternalLink('https://example.com/docs');
  links.openExternalLink('file:///etc/passwd');
  links.openExternalLink('http://');
  // A relative address is the app's own page: nothing to ask for.
  links.openExternalLink('settings.html');
  assert.deepEqual(win.posted.map(({ message, targetOrigin }) => [message.payload.url, targetOrigin]), [['https://example.com/docs', '*']]);
  assert.deepEqual(win.opened, []);
});

test('dispose stops routing clicks', () => {
  const win = fakeWindow();
  createStudioIframeExternalLinks(win, hints).dispose();
  assert.equal(win.dispatch('click', onPath(anchor({ href: 'https://x.com' }))).prevented, false);
  assert.deepEqual(win.posted, []);
});

test('a standalone page keeps its own link clicks; openExternalLink opens a new tab without opener', () => {
  const win = fakeWindow();
  const links = createStandaloneExternalLinks(win);
  assert.equal(win.listeners.click.length, 0);
  links.openExternalLink('https://example.com/docs');
  links.openExternalLink('javascript:alert(1)');
  assert.deepEqual(win.opened, [['https://example.com/docs', '_blank', 'noopener,noreferrer']]);
  assert.deepEqual(win.posted, []);
});
