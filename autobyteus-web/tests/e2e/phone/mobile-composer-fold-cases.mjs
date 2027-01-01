// autobyteus-836: real touches on the paired production phone build, scripted AGY only.
// After server + build:mobile-web, run the mobile-shell probe with
// --cases=MSP-836-1,MSP-836-2,MSP-836-3,MSP-836-4,MSP-836-5 --output-dir=<fresh>.
// Phone touch emulation doesn't raise an IME. The software keyboard checks belong to the devices.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { requestSteps } from '../user-action-requests/mobile-request-cases.mjs';

export async function runComposerFoldCases(probe) {
  const { runCase, stack, openPhone, paired, startFromRunList, openRow, shot, waitFor, assert, sleep, phoneWire } = probe;

  // Separate contexts keep the viewport, text size, navigation and unsent drafts local to each case.
  const phone = async (label, check, width = 412, height = 915) => {
    const { context, page } = await openPhone({ width, height, storageState: paired, label });
    const steps = requestSteps({ ...probe, page });
    const byId = id => page.getByTestId(id);
    const feed = byId('agent-conversation-feed');
    const box = byId('agent-event-monitor-composer');
    const field = box.locator('textarea');
    const icon = byId('phone-folded-composer-open');
    const dot = byId('phone-folded-composer-waiting');
    const stop = byId('phone-folded-composer-stop');
    const snap = suffix => shot(page, label + '-' + suffix);
    const open = async id => {
      await startFromRunList(page);
      await openRow(page, 'agent:' + id);
      await field.waitFor();
      assert(!await icon.isVisible(), 'starts open');
    };
    const reply = async body => {
      const file = path.join(stack.workspace, label + '.md');
      await writeFile(file, body);
      const id = await steps.launch();
      await stack.agentSay(id, 'Check this report. REPLY_FILE:' + file);
      await waitFor('stored reply', async () => (await stack.projection(id)).includes('Report complete'));
      await open(id);
      await feed.getByText('Report complete', { exact: true }).waitFor();
    };
    const folded = async (draft = false) => {
      await icon.waitFor({ timeout: 5000 });
      assert(await box.count() === 1 && !await box.isVisible(), 'same region hidden');
      assert(await icon.getAttribute('aria-controls') === await box.getAttribute('id') &&
        await icon.getAttribute('aria-expanded') === 'false', 'controls the collapsed region');
      assert(await dot.isVisible() === draft && await icon.getAttribute('aria-label') ===
        (draft ? 'Open the message box. Your draft is waiting.' : 'Open the message box'), 'dot and spoken name');
    };
    const focused = async () => {
      await field.waitFor({ timeout: 5000 });
      assert(await field.evaluate(e => e === document.activeElement), 'cursor returned on the tap');
      await waitFor('composer takes taps again', () => box.evaluate(e => getComputedStyle(e).pointerEvents === 'auto'), 5000);
    };
    const unfold = async () => { await icon.tap(); await focused(); };
    try {
      return await check({ page, byId, feed, box, field, icon, stop, snap, steps, open, reply, folded, focused, unfold });
    } catch (error) {
      await snap('failure');
      throw error;
    } finally { await context.close(); }
  };

  await runCase('MSP-836-1', () => phone('MSP-836-1', async ({ page, feed, box, icon, snap, reply, folded, unfold }) => {
    await reply('Notes for the team.\n\n```\ncount = 3\n```\n\n| Stage | Result |\n|---|---|\n| Test | Passed |\n\nReport complete');
    const text = feed.getByText('Notes for the team.', { exact: true });
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
    const r = await text.boundingBox();
    // Long press on a word. Chrome on some hosts selects the word; on others make a real mouse selection.
    await touch('touchStart', r.x + 20, r.y + 10);
    await sleep(650);
    await touch('touchEnd');
    assert(await box.isVisible(), 'long press did not fold');
    const selection = () => page.evaluate(() => getSelection().toString().trim());
    if (!await selection()) {
      await page.mouse.move(r.x + 2, r.y + 10);
      await page.mouse.down();
      await page.mouse.move(r.x + 76, r.y + 10, { steps: 10 });
      await page.mouse.up();
    }
    const selected = await selection();
    assert(selected, 'text selected');
    await feed.getByText('Report complete', { exact: true }).tap();
    assert(!await selection() && await box.isVisible(), 'clearing selection only');
    const before = await feed.boundingBox();
    await text.tap({ position: { x: 25, y: 10 } });
    await folded();
    const corner = await icon.boundingBox();
    const after = await feed.boundingBox();
    assert(corner.width === 44 && corner.height === 44 && corner.x === 412 - 12 - 44 &&
      corner.y === 915 - 16 - 44 && after.height > before.height, 'corner and reclaimed height', { corner, before, after });
    await snap('portrait');
    await unfold();
    await feed.locator('pre').first().tap();
    await folded();
    await unfold();
    // Empty space below the short reply.
    await page.touchscreen.tap(130, before.y + before.height - 60);
    await folded();
    await unfold();
    await page.setViewportSize({ width: 915, height: 412 });
    const start = await feed.evaluate(e => e.scrollTop);
    await touch('touchStart', 210, 105);
    await touch('touchMove', 210, 145);
    await touch('touchMove', 210, 195);
    await touch('touchEnd');
    await waitFor('swipe moved conversation', () => feed.evaluate((e, top) => e.scrollTop !== top, start), 5000);
    assert(await box.isVisible(), 'swiping only');
    await feed.getByRole('cell', { name: 'Passed' }).tap();
    await folded();
    const landscape = await icon.boundingBox();
    assert(landscape.x === 915 - 12 - 44 && landscape.y === 412 - 16 - 44, 'landscape corner', landscape);
    await snap('landscape');
    return { selected, corner, landscape, reclaimed: after.height - before.height, foldedOn: ['text', 'code', 'space', 'table'] };
  }));

  await runCase('MSP-836-2', () => phone('MSP-836-2', async ({ page, steps, box, snap }) => {
    const id = await steps.create({ action: 'answer_questions', questions: [{ text: 'Which day?', choices: ['Monday', 'Tuesday'] }] });
    await steps.open(id);
    const card = steps.card(page);
    await card.getByText('Which day?', { exact: false }).first().tap();
    assert(await box.isVisible(), 'request question did not fold');
    const choice = card.getByRole('radio', { name: 'Tuesday' });
    await choice.tap();
    await waitFor('choice selected', async () => await choice.getAttribute('aria-checked') === 'true', 5000);
    assert(await box.isVisible(), 'request choice did not fold');
    await snap('choice');
    return { selected: 'Tuesday', composer: 'open' };
  }));

  await runCase('MSP-836-3', () => phone('MSP-836-3', async ({ page, feed, box, field, icon, snap, reply, folded, focused }) => {
    // No skill menu on the phone (DEC-011); optional tag state is covered by AgentEventMonitor.phoneFold.spec.
    await reply('Report complete');
    const original = await field.elementHandle();
    const filename = 'review-836.txt';
    await box.locator('input[type=file]').first().setInputFiles({ name: filename, mimeType: 'text/plain', buffer: Buffer.from('Review this report') });
    const chip = box.getByText(filename, { exact: false }).first();
    await chip.waitFor();
    await box.getByTestId('context-file-upload-progress').waitFor({ state: 'hidden' });
    const draft = 'Check the references first';
    await field.fill(draft);
    await feed.getByText('Report complete', { exact: true }).tap();
    await folded(true);
    await snap('draft');
    const b = await icon.boundingBox();
    const from = phoneWire.log.length;
    const tap = () => page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    const start = Date.now();
    await tap();
    await sleep(90);
    await tap();
    const elapsed = Date.now() - start;
    assert(elapsed < 500, 'inconclusive: touches exceeded the double-tap window', elapsed);
    await focused();
    assert(await original.evaluate(e => e === document.activeElement) && await field.inputValue() === draft &&
      await chip.isVisible(), 'same field focused with text and file');
    const sends = phoneWire.since(from).filter(f => f.dir === 'up' && f.type === 'SEND_MESSAGE').length;
    assert(sends === 0, 'no send on double tap', sends);
    await snap('restored');
    return { elapsed, sends, sameFieldFocused: true, filename, draft };
  }));

  await runCase('MSP-836-4', () => phone('MSP-836-4', async ({ page, feed, box, field, icon, stop, snap, steps, open, folded, unfold }) => {
    const id = await steps.launch();
    await open(id);
    const marker = 'HOLD_TURN reviewing notes';
    const holds = phoneWire.holds.length;
    await field.fill(marker);
    await box.getByRole('button', { name: 'Send message' }).tap();
    await waitFor('turn in progress', () => phoneWire.holds.length > holds);
    await box.getByRole('button', { name: 'Stop generation' }).waitFor();
    const plain = feed.getByText(marker, { exact: true });
    await plain.tap();
    await folded();
    await stop.waitFor();
    await snap('working');
    await unfold();
    const draft = 'Please pause the review';
    await field.fill(draft);
    await box.getByRole('button', { name: 'Send message' }).waitFor();
    await plain.tap();
    await folded(true);
    const left = await stop.boundingBox();
    const right = await icon.boundingBox();
    assert(left.width === 44 && left.height === 44 && left.y === right.y && right.x - left.x - left.width === 8,
      'working Stop beside draft', { left, right });
    await snap('draft');
    const from = phoneWire.log.length;
    // A slow return path makes the transient spinner observable. No change to the command or node answer.
    phoneWire.extraToPageMs = 800;
    try {
      await stop.tap();
      await waitFor('disabled busy Stop', async () => await stop.getAttribute('aria-label') === 'Stopping…' &&
        await stop.getAttribute('aria-busy') === 'true' && await stop.isDisabled(), 5000);
      await snap('stopping');
      await stop.waitFor({ state: 'detached' });
      await waitFor('interrupt accepted', () => phoneWire.since(from).some(f =>
        f.dir === 'down' && f.type === 'AGENT_COMMAND_ACK' && f.commandType === 'INTERRUPT_GENERATION' && f.state === 'accepted'));
    } finally { phoneWire.extraToPageMs = 0; }
    const stops = phoneWire.since(from).filter(f => f.dir === 'up' && f.type === 'INTERRUPT_GENERATION').length;
    await folded(true);
    assert(stops === 1 && (await icon.boundingBox()).x === right.x && await field.inputValue() === draft, 'stop once, draft kept');
    await snap('stopped');
    return { left, right, stops, busy: 'Stopping…', ack: 'accepted', draft };
  }));

  await runCase('MSP-836-5', () => phone('MSP-836-5', async ({ page, feed, byId, box, field, icon, snap, reply, folded, unfold }) => {
    await startFromRunList(page);
    await byId('mobile-menu-button').tap();
    await byId('mobile-text-size-largest').tap();
    await waitFor('Largest applied', () => page.evaluate(() => document.documentElement.dataset.phoneTextSize === 'largest'));
    await reply([...Array.from({ length: 28 }, (_, i) => 'Section ' + i + ': Review the plan.'), 'Report complete'].join('\n\n'));
    const end = feed.getByText('Report complete', { exact: true });
    const geometry = () => feed.evaluate(e => {
      const row = [...e.querySelectorAll('.conv-row')].at(-1).firstElementChild;
      return { top: e.scrollTop, gap: e.scrollHeight - e.scrollTop - e.clientHeight,
        last: row.getBoundingClientRect().bottom, bottom: e.getBoundingClientRect().bottom };
    });
    const latest = async () => {
      await waitFor('at latest', async () => Math.abs((await geometry()).gap) <= 2, 5000);
      const g = await geometry();
      assert(g.last <= g.bottom + 1, 'last message whole', g);
      return g;
    };
    await end.tap();
    await folded();
    const bottom = await latest();
    const corner = await icon.boundingBox();
    assert(corner.width > 54 && corner.y - bottom.last >= 8, 'Largest clears the last message', { bottom, corner });
    await snap('largest');
    await unfold();
    const reopened = await latest();
    const height = (await box.boundingBox()).height;
    await field.fill('First note\nSecond note\nThird note\nFourth note');
    await waitFor('composer grew', async () => (await box.boundingBox()).height > height + 20);
    const grown = await latest();
    await end.tap();
    await folded(true);
    await latest();
    // Jump to latest is not a scroll indicator: there are no unseen messages or earlier pages.
    await page.mouse.move(140, 320);
    await page.mouse.wheel(0, -400);
    await waitFor('reading earlier paragraphs', async () => (await geometry()).gap > 300, 5000);
    await feed.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const reading = await geometry();
    await unfold();
    const resumed = await geometry();
    assert(reading.top > 0 && reading.gap > 100 && Math.abs(reading.top - resumed.top) <= 2, 'reading position kept', { reading, resumed });
    await snap('reading');
    return { corner, bottom, reopened, grown, reading, resumed };
  }, 360, 780));
}
