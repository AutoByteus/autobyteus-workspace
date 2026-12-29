// Where a computer shows when the host may have its own viewer (autobyteus-986): in the page or in the viewer, never
// both, and nothing while the page is hidden. The picture, the tap layer and the page's visibility are fakes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHostedComputerScreen } from '../dist/hosted-computer-screen.js';

const setup = ({ mode = 'view', available = true } = {}) => {
  const state = { available, hidden: false, released: 0 };
  /** The pictures opened in the page, in order; `open` while it has a stream. */
  const inline = [];
  const views = [];
  const layers = [];
  const visibilityListeners = new Set();
  const screen = createHostedComputerScreen({
    computerId: 'cmp_1',
    mode,
    viewer: {
      available: () => state.available,
      open: (computerId, viewMode, onClosed) => {
        const view = { computerId, mode: viewMode, closeAsked: 0, over: onClosed };
        views.push(view);
        return () => { view.closeAsked += 1; };
      },
    },
    openInline: (inlineMode) => {
      const listeners = new Set();
      const pictureListeners = new Set();
      const picture = {
        open: true,
        modes: [inlineMode],
        focused: 0,
        arrive: () => { for (const listener of [...pictureListeners]) listener(true); },
        onPicture: (listener) => { pictureListeners.add(listener); return () => pictureListeners.delete(listener); },
        focus: () => { picture.focused += 1; },
        end: (reason) => { picture.open = false; for (const listener of [...listeners]) listener(reason); },
        setMode: (next) => { if (next !== picture.modes.at(-1)) picture.modes.push(next); },
        close: () => { picture.open = false; listeners.clear(); pictureListeners.clear(); },
        onEnded: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
        onModeChanged: () => () => undefined,
      };
      inline.push(picture);
      return picture;
    },
    showTapLayer: (onTap) => {
      const layer = { shown: true, tap: onTap };
      layers.push(layer);
      return () => { layer.shown = false; };
    },
    pageVisibility: {
      isHidden: () => state.hidden,
      onChange: (listener) => { visibilityListeners.add(listener); return () => visibilityListeners.delete(listener); },
    },
    release: () => { state.released += 1; },
  });
  const modes = [];
  const ended = [];
  screen.onModeChanged((next) => modes.push(next));
  screen.onEnded((reason) => ended.push(reason));
  const setHidden = (hidden) => {
    state.hidden = hidden;
    for (const listener of [...visibilityListeners]) listener();
  };
  const streams = () => inline.filter((picture) => picture.open).length;
  const tapLayers = () => layers.filter((layer) => layer.shown).length;
  return { screen, state, inline, views, layers, modes, ended, setHidden, streams, tapLayers, watching: () => visibilityListeners.size };
};

test('Take over hands the computer to the viewer: the picture closes first, and the page is told the mode', () => {
  const page = setup();
  assert.deepEqual([page.streams(), page.tapLayers()], [1, 1]);
  page.screen.setMode('control');
  assert.deepEqual([page.streams(), page.tapLayers()], [0, 0]);
  assert.deepEqual(page.views.map(({ computerId, mode }) => [computerId, mode]), [['cmp_1', 'control']]);
  assert.deepEqual(page.modes, ['control']);
  page.screen.setMode('control');
  assert.equal(page.views.length, 1, 'asked once');

  page.views[0].over();
  assert.deepEqual([page.streams(), page.tapLayers()], [1, 1]);
  assert.deepEqual(page.inline.at(-1).modes, ['view']);
  assert.deepEqual(page.modes, ['control', 'view']);
});

test('a tap on the picture opens the viewer in View only, and its end changes no mode', () => {
  const page = setup();
  page.layers[0].tap();
  assert.deepEqual([page.streams(), page.views[0].mode], [0, 'view']);
  page.views[0].over();
  assert.equal(page.streams(), 1);
  assert.deepEqual(page.modes, []);
});

test('setMode("view") asks the viewer to close; the picture is back when it has', () => {
  const page = setup({ mode: 'control' });
  assert.deepEqual([page.inline.length, page.views[0].mode], [0, 'control'], 'a screen asked for in Control starts in the viewer');
  page.screen.setMode('view');
  assert.equal(page.views[0].closeAsked, 1);
  assert.equal(page.inline.length, 0);
  assert.deepEqual(page.modes, []);
  page.views[0].over();
  assert.equal(page.streams(), 1);
  assert.deepEqual(page.modes, ['view']);
});

test('a host without a viewer keeps the picture in the page, in both modes and with no layer', () => {
  const page = setup({ available: false });
  page.screen.setMode('control');
  page.screen.setMode('view');
  assert.deepEqual(page.inline.map((picture) => picture.modes), [['view', 'control', 'view']]);
  assert.deepEqual([page.views.length, page.layers.length], [0, 0]);
  assert.deepEqual(page.modes, ['control', 'view']);
  page.setHidden(true);
  assert.equal(page.streams(), 1, 'a hidden desktop page keeps its picture, as ever');
  assert.equal(setup({ mode: 'control', available: false }).inline[0].modes[0], 'control');
});

test('a hidden page closes its picture without ending the screen, and opens it in View only when visible', () => {
  const page = setup();
  page.setHidden(true);
  assert.deepEqual([page.streams(), page.tapLayers()], [0, 0]);
  page.screen.setMode('control');
  assert.equal(page.views.length, 0, 'nothing is asked for while away');
  page.setHidden(false);
  assert.deepEqual([page.streams(), page.tapLayers()], [1, 1]);
  assert.deepEqual(page.ended, []);
  assert.deepEqual(page.modes, []);
});

test('a viewer that closes while the page is hidden leaves the picture for the next visible moment', () => {
  const page = setup();
  page.screen.setMode('control');
  page.setHidden(true);
  assert.equal(page.views[0].closeAsked, 0, 'the viewer looks after itself while hidden');
  page.views[0].over();
  assert.equal(page.streams(), 0);
  assert.deepEqual(page.modes, ['control']);
  page.setHidden(false);
  assert.equal(page.streams(), 1);
  assert.deepEqual(page.modes, ['control', 'view']);
});

test('a picture that ends by itself ends the screen once and releases what was put into the page', () => {
  const page = setup();
  page.inline[0].end('removed');
  assert.deepEqual(page.ended, ['removed']);
  assert.deepEqual([page.tapLayers(), page.state.released, page.watching()], [0, 1, 0]);
  page.screen.setMode('control');
  page.screen.close();
  assert.deepEqual([page.views.length, page.state.released], [0, 1]);
});

test("the page's own close ends quietly, in the page and in the viewer", () => {
  const inPage = setup();
  inPage.screen.close();
  assert.deepEqual([inPage.streams(), inPage.tapLayers(), inPage.state.released, inPage.watching()], [0, 0, 1, 0]);
  inPage.setHidden(true);
  inPage.setHidden(false);
  assert.equal(inPage.inline.length, 1);

  const hosted = setup();
  hosted.screen.setMode('control');
  hosted.screen.close();
  assert.equal(hosted.views[0].closeAsked, 1);
  hosted.views[0].over();
  assert.equal(hosted.inline.length, 1, 'no picture comes back after close');
  assert.deepEqual([hosted.state.released, hosted.ended, hosted.modes], [1, [], ['control']]);
});

test('a viewer that the host has only just announced is used from the next opening or setMode', () => {
  const page = setup({ available: false });
  page.state.available = true;
  assert.equal(page.tapLayers(), 0);
  page.screen.setMode('control');
  assert.deepEqual([page.streams(), page.views[0].mode], [0, 'control']);
});

test("the current picture's arrival and keyboard are passed on, starting over with each new picture (autobyteus-995)", () => {
  const page = setup();
  const pictures = [];
  page.screen.onPicture((arrived) => pictures.push(arrived));
  page.inline[0].arrive();
  assert.deepEqual(pictures, [true]);
  page.screen.focus();
  assert.equal(page.inline[0].focused, 1);

  page.screen.setMode('control');
  page.screen.focus();
  assert.equal(page.inline[0].focused, 1, 'no picture in the page while the viewer shows the computer');
  page.views[0].over();
  assert.deepEqual(pictures, [true, false]);
  page.inline[1].arrive();
  assert.deepEqual(pictures, [true, false, true]);
  page.screen.focus();
  assert.equal(page.inline[1].focused, 1);

  page.screen.close();
  page.inline[1].arrive();
  assert.deepEqual(pictures, [true, false, true]);
});

test('openHostViewer() opens the viewer in View only when the host has one, and says whether it did (autobyteus-995)', () => {
  const without = setup({ available: false });
  assert.equal(without.screen.openHostViewer(), false);
  assert.deepEqual([without.views.length, without.streams()], [0, 1]);

  const page = setup();
  assert.equal(page.screen.openHostViewer(), true);
  assert.deepEqual([page.streams(), page.tapLayers()], [0, 0]);
  assert.deepEqual(page.views.map(({ mode }) => mode), ['view']);
  assert.equal(page.screen.openHostViewer(), false, 'the viewer already shows the computer');
  assert.equal(page.views.length, 1);
  page.views[0].over();
  assert.equal(page.streams(), 1);
  assert.deepEqual(page.modes, []);
});

// autobyteus-996: a computer only goes from running to removed, so a refusal after it was shown means it is gone.
const SHOWN_BY = {
  'the picture came into the page': { run: (page) => page.inline[0].arrive() },
  'the picture came, the page was hidden and visible again': {
    run: (page) => { page.inline[0].arrive(); page.setHidden(true); page.setHidden(false); },
  },
  'Take over before the picture came': { run: (page) => { page.screen.setMode('control'); page.views[0].over(); } },
  'a tap on the picture before it came': { run: (page) => { page.layers[0].tap(); page.views[0].over(); } },
  'Maximize before the picture came': { run: (page) => { page.screen.openHostViewer(); page.views[0].over(); } },
  'a page that opens it in control on a phone': { mode: 'control', run: (page) => page.views[0].over() },
  "the host's viewer closed while the page was hidden": {
    run: (page) => { page.screen.setMode('control'); page.setHidden(true); page.views[0].over(); page.setHidden(false); },
  },
};

for (const [way, { mode, run }] of Object.entries(SHOWN_BY)) {
  test(`a computer that was shown and is refused was removed: ${way} (autobyteus-996)`, () => {
    const page = setup({ mode });
    run(page);
    page.inline.at(-1).end('not-available');
    assert.deepEqual(page.ended, ['removed']);
    assert.equal(page.state.released, 1);
  });
}

test('a computer never shown stays not-available: refused at once, or after the page was hidden (autobyteus-996)', () => {
  const atOnce = setup();
  atOnce.inline[0].end('not-available');
  assert.deepEqual(atOnce.ended, ['not-available']);

  const hidden = setup();
  hidden.setHidden(true);
  hidden.setHidden(false);
  hidden.inline.at(-1).end('not-available');
  assert.deepEqual(hidden.ended, ['not-available']);

  const desktop = setup({ available: false });
  desktop.screen.setMode('control');
  desktop.inline[0].end('not-available');
  assert.deepEqual(desktop.ended, ['not-available']);
});

test('after it was shown, the other reasons keep their own words (autobyteus-996)', () => {
  for (const reason of ['removed', 'too-many-screens', 'connection-failed']) {
    const page = setup();
    page.inline[0].arrive();
    page.inline[0].end(reason);
    assert.deepEqual(page.ended, [reason]);
  }
});
