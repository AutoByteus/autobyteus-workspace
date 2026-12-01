// A notice on an earlier trace page, desktop and phone (autobyteus-685 D1, 677 FU-001). A case of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` (`--cases=MSP-685-1` runs only it).
//
// On alpha (scripted AGY `linked_skills`), test-owned data only:
//   MSP-685-1  The Project Task Manager delegates a described task to the Release Notes Writer with its real `delegate_task`:
//              the delegated run begins with its "New task" notice (the work packet, `system.task_delegation`). Echo turns
//              until the run has more than 100 events, so the node's latest window no longer holds the notice. The node's
//              earlier pages (GraphQL) hold it as a notice visual. The desktop (the Nuxt dev frontend, 1440×1000) opens the
//              run and scrolls to the top with the wheel: the first page shows the "New task" row, its own row before the
//              agent's answer; then in Chinese ("新任务"). The phone (the paired production bundle, 390×844) opens the run under
//              its delegator and scrolls to the top: the same row.
import { attachToBrowserContext } from './fixtures/probe-node-access.mjs';
import { waitForDevServerReady } from './fixtures/dev-server-ready.mjs';

const LABEL = { en: 'New task', 'zh-CN': '新任务' };

/** The conversation feed's rows: who speaks, the row's text start, and whether the row is on screen in the feed. */
const feedRows = (page) => page.evaluate(() => {
  const feed = [...document.querySelectorAll('[data-testid="agent-conversation-feed"]')].find((node) => node.getBoundingClientRect().width > 0);
  if (!feed) return null;
  const box = feed.getBoundingClientRect();
  return [...feed.querySelectorAll('.conv-row')].map((row) => {
    const r = row.getBoundingClientRect();
    return { speaker: row.getAttribute('data-speaker'), text: (row.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120),
      onScreen: r.bottom > box.top && r.top < box.bottom };
  });
});

export const runEarlierPageNoticeCases = async (probe) => {
  const { runCase, page, stack, alpha, browser, toList, openRow, ensureUnfolded, shot, waitFor, sleep, assert, selected } = probe;
  if (selected && !selected.has('MSP-685-1')) return;

  await runCase('MSP-685-1', async () => {
    const packet = 'Synthetic work packet: list the release notes of the demo. Marker D1-PACKET.';
    const delegated = await stack.agentCall(stack.ptm, 'delegate_task', { recipient_address: '/release_notes_writer', description: packet });
    const run = /target_agent_run_id\\*"\s*:\s*\\*"([^"\\]+)/.exec(delegated ?? '')?.[1];
    assert(run, 'the delegated run', { delegated: String(delegated).slice(0, 400) });
    await waitFor('the delegated run answered its packet', async () => (await stack.projection(run)).includes('D1-PACKET'), 60_000);

    // More than 100 events: the latest window no longer holds the notice.
    const pageOf = async (beforeCursor = null) => (await alpha.gql(`query($id:String!,$c:String){getRunEventMonitorActiveTracePage(runId:$id,beforeCursor:$c){
      hasEarlier beforeCursor loadedEarlierCount events{eventId visuals{ __typename ... on EventMonitorNoticeVisual { kind senderId content messageId } }}}}`,
      { id: run, c: beforeCursor })).getRunEventMonitorActiveTracePage;
    const noticesOf = (traced) => traced.events.flatMap((event) => event.visuals.filter((visual) => visual.__typename === 'EventMonitorNoticeVisual'));
    let latest = await pageOf();
    let fillers = 0;
    while (!latest.hasEarlier && fillers < 90) {
      fillers += 1;
      await stack.agentSay(run, `ECHO_INPUT D1-FILLER-${fillers}`);
      await waitFor(`filler ${fillers}`, async () => (await stack.projection(run)).includes(`D1-FILLER-${fillers}\\"`), 60_000);
      if (fillers % 5 === 0) latest = await pageOf();
    }
    latest = await pageOf();
    const pages = [latest];
    while (pages.at(-1).hasEarlier && pages.length < 10) pages.push(await pageOf(pages.at(-1).beforeCursor));
    const api = { latestNotices: noticesOf(latest).length, earlierNotices: pages.slice(1).flatMap(noticesOf) };

    const browseToTop = async (target, label) => {
      const feed = target.locator('[data-testid="agent-conversation-feed"]').first();
      await feed.waitFor({ timeout: 60_000 });
      await sleep(1_500);
      for (let round = 0; round < 60; round += 1) {
        const rows = await feedRows(target);
        if (rows?.some((row) => row.speaker === 'system' && row.text.includes(LABEL[label]))) break;
        const box = await feed.boundingBox();
        await target.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await target.mouse.wheel(0, -2_500);
        await sleep(300);
      }
      // The row is in the page: bring the feed to its top so it is on screen (no wheel: nothing more to load).
      await feed.evaluate((el) => { el.scrollTop = 0; });
      await sleep(800);
      const rows = await feedRows(target);
      const at = rows?.findIndex((row) => row.speaker === 'system' && row.text.includes(LABEL[label])) ?? -1;
      return { at, notice: at >= 0 ? rows[at] : null, next: at >= 0 ? rows[at + 1] ?? null : null, rows: rows?.length ?? 0 };
    };
    const desktopIn = async (language) => {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: language === 'en' ? 'en-US' : 'zh-CN', timezoneId: 'UTC' });
      await attachToBrowserContext(context);
      await context.addInitScript((mode) => localStorage.setItem('autobyteus.localization.preference-mode', mode), language);
      const desk = await context.newPage();
      try {
        await waitForDevServerReady(stack.frontendUrl, { timeoutMs: 120_000 });
        await desk.goto(`${stack.frontendUrl}/chat?id=${encodeURIComponent(run)}`, { waitUntil: 'domcontentloaded', timeout: 240_000 });
        const found = await browseToTop(desk, language);
        await shot(desk, `MSP-685-1-desktop-first-page-${language}`);
        return found;
      } finally { await context.close().catch(() => undefined); }
    };
    const desktop = { en: await desktopIn('en'), 'zh-CN': await desktopIn('zh-CN') };

    // The phone: the run under its delegator.
    await toList(page);
    const delegatorKey = `agent:${stack.ptm}`;
    const runKey = `${delegatorKey}/agent:${run}`;
    await waitFor('the delegator in the phone list', async () => (await page.locator(`[data-testid="mobile-run-row-${delegatorKey}"]`).count()) > 0, 60_000);
    await ensureUnfolded(page, delegatorKey);
    await waitFor('the delegated run in the phone list', async () => (await page.locator(`[data-testid="mobile-run-row-${runKey}"]`).count()) > 0, 60_000);
    await openRow(page, runKey);
    const phone = await browseToTop(page, 'en');
    await shot(page, 'MSP-685-1-phone-first-page-en');

    const details = { run, fillers, api, desktop, phone };
    const shown = (found) => found.notice !== null && found.notice.onScreen && found.next?.speaker === 'agent';
    const failures = [
      [latest.hasEarlier && api.latestNotices === 0, 'the setup: the latest window no longer holds the notice'],
      [api.earlierNotices.some((notice) => notice.senderId === 'system.task_delegation' && notice.content.includes('D1-PACKET')), 'D1 the node\'s earlier page holds the notice visual with its sender'],
      [shown(desktop.en), 'D1 the desktop\'s first page shows the "New task" row, its own row before the agent\'s answer (en)'],
      [shown(desktop['zh-CN']), 'D1 the same in Chinese ("新任务")'],
      [shown(phone), 'D1 the phone\'s first page shows the "New task" row'],
    ].filter(([ok]) => !ok).map(([, text]) => text);
    assert(failures.length === 0, failures.join('; '), details);
    return details;
  });
};
