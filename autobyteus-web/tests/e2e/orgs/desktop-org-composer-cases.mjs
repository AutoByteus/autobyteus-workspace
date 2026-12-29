// A fresh Org started from its own view keeps a usable composer on the desktop (autobyteus-684 AC-003, REQ-003). A case
// of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` with its stack and desktop dev server
// (`--cases=MSP-684-1` runs only it), on alpha's scripted Antigravity runtime. The phone's journeys are MSP-82 and MSP-87.
//
//   MSP-684-1 AC-003  The probe's Delivery Org, created and never started, opened on the desktop in its own view; its
//                     first member (planner) chosen in the sidebar. The first message starts the Org and holds the member's
//                     turn on a tool call that waits for a file the case creates. While the member runs, Stop is offered
//                     and enabled (on the base, after the Org's in-band snapshot during the send, Stop stayed disabled).
//                     The case then creates the file: the turn ends by itself, Send comes back enabled, and a second
//                     message (a 2 s turn) is sent from the same composer and answered: Stop, then Send again.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { attachToBrowserContext } from '../fixtures/probe-node-access.mjs';
import { waitForDevServerReady } from '../fixtures/dev-server-ready.mjs';

const STOP = 'Stop generation';
const SEND = 'Send message';

/** @param probe `runCase`, `stack`, `alpha`, `browser`, `shot`, `waitFor`, `sleep`, `assert`, `selected`. */
export const runDesktopOrgComposerCases = async ({ runCase, stack, alpha, browser, shot, waitFor, sleep, assert, selected }) => {
  if (selected && !selected.has('MSP-684-1')) return;
  await runCase('MSP-684-1', async () => {
    const created = (await alpha.gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
      { i: { agentOrgDefinitionId: stack.ids.org, rootConfiguration: stack.runConfig, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    assert(created.success, created.message);
    const orgRunId = created.agentOrgRunId;
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'msp684-'));
    const untilFile = path.join(dir, 'turn-may-end');
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
    await attachToBrowserContext(context);
    await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
    const desk = await context.newPage();
    const button = () => desk.locator(`button[aria-label="${SEND}"], button[aria-label="${STOP}"], button[aria-label="Stopping…"]`).last();
    const state = async () => [await button().getAttribute('aria-label').catch(() => null), await button().isEnabled().catch(() => null)];
    const textarea = () => desk.locator('textarea.composer-text').last();
    const shows = async (marker) => (await desk.locator('body').innerText().catch(() => '')).includes(marker);
    // The button's states over the journey, sampled every 250 ms (kept as its changes).
    const trace = [];
    let tracing = true;
    const started = Date.now();
    const sampling = (async () => { while (tracing) { trace.push([Date.now() - started, ...(await state())]); await sleep(250); } })();
    try {
      await waitForDevServerReady(stack.frontendUrl, { timeoutMs: 120_000 });
      await desk.goto(`${stack.frontendUrl}/workspace?rootSubjectKind=agent_org&definitionId=${stack.ids.org}&orgRunId=${orgRunId}&mode=active`,
        { waitUntil: 'domcontentloaded', timeout: 240_000 });
      // The Org's own view asks for a member: its first one, planner.
      await desk.locator('button[aria-label^="planner,"]').first().click({ timeout: 120_000 });
      await textarea().waitFor({ timeout: 120_000 });
      await sleep(1_500);
      // 1. The first message starts the Org; its turn waits on a tool call until the case creates the file.
      const tag = Math.random().toString(36).slice(2, 6);
      const held = `HELD-684-${tag}`;
      await textarea().fill(`${held} CALL_TOOLS:${JSON.stringify([{ name: 'send_message_to', arguments: { recipient_address: '/msp-684-nobody', content: 'MSP-684-1 held call' }, untilFile }])}`);
      await waitFor('Send enabled for the first message', async () => (await state()).join() === `${SEND},true`, 60_000);
      const sentAt = Date.now() - started;
      await button().click();
      let stopEnabledAt = null;
      await waitFor('Stop offered and enabled while the member runs', async () => (await state()).join() === `${STOP},true`, 60_000)
        .then(() => { stopEnabledAt = Date.now() - started; }).catch(() => undefined);
      await sleep(2_000);
      const whileRunning = { state: await state(), heldShown: await shows(held) };
      await shot(desk, 'MSP-684-1-desktop-while-running');
      // 2. The turn ends by itself: Send comes back enabled.
      await fs.writeFile(untilFile, 'end');
      const endedAt = Date.now() - started;
      await waitFor('the held turn\'s reply', () => shows('CALLED_ALL'), 60_000).catch(() => undefined);
      const after = `AFTER-684-${tag}`;
      // The empty box shows Stop until the turn ends; a typed draft shows Send while it still runs (autobyteus-925).
      const idle = await waitFor('Stop gone after the turn ended', async () => (await state()).join() === `${SEND},false`, 30_000)
        .then(() => true).catch(() => false);
      // The second turn lasts about 2 s (a delayed tool call), so the 250 ms samples see its Stop.
      await textarea().fill(`${after} CALL_TOOLS:${JSON.stringify([{ name: 'send_message_to', arguments: { recipient_address: '/msp-684-nobody', content: 'MSP-684-1 second turn' }, delayMs: 2_000 }])}`);
      let sendBackAt = null;
      if (idle) await waitFor('Send enabled after the turn ended', async () => (await state()).join() === `${SEND},true`, 30_000)
        .then(() => { sendBackAt = Date.now() - started; }).catch(() => undefined);
      await shot(desk, 'MSP-684-1-desktop-send-back');
      // 3. A second message is sent and answered.
      let secondSent = false;
      let secondAt = null;
      if (sendBackAt !== null) {
        secondAt = Date.now() - started;
        await button().click();
        secondSent = await waitFor('the second message sent (the draft cleared)', async () => (await textarea().inputValue()) === '', 30_000).then(() => true).catch(() => false);
      }
      // Answered: after the second send the member ran (Stop) and came back to Send, the message shown.
      const ranThenIdle = () => {
        const since = trace.filter(([at]) => at >= secondAt);
        const stopAt = since.findIndex(([, label]) => label === STOP);
        return stopAt >= 0 && since.slice(stopAt + 1).some(([, label]) => label === SEND);
      };
      const answered = secondSent && await waitFor('the second message answered (Stop, then Send again)', async () => (await shows(after)) && ranThenIdle(), 60_000)
        .then(() => true).catch(() => false);
      await shot(desk, 'MSP-684-1-desktop-second-answered');
      const changes = trace.filter((entry, index) => index === 0 || entry.slice(1).join() !== trace[index - 1].slice(1).join());
      const details = { orgRunId, sentAt, stopEnabledAt, whileRunning, endedAt, sendBackAt, secondSent, answered, buttonChanges: changes };
      assert(stopEnabledAt !== null && whileRunning.state.join() === `${STOP},true` && whileRunning.heldShown,
        'Stop offered and enabled while the member runs its first turn', details);
      assert(sendBackAt !== null && sendBackAt > endedAt, 'Send enabled again once the turn ended by itself', details);
      assert(secondSent && answered, 'a second message sent from the same composer and answered', details);
      return details;
    } finally {
      tracing = false; await sampling.catch(() => undefined);
      await fs.writeFile(untilFile, 'end').catch(() => undefined);
      await context.close().catch(() => undefined);
      await alpha.gql('mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success message}}', { id: orgRunId }).catch(() => undefined);
      await fs.rm(dir, { recursive: true, force: true }).catch(() => undefined);
    }
  });
};
