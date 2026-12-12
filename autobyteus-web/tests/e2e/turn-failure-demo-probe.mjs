#!/usr/bin/env node
// The failed-turn card, Continue and the Error status on the phone (autobyteus-83, UI spec UXJ-001, UXJ-002, UXJ-007, UXJ-008;
// the U-001 case: a stopped Team's failed member read "Stopped"). The demo build (`pnpm build:mobile-web --demo`) opened at
// `/?scenario=failed-turn`: the Codex run and the Support Team's `triage_lead` ended their latest turn with a usage limit and
// are stopped. Unlike the other demo probes this one expects the words "Error" and "usage limit": the scenario is the failure.
//
// Command: node tests/e2e/turn-failure-demo-probe.mjs [--output-dir=<dir>]   (after `pnpm -C autobyteus-web build:mobile-web --demo`)
import { runDemoProbe, SIZES } from './mobile-demo-probe-support.mjs';

const phone = SIZES.filter((size) => size.label.startsWith('iphone'));

await runDemoProbe('turn-failure-demo', async (tools) => {
  const { page, sleep, shot, expect, record } = tools;
  const row = (name) => page.locator('[data-test="mobile-run-row"]', { has: page.locator('[data-testid="mobile-run-name"]', { hasText: new RegExp(`^${name}$`, 'i') }) }).first();
  const dotOf = async (name) => row(name).locator('[data-testid="mobile-run-status-dot"]').getAttribute('data-status');
  const openRow = async (name) => {
    await row(name).locator('[data-testid="mobile-run-open"]').click();
    await page.locator('[data-testid="mobile-run-conversation"]').waitFor({ timeout: 15_000 });
    await sleep(900);
  };
  const back = async () => { await page.getByRole('button', { name: 'Back to runs' }).click(); await sleep(500); };
  const showOlder = async () => {
    const older = page.locator('[data-testid="mobile-run-list-show-older"]');
    if (await older.count()) { await older.first().click(); await sleep(400); }
  };

  // 1. The run list: a stopped run whose latest turn failed reads Error (red dot), not Stopped; a Team with such a member too (UXJ-007, VIS-016).
  await showOlder();
  await shot('run-list');
  expect('list: the failed Codex run', (await dotOf('Codex')) === 'error', `Codex dot is "${await dotOf('Codex')}", expected "error"`);
  expect('list: a stopped run that never failed', (await dotOf('Writing Coach')) === 'offline', 'Writing Coach keeps its own status');
  expect('list: the Team with a failed member', (await dotOf('Support Team')) === 'error', `Support Team dot is "${await dotOf('Support Team')}", expected "error"`);
  const supportToggle = row('Support Team').locator('[data-testid="mobile-run-toggle"]');
  if ((await supportToggle.getAttribute('aria-expanded')) === 'false') { await supportToggle.click(); await sleep(400); }
  const member = page.locator('[data-test="mobile-run-row"]', { has: page.locator('[data-testid="mobile-run-name"]', { hasText: /^triage lead$/i }) }).first();
  expect('list: the failed member row', (await member.locator('[data-testid="mobile-run-status-dot"]').getAttribute('data-status')) === 'error', 'the member row reads error');
  await shot('run-list-team-expanded');

  // 2. The U-001 case: the failed member on its own screen says "Error · in <the Team>", not "Stopped · in <the Team>".
  await member.locator('[data-testid="mobile-run-open"]').click();
  await page.locator('[data-testid="mobile-run-conversation"]').waitFor({ timeout: 15_000 });
  await sleep(1000);
  const subtitle = (await page.locator('[data-testid="mobile-run-subtitle"]').first().innerText()).trim();
  record.log.push({ where: 'member screen subtitle', subtitle });
  expect('member screen', /^Error · in support team$/i.test(subtitle), `subtitle is "${subtitle}", expected "Error · in support team"`);
  await shot('member-screen');
  await back();

  // 3. The failed standalone run: the card at the turn, with Continue (UXJ-001, VIS-017).
  await showOlder();
  await openRow('Codex');
  const card = page.locator('[data-testid="turn-failure-card"]');
  await card.waitFor({ timeout: 10_000 });
  const title = (await card.locator('[data-testid="turn-failure-title"]').innerText()).trim();
  expect('card title', title === 'Codex App Server usage limit reached', `title is "${title}"`);
  expect('card guidance', /Switch the model, or continue (after the reset|later)\./.test(await card.locator('[data-testid="turn-failure-guidance"]').innerText()), 'the usage-limit guidance');
  expect('card message behind a disclosure', (await card.locator('details summary').innerText()).trim() === 'Show the runtime’s message', 'the disclosure');
  expect('one card, no error row of its own', (await page.locator('[data-testid="turn-failure-card"]').count()) === 1 && (await page.locator('.error-segment:not([data-testid="turn-failure-card"])').count()) === 0, 'one card and no ErrorSegment');
  const continueButton = card.locator('[data-testid="turn-failure-continue"]');
  expect('Continue', (await continueButton.innerText()).trim() === 'Continue', 'the Continue button');
  const height = (await continueButton.boundingBox())?.height ?? 0;
  record.log.push({ where: 'Continue height', height });
  expect('Continue is a phone touch target', height >= 44, `the button is ${height}px high`);
  const subtitleBefore = (await page.locator('[data-testid="mobile-run-subtitle"]').first().innerText()).trim();
  expect('run screen status', /^Error/.test(subtitleBefore), `the run screen reads "${subtitleBefore}", expected Error`);
  await shot('card-with-continue');

  // 4. Continue: one click; the card loses its buttons, the notice row shows, the run works and is not Error any more (UXJ-002, VIS-020).
  await continueButton.click();
  await sleep(600);
  await shot('continue-pending-or-started');
  await page.getByText('Continued after an error', { exact: true }).first().waitFor({ timeout: 10_000 });
  await card.locator('[data-testid="turn-failure-actions"]').waitFor({ state: 'detached', timeout: 10_000 });
  expect('after Continue: the card keeps its text, no buttons', (await card.locator('[data-testid="turn-failure-title"]').count()) === 1, 'the card is still there');
  expect('after Continue: no user message row for the continue', (await page.getByText('Continue the task where it was left off.').count()) >= 1, 'the continue sentence shows once, as a notice');
  await sleep(9000);
  const subtitleAfter = (await page.locator('[data-testid="mobile-run-subtitle"]').first().innerText()).trim();
  expect('after Continue: the status left Error', !/^Error/.test(subtitleAfter), `the run screen reads "${subtitleAfter}"`);
  await shot('after-continue');
  await back();
  expect('list after Continue: the run is no longer Error', (await dotOf('Codex')) !== 'error', `Codex dot is "${await dotOf('Codex')}"`);
  await shot('run-list-after-continue');
}, phone, { path: '/?scenario=failed-turn' });

// Switch model and continue on the phone (autobyteus-83 REQ-009/010, UI spec UXJ-003, VIS-018/019): a fresh demo, the failed Codex
// run. "Switch model" opens the form under the card's buttons; the node's suggestion is preselected with its pill; the product's
// model menu is a bottom sheet on the phone and lists only what can run now (the failed, blocked model is not there); a pick and
// "Switch and continue" give the switch marker row, then the continue notice, and the run leaves Error.
await runDemoProbe('turn-failure-switch-demo', async (tools) => {
  const { page, sleep, shot, expect, record } = tools;
  const older = page.locator('[data-testid="mobile-run-list-show-older"]');
  if (await older.count()) { await older.first().click(); await sleep(400); }
  await page.locator('[data-test="mobile-run-row"]', { has: page.locator('[data-testid="mobile-run-name"]', { hasText: /^Codex$/i }) }).first()
    .locator('[data-testid="mobile-run-open"]').click();
  await page.locator('[data-testid="mobile-run-conversation"]').waitFor({ timeout: 15_000 });
  const card = page.locator('[data-testid="turn-failure-card"]');
  await card.waitFor({ timeout: 10_000 });

  const switchButton = card.locator('[data-testid="turn-failure-switch"]');
  expect('Switch model beside Continue', (await switchButton.innerText()).trim() === 'Switch model', 'the Switch model button');
  const touch = (await switchButton.boundingBox())?.height ?? 0;
  record.log.push({ where: 'Switch model height', height: touch });
  expect('Switch model is a phone touch target', touch >= 44, `the button is ${touch}px high`);
  await shot('card-with-switch');

  await switchButton.click();
  const picker = card.locator('[data-testid="turn-failure-picker"]');
  await picker.waitFor({ timeout: 10_000 });
  await picker.locator('[data-testid="turn-failure-model-row"]').waitFor({ timeout: 10_000 });
  const trigger = picker.locator('[data-test="chat-model-trigger"]');
  const triggerText = (await trigger.innerText()).replace(/\s+/g, ' ').trim();
  record.log.push({ where: 'picker trigger', triggerText });
  expect('the suggestion is preselected, with its pill', /sample-model/i.test(triggerText) && (await picker.locator('[data-testid="turn-failure-suggested-chip"]').innerText()).trim() === 'Suggested', `trigger reads "${triggerText}"`);
  expect('the explanation', (await picker.locator('[data-testid="turn-failure-picker-explain"]').innerText()).startsWith('Switches this run to the model you pick'), 'the picker explanation');
  await shot('picker-open');

  // The product's model menu, as a sheet: Suggested first, then runtimes; the failed (blocked) model is not offered.
  await trigger.click();
  await page.locator('[data-test="chat-model-menu"]').waitFor({ timeout: 5_000 });
  const menuText = (await page.locator('[data-test="chat-model-menu"]').innerText()).replace(/\s+/g, ' ');
  expect('the menu lists Suggested before Runtimes', menuText.indexOf('Suggested') >= 0 && menuText.indexOf('Suggested') < menuText.indexOf('Runtimes'), menuText.slice(0, 200));
  await shot('model-menu-sheet');
  await page.locator('[data-test="chat-runtime-codex_app_server"]').click();
  await sleep(400);
  const codexModels = (await page.locator('[data-test="chat-model-menu"] [role="menuitemradio"]').allInnerTexts()).map((text) => text.replace(/\s+/g, ' ').trim());
  record.log.push({ where: 'Codex models offered', codexModels });
  expect('the failed, blocked model is not offered', !codexModels.some((text) => /Sample Codex model/.test(text)) && codexModels.some((text) => /Sample Codex mini/.test(text)), `Codex offers ${JSON.stringify(codexModels)}`);
  await shot('model-menu-codex-models');
  // The node refuses the first pick ("Sample Codex fast"): one line on the card, nothing changed, the form stays open (TR-008, VIS-014).
  await page.locator('[data-test="chat-model-menu"] [role="menuitemradio"]', { hasText: /Sample Codex fast/ }).click();
  await sleep(300);
  await picker.locator('[data-testid="turn-failure-picker-submit"]').click();
  const refusal = card.locator('[data-testid="turn-failure-refusal"]');
  await refusal.waitFor({ timeout: 10_000 });
  const refusalText = (await refusal.innerText()).replace(/\s+/g, ' ').trim();
  record.log.push({ where: 'refused switch', refusalText });
  expect('the refusal is one line in the node\'s words', refusalText === 'Couldn\u2019t switch: Sample Codex fast is not available on this node right now. Nothing changed.', `the card reads "${refusalText}"`);
  expect('the form stays open after a refused switch', (await card.locator('[data-testid="turn-failure-picker"]').count()) === 1, 'the picker is still there');
  expect('Continue and Switch model work again', !(await card.locator('[data-testid="turn-failure-continue"]').isDisabled()) && !(await switchButton.isDisabled()), 'both buttons are enabled');
  expect('no marker or continue row was added', !(await page.locator('[data-testid="mobile-run-conversation"]').innerText()).includes('Model changed from'), 'the conversation has no switch marker');
  await shot('switch-refused-form-open');
  await picker.locator('[data-test="chat-model-trigger"]').click();
  await page.locator('[data-test="chat-model-menu"]').waitFor({ timeout: 5_000 });
  await page.locator('[data-test="chat-runtime-codex_app_server"]').click();
  await sleep(400);
  await page.locator('[data-test="chat-model-menu"] [role="menuitemradio"]', { hasText: /Sample Codex mini/ }).click();
  await sleep(300);
  expect('the pill shows only on the suggested model', (await picker.locator('[data-testid="turn-failure-suggested-chip"]').count()) === 0, 'no pill on a picked model');
  await shot('picked-model');

  // Switch and continue: the marker row, then the continue notice; the card loses its buttons; the run is not Error.
  await picker.locator('[data-testid="turn-failure-picker-submit"]').click();
  await page.getByText('Model changed from demo/sample-codex-model to demo/sample-codex-mini.', { exact: true }).first().waitFor({ timeout: 10_000 });
  await page.getByText('Continued after an error', { exact: true }).first().waitFor({ timeout: 10_000 });
  await card.locator('[data-testid="turn-failure-actions"]').waitFor({ state: 'detached', timeout: 10_000 });
  expect('the form is gone with the buttons', (await page.locator('[data-testid="turn-failure-picker"]').count()) === 0, 'no picker after the switch');
  const body = await page.locator('[data-testid="mobile-run-conversation"]').innerText();
  const marker = body.indexOf('Model changed from');
  const notice = body.indexOf('Continue the task where it was left off.');
  expect('marker row before the continue notice', marker >= 0 && notice > marker, `marker at ${marker}, notice at ${notice}`);
  await shot('after-switch');

  // REQ-011: the continue row after a switch carries the hand-over, collapsed under "Show the full message"; opened it wraps
  // inside the phone and shows the hand-over, a blank line, then the sentence.
  const toggle = page.locator('[data-testid="full-message"]').first();
  await toggle.waitFor({ timeout: 10_000 });
  expect('the toggle reads "Show the full message" and starts collapsed',
    (await toggle.locator('[data-testid="full-message-toggle"]').innerText()).trim() === 'Show the full message'
      && (await toggle.getAttribute('open')) === null, 'the collapsed toggle');
  expect('only the continue row has the toggle (the marker row has none)', (await page.locator('[data-testid="full-message"]').count()) === 1, 'one toggle');
  await toggle.locator('[data-testid="full-message-toggle"]').click();
  const fullText = await toggle.locator('[data-testid="full-message-text"]').innerText();
  record.log.push({ where: 'full message', fullText });
  expect('the full message is the hand-over, a blank line, the sentence',
    fullText.startsWith('[System: runtime hand-over]') && fullText.endsWith('\n\nContinue the task where it was left off.'), fullText.slice(-120));
  const box = await toggle.locator('[data-testid="full-message-text"]').boundingBox();
  const viewport = page.viewportSize();
  expect('the full message fits the phone width', !!box && !!viewport && box.x >= 0 && box.x + box.width <= viewport.width, `box ${JSON.stringify(box)}`);
  await shot('full-message-open');
  await sleep(9000);
  const subtitle = (await page.locator('[data-testid="mobile-run-subtitle"]').first().innerText()).trim();
  expect('after the switch the status left Error', !/^Error/.test(subtitle), `the run screen reads "${subtitle}"`);
}, phone, { path: '/?scenario=failed-turn' });
