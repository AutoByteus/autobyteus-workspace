// evidence harness, autobyteus-39 API/E2E, 2026-12-22, commit a33b82c655; run from the scratch folder (node step.mjs <cdp port> <file>)
// autobyteus-39 API/E2E, packaged desktop: refusals and isolation, with the browser probe's own page imported as an application.
// Playwright's evaluate counts as a user action, so in the timer cases only the audio server is watched until the request has passed.
import { writeFileSync } from 'node:fs';
import { sleep, waitFor, E } from './cdp.mjs';
import { captureStreams, speak } from './audio.mjs';
import { openApplication } from './app.mjs';

export default async ({ page }) => {
  const out = `${E}/logs/refusals`;
  const result = { startedAt: new Date().toISOString(), cases: {}, browserErrors: [] };
  const save = () => writeFileSync(`${out}/result.json`, `${JSON.stringify(result, null, 2)}\n`);
  page.on('pageerror', (e) => result.browserErrors.push(`pageerror: ${e.message}`));
  await page.reload(); await sleep(4000);
  await page.getByText('Back to Workspace').click({ timeout: 3000 }).catch(() => undefined);
  let frame = await openApplication(page, 'Configuration Probe');
  const notice = page.getByTestId('application-microphone-notice');
  const mic = () => frame.locator('[data-testid="agent-chat-mic"]');
  const box = () => frame.locator('[data-testid="agent-chat-input"]');
  const messages = () => frame.evaluate(() => window.__messages.map((m) => ({ envelope: Object.keys(m).sort(), payload: Object.keys(m.payload).sort(), update: m.payload.update })));
  const openChat = async () => { if (!(await box().isVisible().catch(() => false))) await frame.locator('[data-testid="agent-chat-launcher"]').click(); await box().waitFor(); await mic().waitFor(); };
  const watchStreams = async (ms) => { let most = 0; const end = Date.now() + ms; while (Date.now() < end) { most = Math.max(most, (await captureStreams()).length); await sleep(200); } return most; };
  const run = async (id, title, body) => {
    const o = { title }; result.cases[id] = o;
    try { await body(o); o.result = 'Pass'; }
    catch (error) { o.result = 'Fail'; o.error = error.message; await page.screenshot({ path: `${out}/${id}-failure.png` }).catch(() => undefined); }
    save(); console.log(o.result, id, title, o.error ?? '');
  };
  const check = (ok, o) => { if (!ok) throw new Error(JSON.stringify(o)); };
  const newEnded = async (before) => (await messages()).slice(before).map((m) => m.update).filter((u) => u.kind !== 'status');
  await openChat();

  await run('R-01', "the application page's own getUserMedia is refused inside the packaged app", async (o) => {
    o.ownMicrophone = await frame.evaluate(() => window.__ownMicrophone());
    o.streams = await captureStreams();
    o.frame = await page.locator('iframe[src*="/application-pages/"]').first().evaluate((f) => ({ sandbox: f.getAttribute('sandbox'), allow: f.getAttribute('allow') }));
    await page.screenshot({ path: `${out}/R-01-chat-with-microphone.png` });
    check(o.ownMicrophone !== 'allowed' && o.frame.sandbox === 'allow-scripts allow-forms allow-modals' && o.streams.length === 0 && !/microphone/.test(o.frame.allow ?? ''), o);
  });

  await run('R-02', "a timer's request 6 s after the last click is refused", async (o) => {
    const before = (await messages()).length;
    await frame.locator('#later').click();
    o.mostStreams = await watchStreams(8000);
    o.answers = await newEnded(before);
    o.noticeVisible = await notice.isVisible();
    check(o.mostStreams === 0 && !o.noticeVisible && o.answers.length === 1 && o.answers[0].kind === 'ended' && o.answers[0].text === null, o);
  });

  await run('R-03', 'control: the same request right after a user action records; a second one is refused meanwhile', async (o) => {
    const before = (await messages()).length;
    await frame.locator('#a').click();
    await frame.evaluate(() => window.__byHand({ kind: 'start', dictationId: 'hand-1' }));
    await waitFor('recording', async () => (await captureStreams()).length === 1 && await notice.isVisible(), 10000);
    o.notice = (await notice.innerText()).replace(/\s+/g, ' ');
    await frame.evaluate(() => window.__byHand({ kind: 'start', dictationId: 'hand-2' }));
    await sleep(1000);
    o.streamsAfterSecond = (await captureStreams()).length;
    await frame.evaluate(() => window.__byHand({ kind: 'cancel', dictationId: 'hand-1' }));
    await waitFor('released', async () => (await captureStreams()).length === 0 && !(await notice.isVisible()), 4000);
    o.answers = await newEnded(before);
    const second = o.answers.find((u) => u.dictationId === 'hand-2');
    check(o.streamsAfterSecond === 1 && second?.kind === 'ended' && second.text === null, o);
  });

  await run('R-04', 'a request naming another launch gets no answer and records nothing', async (o) => {
    const before = (await messages()).length;
    await frame.locator('#a').click();
    await frame.evaluate(() => window.__byHand({ kind: 'start', dictationId: 'other' }, { iframeLaunchId: 'not-this-launch' }));
    o.mostStreams = await watchStreams(2500);
    o.answers = (await messages()).length - before;
    check(o.mostStreams === 0 && o.answers === 0, o);
  });

  await run('R-05', 'a timer just after the user typed in Configure (the page is covered) is refused', async (o) => {
    const before = (await messages()).length;
    await frame.locator('#later').click();
    const t = Date.now();
    await sleep(3000);
    await page.locator('[data-testid="application-controls-menu-button-row"]').first().click();
    await page.getByTestId('application-controls-configure').click();
    await page.getByTestId('application-configure-panel').waitFor();
    await sleep(2000);
    await page.keyboard.press('Shift');
    await page.getByTestId('application-configure-panel').click({ position: { x: 5, y: 5 } });
    o.mostStreams = await watchStreams(Math.max(500, 8000 - (Date.now() - t)));
    o.answers = await newEnded(before);
    await page.screenshot({ path: `${out}/R-05-configure-open.png` });
    await page.keyboard.press('Escape');
    await sleep(800);
    o.panelStillOpen = await page.getByTestId('application-configure-panel').isVisible();
    check(o.mostStreams === 0 && o.answers.length === 1 && o.answers[0].kind === 'ended' && o.answers[0].text === null, o);
  });

  await run('R-06', 'a timer while the application is not shown is refused', async (o) => {
    await openChat();
    const before = (await messages()).length;
    await frame.locator('#later').click();
    const t = Date.now();
    await page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first().click();
    await sleep(4500);
    await page.locator('main').first().click({ position: { x: 300, y: 300 } });
    o.mostStreams = await watchStreams(Math.max(500, 8000 - (Date.now() - t)));
    await page.locator('[data-test="running-application-row"]', { hasText: 'Configuration Probe' }).first().click();
    await sleep(1500);
    await openChat();
    o.answers = await newEnded(before);
    check(o.mostStreams === 0 && o.answers.length === 1 && o.answers[0].kind === 'ended' && o.answers[0].text === null, o);
  });

  await run('R-07', 'every message the page received carries only the contract fields', async (o) => {
    const all = await messages();
    const fields = { status: 'available,busy,kind', phase: 'dictationId,kind,phase', ended: 'dictationId,kind,text' };
    o.count = all.length;
    o.envelopes = [...new Set(all.map((m) => m.envelope.join(',')))];
    o.payloads = [...new Set(all.map((m) => m.payload.join(',')))];
    o.updates = [...new Set(all.map((m) => `${m.update.kind}: ${Object.keys(m.update).sort().join(',')}`))];
    check(all.length > 0 && all.every((m) => Object.keys(m.update).sort().join(',') === fields[m.update.kind]), o);
  });

  await run('R-08', 'switching to another running application while recording: released, no words in either', async (o) => {
    await openChat();
    await box().fill('probe draft');
    await mic().click();
    await waitFor('recording', async () => (await captureStreams()).length === 1 && await notice.isVisible(), 15000);
    await speak();
    const t = Date.now();
    await page.locator('[data-test="running-application-row"]', { hasText: 'Lead Radar' }).first().click();
    await waitFor('released', async () => (await captureStreams()).length === 0, 4000);
    o.releasedMs = Date.now() - t;
    await sleep(8000);
    o.noticeVisible = await notice.isVisible();
    const lead = await waitFor('Lead Radar page', async () => {
      for (const f of page.frames().filter((x) => x.url().includes('/application-pages/'))) if (await f.locator('#request').isVisible().catch(() => false)) return f;
      return null;
    }, 30000);
    if (!(await lead.locator('[data-testid="agent-chat-input"]').isVisible())) await lead.locator('[data-testid="agent-chat-launcher"]').click();
    o.otherAppBox = await lead.locator('[data-testid="agent-chat-input"]').inputValue();
    await page.locator('[data-test="running-application-row"]', { hasText: 'Configuration Probe' }).first().click();
    await sleep(1500);
    await openChat();
    o.ownBox = await box().inputValue();
    o.sent = await frame.evaluate(() => window.__sent);
    await page.screenshot({ path: `${out}/R-08-back.png` });
    check(!o.noticeVisible && !o.otherAppBox.includes('meeting') && o.ownBox === 'probe draft' && o.sent.length === 0, o);
  });
  result.finishedAt = new Date().toISOString(); save();
};
