// evidence harness, autobyteus-39 API/E2E, 2026-12-22, commit a33b82c655; run from the scratch folder (node step.mjs <cdp port> <file>)
// autobyteus-39 API/E2E, AC-003 in the packaged app: Voice Input off, on, off again through Settings, with the app's chat left open.
import { writeFileSync } from 'node:fs';
import { sleep, waitFor, E } from './cdp.mjs';
import { captureStreams, speak } from './audio.mjs';
import { openApplication } from './app.mjs';

export default async ({ page }) => {
  const out = `${E}/logs/toggle`;
  const result = { startedAt: new Date().toISOString(), states: [], browserErrors: [] };
  const save = () => writeFileSync(`${out}/result.json`, `${JSON.stringify(result, null, 2)}\n`);
  page.on('pageerror', (e) => result.browserErrors.push(`pageerror: ${e.message}`));
  await page.reload(); await sleep(4000);
  await page.getByText('Back to Workspace').click({ timeout: 3000 }).catch(() => undefined);
  const frame = await openApplication(page, 'Configuration Probe');
  const box = () => frame.locator('[data-testid="agent-chat-input"]');
  const mic = () => frame.locator('[data-testid="agent-chat-mic"]');
  if (!(await box().isVisible().catch(() => false))) await frame.locator('[data-testid="agent-chat-launcher"]').click();
  await box().waitFor();
  await frame.evaluate(() => { window.__samePage = 'marker'; });
  const toggleTo = async (on) => {
    await page.getByText('Settings', { exact: true }).last().click(); await sleep(1500);
    await page.getByText('Extensions', { exact: true }).first().click();
    const control = page.getByRole('switch', { name: 'Turn Voice Input on or off' }).or(page.getByRole('button', { name: 'Turn Voice Input on or off' })).first();
    await control.waitFor();
    await control.click();
    await waitFor(`switch ${on}`, async () => (await control.getAttribute('aria-checked')) === String(on), 30000);
    await sleep(1500);
    await page.screenshot({ path: `${out}/settings-${on ? 'on' : 'off'}.png` });
    await page.getByText('Back to Workspace').click(); await sleep(1500);
    await page.locator('[data-test="running-application-row"]', { hasText: 'Configuration Probe' }).first().click();
    await sleep(2500);
  };
  const state = async (label, expected, message) => {
    const o = { label, samePage: await frame.evaluate(() => window.__samePage === 'marker'), chatOpen: await box().isVisible() };
    await waitFor(`${label}: microphone ${expected ? 'shown' : 'absent'}`, async () => (await mic().isVisible()) === expected, 15000);
    o.microphone = await mic().isVisible();
    await box().fill(message);
    const before = await frame.evaluate(() => window.__sent.length);
    await frame.locator('[data-testid="agent-chat-send"]').click();
    await waitFor('sent', async () => (await frame.evaluate(() => window.__sent.length)) === before + 1, 10000);
    o.sent = (await frame.evaluate(() => window.__sent.at(-1)))[1];
    if (expected) {
      await mic().click();
      await waitFor('recording', async () => (await captureStreams()).length === 1, 15000);
      await speak();
      await mic().click();
      await waitFor('words', async () => (await box().inputValue()) === 'Please summarize the meeting notes.', 120000);
      o.words = await box().inputValue();
      await box().fill('');
    }
    await page.screenshot({ path: `${out}/${result.states.length + 1}-${label.replace(/ /g, '-')}.png` });
    result.states.push(o); save(); console.log(JSON.stringify(o));
  };
  try {
    await state('on at the start', true, 'typed while on');
    await toggleTo(false);
    await state('turned off', false, 'typed while off');
    await toggleTo(true);
    await state('turned on again', true, 'typed after on');
    await toggleTo(false);
    await state('turned off again', false, 'typed after off');
    await toggleTo(true);
    result.result = 'Pass';
  } catch (error) { result.result = 'Fail'; result.error = error.message; await page.screenshot({ path: `${out}/failure.png` }); }
  result.finishedAt = new Date().toISOString(); save(); console.log(result.result, result.error ?? '', JSON.stringify(result.browserErrors));
};
