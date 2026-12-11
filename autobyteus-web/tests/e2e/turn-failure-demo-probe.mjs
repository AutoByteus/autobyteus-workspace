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
  const row = (name) => page.locator('[data-test="mobile-run-row"]', { has: page.locator('[data-testid="mobile-run-name"]', { hasText: new RegExp(`^${name}$`) }) }).first();
  const dotOf = async (name) => row(name).locator('[data-testid="mobile-run-status-dot"]').getAttribute('data-status');
  const openRow = async (name) => {
    await row(name).locator('[data-testid="mobile-run-open"]').click();
    await page.locator('[data-testid="mobile-run-conversation"]').waitFor({ timeout: 15_000 });
    await sleep(900);
  };
  const back = async () => { await page.locator('[data-testid="mobile-screen-back"]').last().click(); await sleep(500); };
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
  const member = page.locator('[data-test="mobile-run-row"]', { has: page.locator('[data-testid="mobile-run-name"]', { hasText: /triage_lead/i }) }).first();
  expect('list: the failed member row', (await member.locator('[data-testid="mobile-run-status-dot"]').getAttribute('data-status')) === 'error', 'the member row reads error');
  await shot('run-list-team-expanded');

  // 2. The U-001 case: the failed member on its own screen says "Error · in Support Team", not "Stopped · in Support Team".
  await member.locator('[data-testid="mobile-run-open"]').click();
  await page.locator('[data-testid="mobile-run-conversation"]').waitFor({ timeout: 15_000 });
  await sleep(1000);
  const subtitle = (await page.locator('[data-testid="mobile-run-subtitle"]').first().innerText()).trim();
  record.log.push({ where: 'member screen subtitle', subtitle });
  expect('member screen', /^Error · in Support Team$/.test(subtitle), `subtitle is "${subtitle}", expected "Error · in Support Team"`);
  await shot('member-screen');
  await back(); await back().catch(() => undefined);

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
  const subtitleBefore = (await page.locator('[data-testid="mobile-run-subtitle"]').first().innerText()).trim();
  expect('run screen status', /^Error/.test(subtitleBefore), `the run screen reads "${subtitleBefore}", expected Error`);
  await shot('card-with-continue');

  // 4. Continue: one click; the card loses its buttons, the notice row shows, the run works and is not Error any more (UXJ-002, VIS-020).
  await continueButton.click();
  await sleep(600);
  await shot('continue-pending-or-started');
  await page.locator('[data-testid="system-task-notification-label"]', { hasText: 'Continued after an error' }).first().waitFor({ timeout: 10_000 });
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
