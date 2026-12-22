// Dictation in an application's agent chat on the phone (autobyteus-39, AC-012): the microphone notice in the phone's own
// application bar, with AutoByteus's recording (the phone app's microphone) behind the chat's button. A case of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-applications-781-cases.mjs` on its stack (the node apps781
// and the phone paired to it at 390×844), after MSP-789-2 (`--cases=MSP-39-1` runs only this one).
//
// The phone layout, the node, the application page (built with this checkout's SDK and its `mountAgentChat`), the voice
// store and the shell capture are real. Fixtures, as in MSP-848-1: the recording shell (the phone app's bridge), the
// node's two dictation routes, and the stored conversation the chat reads. A real phone proves capture and transcription.
//
//   MSP-39-1 AC-012 (REQ-007, REQ-008) The chat shows the microphone; while it records, the bar holds "Microphone on for
//                  <app>" with Cancel, between ← (its label read but not drawn) and ⋮, at 390 and 360 px, without sideways
//                  scroll, the name cut when space is short and Cancel never; Stop adds the words after the typed text; the notice's Cancel, ⋮ and ← each cancel the phone's
//                  recording within a second, with no words.
export const MOBILE_APPLICATIONS_39_CASE_IDS = ['MSP-39-1'];

// Lead Radar's, the first application with the chat. It does not fit the phone's bar whole, so the case sees the rule
// for short space: the name is cut, Cancel never is.
const APPLICATION_NAME = 'Lead Radar';
const SPOKEN = 'summarize the meeting notes';

const PAGE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
import { mountAgentChat } from "@autobyteus/application-frontend-sdk/agent-chat";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement, applicationClient }) => {
    rootElement.innerHTML = '<h1 style="font:600 20px system-ui;padding:16px;margin:0">Lead list</h1>';
    mountAgentChat({ client: applicationClient, agentName: "Scout", conversation: { address: { bindingId: "voice-phone", memberAddress: null } } });
    document.body.dataset.ready = "1";
  },
});
`;

/**
 * @param ctx the 781 stack: `runCase`, `selected`, `browser`, `page` (the paired phone), `importApplications(specs)`
 *   (→ `{ app }`), `outputDir`, `waitFor`, `assert`, `sleep`, `setCase`.
 */
export const runMobileApplications39Cases = async (ctx) => {
  const { runCase, selected, browser, page: paired, importApplications, outputDir, waitFor, assert, sleep, setCase } = ctx;
  if (selected && !MOBILE_APPLICATIONS_39_CASE_IDS.some(id => selected.has(id))) return;
  const sel = id => `[data-testid="${id}"]`;

  await runCase('MSP-39-1', async () => {
    setCase('MSP-39-1');
    const { app } = await importApplications([{ localId: 'phone-voice', name: APPLICATION_NAME, fields: [], page: PAGE }]);
    const id = app['phone-voice'];
    assert(Boolean(id), 'Phone Voice imported', { app });

    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
      locale: 'en-US', timezoneId: 'UTC', storageState: await paired.context().storageState() });
    try {
      const cors = { 'access-control-allow-origin': '*' };
      await context.route('**/rest/voice-input', route => route.fulfill({ headers: cors, json: { available: true } }));
      await context.route('**/rest/voice-input/transcribe', route => route.fulfill({ headers: cors,
        json: { output: { text: SPOKEN, detectedLanguage: 'en', noSpeech: false } } }));
      await context.route(url => url.pathname.includes('/agent-conversations/'), route => route.fulfill({ headers: cors,
        json: { address: { bindingId: 'voice-phone', memberAddress: null }, entries: [], earlier: null, working: false, ended: true } }));
      await context.addInitScript(() => {
        // The phone app gives its bridge to the main frame only.
        if (window !== window.top) return;
        const shell = new EventTarget();
        const reply = data => queueMicrotask(() => shell.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(data) })));
        window.__shellMessages = [];
        shell.postMessage = (raw) => {
          const { type, id } = JSON.parse(raw);
          window.__shellMessages.push({ type, at: Date.now() });
          if (type === 'hello') reply({ type: 'shell', recording: true });
          if (type === 'startRecording') reply({ type: 'recordingStarted', id });
          if (type === 'stopRecording') reply({ type: 'recordingFinished', id, wavBase64: 'UklGRg==', limitReached: false });
        };
        window.AutoByteusShell = shell;
      });
      const page = await context.newPage();
      page.setDefaultTimeout(30_000);
      const origin = new URL(paired.url()).origin;
      await page.goto(`${origin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await page.locator(sel('mobile-run-list')).waitFor({ timeout: 60_000 });
      // Applications is a row of the run list's menu (autobyteus-902).
      await page.locator(sel('mobile-menu-button')).click();
      await page.locator(sel('mobile-menu-applications')).click();
      const row = page.locator(sel(`mobile-application-row-${id}`));
      let frame = null;
      const openApp = async () => {
        await row.click();
        await waitFor('the application page', async () => {
          frame = page.frames().find(f => f.url().includes(`/application-pages/${encodeURIComponent(id)}/`) && f.url().includes('/assets/')) ?? null;
          return Boolean(frame) && (await frame.evaluate(() => document.body?.dataset.ready === '1').catch(() => false));
        }, 90_000);
      };
      await openApp();
      // Tap once the page itself is on top: AutoByteus's loading cover lies over a page until it has started.
      const launcher = frame.locator(sel('agent-chat-launcher'));
      await waitFor('the application page uncovered', async () => {
        const at = await launcher.boundingBox();
        return Boolean(at) && page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'IFRAME', [at.x + at.width / 2, at.y + at.height / 2]);
      }, 30_000);
      // Inside the application's page a click is used, as MSP-781-6 does.
      await launcher.click();
      const mic = frame.locator(sel('agent-chat-mic'));
      const box = frame.locator(sel('agent-chat-input'));
      await mic.waitFor();

      const notice = page.locator(sel('application-microphone-notice'));
      const shellTypes = () => page.evaluate(() => window.__shellMessages.map(message => message.type).filter(type => !['hello', 'pageReady'].includes(type)));
      const record = async () => {
        await mic.click();
        await waitFor('recording with the notice', async () => (await mic.getAttribute('aria-label')) === 'Stop recording' && (await notice.isVisible()), 15_000);
      };
      /** `action` must cancel the phone's recording within a second, leave the box as it was and remove the notice. */
      const cancels = async (action) => {
        const before = (await shellTypes()).filter(type => type === 'cancelRecording').length;
        const text = await box.inputValue().catch(() => null);
        const started = Date.now();
        await action();
        await waitFor('the recording cancelled', async () => (await shellTypes()).filter(type => type === 'cancelRecording').length === before + 1, 1_500);
        const ms = Date.now() - started;
        await waitFor('the notice gone', async () => !(await notice.isVisible()), 3_000);
        return { ms, text };
      };
      const bar = () => page.evaluate(() => {
        const rect = id => {
          const node = document.querySelector(`[data-testid="${id}"]`);
          if (!node) return null;
          const box = node.getBoundingClientRect();
          return { left: Math.round(box.left), right: Math.round(box.right), top: Math.round(box.top), bottom: Math.round(box.bottom), width: Math.round(box.width), height: Math.round(box.height) };
        };
        const label = document.querySelector('[data-testid="mobile-application-back"] span');
        const name = document.querySelector('[data-testid="application-microphone-notice-text"]');
        const cancel = document.querySelector('[data-testid="application-microphone-notice-cancel"]');
        return { bar: rect('mobile-application-bar'), back: rect('mobile-application-back'), notice: rect('application-microphone-notice'),
          cancel: rect('application-microphone-notice-cancel'), menu: rect('mobile-application-menu-button'),
          labelDrawn: label ? label.getBoundingClientRect().width > 1 : null, labelText: label?.textContent?.trim() ?? null,
          text: name?.textContent?.trim() ?? null, textCut: name ? name.scrollWidth > name.clientWidth + 1 : null,
          cancelText: cancel?.textContent?.trim() ?? null, cancelCut: cancel ? cancel.scrollWidth > cancel.clientWidth + 1 : null,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });

      await box.fill('Please ');
      await record();
      const layouts = {};
      for (const [width, height] of [[390, 844], [360, 780]]) {
        await page.setViewportSize({ width, height });
        await sleep(400);
        const facts = await bar();
        layouts[width] = facts;
        await page.screenshot({ path: `${outputDir}/MSP-39-1-recording-${width}.png` });
        assert(facts.bar.height === 48 && facts.sideways <= 0, `the bar keeps its height, no sideways scroll at ${width}`, facts);
        assert(facts.notice.left >= facts.back.right - 1 && facts.notice.right <= facts.menu.left + 1 && facts.menu.right <= width
          && facts.notice.top >= facts.bar.top && facts.notice.bottom <= facts.bar.bottom, `the notice fits between ← and ⋮ at ${width}`, facts);
        assert(facts.cancel.height >= 40 && facts.cancel.right <= facts.notice.right + 1 && facts.cancelText === 'Cancel' && facts.cancelCut === false,
          `Cancel is whole and a touch target at ${width}`, facts);
        assert(facts.labelDrawn === false && facts.labelText === 'Applications', `← keeps its name, not drawn, at ${width}`, facts);
        assert(facts.text === `Microphone on for ${APPLICATION_NAME}`, 'the notice names the application', facts);
        assert(facts.back.width >= 44, `← stays a touch target at ${width}`, facts);
      }
      await page.setViewportSize({ width: 390, height: 844 });

      await mic.click();
      await waitFor('the words in the box', async () => (await box.inputValue()) === `Please ${SPOKEN}`, 10_000);
      const afterStop = { shell: await shellTypes(), bar: await bar() };
      await page.screenshot({ path: `${outputDir}/MSP-39-1-words.png` });
      assert(JSON.stringify(afterStop.shell) === JSON.stringify(['startRecording', 'stopRecording']) && !afterStop.bar.notice && afterStop.bar.labelDrawn === true,
        'Stop records once, the notice goes and the label is back', afterStop);

      await record();
      const byCancel = await cancels(() => page.locator(sel('application-microphone-notice-cancel')).tap());
      await record();
      const byMenu = await cancels(() => page.locator(sel('mobile-application-menu-button')).tap());
      // Close the menu as a person does, with a tap outside it (its backdrop lies over the bar).
      await page.getByRole('button', { name: 'Close menu' }).tap();
      await record();
      const byBack = await cancels(() => page.locator(sel('mobile-application-back')).tap());
      await openApp();
      await waitFor('the chat idle again', async () => (await mic.getAttribute('aria-label')) === 'Start voice input', 10_000);
      await sleep(1_000);
      const facts = { layouts, afterStop: afterStop.shell, byCancel, byMenu, byBack, box: await box.inputValue() };
      assert(facts.box === `Please ${SPOKEN}`, 'a cancelled recording adds no words', facts);
      return facts;
    } finally {
      await context.close();
    }
  });
};
