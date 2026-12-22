// evidence harness, autobyteus-39 API/E2E, 2026-12-22, commit a33b82c655; run from the scratch folder (node step.mjs <cdp port> <file>)
// autobyteus-39 API/E2E, desktop journey in the real Lead Radar: the packaged app of the ticket's commit, its real Voice
// Input extension (built-in faster-whisper), real getUserMedia from a private PipeWire virtual microphone, real clicks.
// Stood in: the agent runtime (the repository's fake Codex CLI) and the speaker (a synthesized sentence).
import { writeFileSync } from 'node:fs';
import { sleep, waitFor, E } from './cdp.mjs';
import { speak, captureStreams } from './audio.mjs';
import { openApplication } from './app.mjs';

const SPOKEN = 'Please summarize the meeting notes.';
export default async ({ page }) => {
  const out = `${E}/logs/journey-lr`;
  const result = { startedAt: new Date().toISOString(), cases: {}, browserErrors: [] };
  const save = () => writeFileSync(`${out}/result.json`, `${JSON.stringify(result, null, 2)}\n`);
  page.on('console', (m) => { if (m.type() === 'error') result.browserErrors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => result.browserErrors.push(`pageerror: ${e.message}`));
  await page.reload(); await sleep(4000);
  await page.getByText('Back to Workspace').click({ timeout: 3000 }).catch(() => undefined);
  let frame = await openApplication(page, 'Lead Radar');
  result.hostUrl = page.url().slice(0, 80);
  const inApp = (id) => frame.locator(`[data-testid="${id}"]`);
  const box = () => inApp('agent-chat-input');
  const mic = () => inApp('agent-chat-mic');
  const micName = () => mic().getAttribute('aria-label');
  const notice = page.getByTestId('application-microphone-notice');
  const noticeText = async () => (await notice.isVisible()) ? (await notice.innerText()).replace(/\s+/g, ' ').trim() : null;
  const toasts = async () => (await page.locator('[data-testid="toast-container"]').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  const shot = (name) => page.screenshot({ path: `${out}/${name}.png` });
  const openChat = async () => {
    if (!(await box().isVisible().catch(() => false))) await inApp('agent-chat-launcher').click();
    await box().waitFor();
  };
  const record = async () => {
    await openChat();
    const t = Date.now();
    await mic().click();
    await waitFor('recording', async () => (await micName()) === 'Stop recording' && await notice.isVisible() && (await captureStreams()).length === 1, 15000);
    return Date.now() - t;
  };
  const releasedAfter = async (action) => {
    const t = Date.now();
    await action();
    await waitFor('the capture stream gone from the audio server', async () => (await captureStreams()).length === 0, 4000);
    return Date.now() - t;
  };
  const idle = () => waitFor('idle', async () => (await captureStreams()).length === 0 && !(await notice.isVisible()) && (await micName()) === 'Start voice input', 8000);
  const stopAndTranscribe = async (expected) => {
    const t = Date.now();
    await mic().click();
    await waitFor('the words in the box', async () => (await box().inputValue()) === expected, 120000);
    return Date.now() - t;
  };
  const run = async (id, title, body) => {
    const o = { title }; result.cases[id] = o;
    try { await body(o); o.result = 'Pass'; }
    catch (error) { o.result = 'Fail'; o.error = error.message; o.toasts = await toasts(); o.notice = await noticeText().catch(() => null); await shot(`${id}-failure`).catch(() => undefined); }
    save(); console.log(o.result, id, title, o.error ?? '');
  };
  const search = async (request) => {
    const count = (await frame.locator('#history button').count()) + 1;
    await frame.locator('#request').fill(request);
    await waitFor('Find leads enabled', () => frame.locator('#start-button').isEnabled());
    await frame.locator('#start-button').click();
    await waitFor(`search ${count} listed`, async () => (await frame.locator('#history button').count()) === count, 60000);
    await waitFor('the chat launcher or panel', async () => await inApp('agent-chat-launcher').isVisible() || box().isVisible(), 60000);
    if (await box().isVisible()) await chatOn(request);
  };
  const history = (text) => frame.locator('#history button', { hasText: text }).first();
  // As a person does: act on the chat only once its header names the search they chose.
  const chatOn = async (text) => {
    await openChat();
    await waitFor(`the chat header names "${text}"`, async () => (await frame.locator('[data-testid="agent-chat-panel"] .abc-head .abc-titles').innerText()).includes(text), 30000);
  };

  await run('D-01', 'first dictation after start-up: real words into the search chat, nothing sent', async (o) => {
    await search('north ridge search');
    await openChat();
    o.streamsBefore = await captureStreams();
    await box().fill('Note: ');
    o.startMs = await record();
    o.noticeText = await noticeText();
    await speak();
    o.status = (await inApp('agent-chat-voice-status').innerText()).replace(/\s+/g, ' ');
    await shot('D-01-recording');
    o.transcribeMs = await stopAndTranscribe(`Note: ${SPOKEN}`);
    await sleep(1500);
    o.box = await box().inputValue();
    o.inChat = (await inApp('agent-chat-panel').innerText()).includes(SPOKEN);
    await waitFor('microphone released', async () => (await captureStreams()).length === 0, 8000);
    await shot('D-01-words-in-box');
    if (o.inChat) throw new Error('the words were sent by dictation');
    if (!/^Microphone on for Lead Radar/.test(o.noticeText)) throw new Error('notice');
  });

  await run('D-02', 'the words are edited and Send delivers exactly the edited text through Lead Radar', async (o) => {
    const edited = `Note: ${SPOKEN} Only for Berlin.`;
    await box().fill(edited);
    const sent = [];
    const seen = (r) => { if (r.method() === 'POST' && (r.postData() ?? '').includes('Berlin')) sent.push({ path: new URL(r.url()).pathname.split('/backend/')[1], body: r.postData() }); };
    page.context().on('request', seen);
    await inApp('agent-chat-send').click();
    await waitFor('the sent message in the chat', async () => (await inApp('agent-chat-panel').innerText()).includes('Only for Berlin.'), 60000);
    await waitFor('the box emptied', async () => (await box().inputValue()) === '', 10000);
    page.context().off('request', seen);
    o.requests = sent;
    const text = sent.length === 1 ? JSON.parse(sent[0].body).input.text : null;
    if (text !== edited || sent[0].path !== 'commands/sendChatMessage') throw new Error('not exactly the edited text');
    await shot('D-02-sent');
  });

  await run('D-03', 'changing the search while recording and while transcribing: no words in either box', async (o) => {
    await search('south field search');
    await chatOn('south field');
    await box().fill('second draft');
    await record();
    await speak();
    o.releasedWhileRecordingMs = await releasedAfter(() => history('north ridge').click());
    await chatOn('north ridge'); await idle();
    o.firstBoxAfter = await box().inputValue();
    await history('south field').click(); await chatOn('south field');
    o.secondBoxAfter = await box().inputValue();
    await record();
    await speak();
    await mic().click();
    await waitFor('transcribing', async () => (await micName()) === 'Transcribing...', 3000);
    await history('north ridge').click(); await chatOn('north ridge');
    await sleep(12000);
    o.firstBoxAfterTranscribing = await box().inputValue();
    await history('south field').click(); await chatOn('south field');
    o.secondBoxAfterTranscribing = await box().inputValue();
    if (o.firstBoxAfter !== '' || o.secondBoxAfter !== 'second draft' || o.firstBoxAfterTranscribing !== '' || o.secondBoxAfterTranscribing !== 'second draft') throw new Error('words or drafts misplaced');
    await box().fill('');
    await record(); await speak();
    o.transcribeMs = await stopAndTranscribe(SPOKEN);
    await history('north ridge').click(); await chatOn('north ridge');
    o.firstBox = await box().inputValue();
    await history('south field').click(); await chatOn('south field');
    o.secondBox = await box().inputValue();
    if (o.firstBox !== '' || o.secondBox !== SPOKEN) throw new Error('drafts mixed');
    await box().fill('kept');
  });

  await run('D-04', 'notice Cancel, closing the chat, leaving the app: the microphone is released at the audio server', async (o) => {
    await record();
    o.cancelMs = await releasedAfter(() => page.getByTestId('application-microphone-notice-cancel').click());
    await idle();
    await record();
    o.closeChatMs = await releasedAfter(() => inApp('agent-chat-close').click());
    await openChat(); await idle();
    await record(); await speak();
    o.leaveMs = await releasedAfter(() => page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first().click());
    o.noticeAfterLeaving = await noticeText();
    await sleep(6000);
    await page.locator('[data-test="running-application-row"]').first().click();
    await sleep(1500);
    await openChat(); await idle();
    o.box = await box().inputValue();
    if (o.noticeAfterLeaving !== null || o.box !== 'kept' || Math.max(o.cancelMs, o.closeChatMs, o.leaveMs) > 1500) throw new Error(JSON.stringify(o));
  });

  await run('D-05', 'controls menu and Stop question over the app discard; a menu during transcription keeps the words', async (o) => {
    const openMenu = async () => { await page.locator('[data-testid="application-controls-menu-button-row"]').first().click(); await page.getByTestId('application-controls-menu-row').waitFor(); };
    await record(); await speak();
    o.menuMs = await releasedAfter(openMenu);
    await shot('D-05-menu');
    await page.keyboard.press('Escape'); await idle();
    await record();
    o.stopQuestionMs = await releasedAfter(async () => { await openMenu(); await page.getByTestId('application-controls-stop').click(); });
    await page.locator('[role="dialog"] button').first().click(); await openChat(); await idle();
    o.boxAfterDiscards = await box().inputValue();
    await box().fill('');
    await record(); await speak();
    await mic().click();
    await waitFor('transcribing', async () => (await micName()) === 'Transcribing...', 3000);
    await openMenu();
    await waitFor('words with the menu open', async () => (await box().inputValue()) === SPOKEN, 120000);
    o.menuOpenWhenWordsArrived = await page.getByTestId('application-controls-menu-row').isVisible();
    await page.keyboard.press('Escape');
    if (o.boxAfterDiscards !== 'kept' || !o.menuOpenWhenWordsArrived) throw new Error(JSON.stringify(o));
  });

  await run('D-06', 'real silence: AutoByteus says no speech was detected; the box keeps its text', async (o) => {
    await box().fill('keep me');
    await record();
    await sleep(3000);
    await mic().click();
    await waitFor('the no-speech message', async () => (await toasts()).includes('No speech detected'), 120000);
    await idle();
    o.toast = await toasts(); o.box = await box().inputValue();
    await shot('D-06-no-speech');
    if (o.box !== 'keep me') throw new Error(JSON.stringify(o));
  });

  await run('D-07', 'full screen in the real desktop window: the notice stands under the Esc note; Cancel works there', async (o) => {
    await page.locator('[data-testid="application-controls-menu-button-row"]').first().click();
    await page.getByTestId('application-controls-fullScreen').click();
    await sleep(800);
    await openChat();
    await mic().click();
    await waitFor('notice', () => notice.isVisible(), 8000);
    o.boxes = await page.evaluate(() => Object.fromEntries(['application-full-screen-esc-note', 'application-microphone-notice'].map((id) => {
      const b = document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect();
      return [id, b ? { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) } : null];
    })));
    o.viewport = await page.evaluate(() => [innerWidth, innerHeight, Boolean(document.fullscreenElement)]);
    await shot('D-07-full-screen');
    o.cancelMs = await releasedAfter(() => page.getByTestId('application-microphone-notice-cancel').click());
    await page.keyboard.press('Escape');
    await sleep(1500);
    o.afterEsc = await page.evaluate(() => Boolean(document.fullscreenElement));
    const note = o.boxes['application-full-screen-esc-note']; const n = o.boxes['application-microphone-notice'];
    if (!note || !n || n.y < note.y + note.height) throw new Error(`placement ${JSON.stringify(o.boxes)}`);
  });
  result.finishedAt = new Date().toISOString(); save();
};
