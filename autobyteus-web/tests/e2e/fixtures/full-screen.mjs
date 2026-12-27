// Full screen for a probe (autobyteus-784): the browser's own where the browser allows it, and otherwise a stand-in.
// Google Chrome without a window refuses `requestFullscreen` on every page; Playwright's Chromium allows it. So the
// browser is asked once, on a blank page of its own, after a real click.
//
//   const fullScreen = await provideFullScreen(browser, context); // 'browser' or 'stand-in'; before the context's pages
//
// The stand-in replaces full screen in the top window only: `document.fullscreenElement` changes and `fullscreenchange`
// fires in the next animation frame, on entering and on leaving, as a browser does. It shows nothing else of full screen,
// so a probe writes the answer into its result.

const browserAllowsFullScreen = async (browser) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.setContent('<button id="ask">Full screen</button>');
    await page.evaluate(() => {
      document.getElementById('ask').addEventListener('click', () => {
        window.fullScreenAnswer = document.documentElement.requestFullscreen().then(() => true, () => false);
      });
    });
    await page.click('#ask');
    return await page.evaluate(() => window.fullScreenAnswer);
  } finally {
    await context.close();
  }
};

const installStandIn = () => {
  if (window !== window.top) return;
  let current = null;
  const change = (next) => new Promise((resolve) => requestAnimationFrame(() => {
    const changed = next ?? current;
    current = next;
    changed.dispatchEvent(new Event('fullscreenchange', { bubbles: true }));
    resolve();
  }));
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => current });
  Object.defineProperty(document, 'exitFullscreen', {
    configurable: true,
    value: () => (current ? change(null) : Promise.reject(new TypeError('Document not in full screen'))),
  });
  Element.prototype.requestFullscreen = function requestFullscreen() { return change(this); };
};

/** @returns {Promise<'browser' | 'stand-in'>} */
export const provideFullScreen = async (browser, context) => {
  if (await browserAllowsFullScreen(browser)) return 'browser';
  await context.addInitScript(installStandIn);
  return 'stand-in';
};
