// API-07 / API-08: open an installed application by its name on the Applications page, Enter it, and wait until its
// own page (the sandboxed iframe) shows `readySelector`; returns the frame's visible text. Optionally clicks
// `clickSelector` inside the frame and waits for `resultSelector` to have text.
// args: <application name> <readySelector> <screenshot path> [clickSelector] [resultSelector]
export default async ({ page, args, errors }) => {
  const [name, readySelector, shot, clickSelector, resultSelector] = args;
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.waitForTimeout(500);
  await page.evaluate(() => { location.hash = '#/applications'; });
  const card = page.locator('[data-testid="applications-installed"]').getByRole('button', { name: `Open ${name}`, exact: true }).first();
  await card.waitFor({ timeout: 30000 });
  await card.click();
  await page.waitForTimeout(1500);
  const enter = page.locator('[data-testid="application-page-enter"]');
  let entryReason = null;
  if (await enter.count()) {
    entryReason = (await page.locator('[data-testid="application-page-entry-reason"]').textContent().catch(() => null))?.trim() ?? null;
    if (await enter.isEnabled()) await enter.click();
  }
  const deadline = Date.now() + 90000;
  let frame = null;
  const appId = (await page.evaluate(() => location.hash)).split('/')[2]?.split('?')[0] ?? '';
  while (!frame && Date.now() < deadline) {
    for (const f of page.frames()) {
      if (f === page.mainFrame() || !appId || !f.url().includes(appId)) continue;
      if (await f.locator(readySelector).count().catch(() => 0)) { frame = f; break; }
    }
    if (!frame) await page.waitForTimeout(500);
  }
  const hash = await page.evaluate(() => location.hash);
  if (!frame) {
    await page.screenshot({ path: shot });
    const frames = await Promise.all(page.frames().map(async (f) => ({ url: f.url().slice(0, 120), text: (await f.locator('body').innerText().catch(() => '')).slice(0, 300) })));
    throw new Error(`no frame showed ${readySelector}; hash ${hash}; entryReason ${entryReason}; frames ${JSON.stringify(frames)}`);
  }
  let clickResult = null;
  if (clickSelector) {
    await frame.locator(clickSelector).first().click();
    await frame.waitForFunction((sel) => (document.querySelector(sel)?.textContent ?? '').trim().length > 0, resultSelector, { timeout: 60000 });
    clickResult = (await frame.locator(resultSelector).first().textContent())?.trim();
  }
  await page.waitForTimeout(800);
  await page.screenshot({ path: shot });
  const text = (await frame.locator('body').innerText()).replace(/\s+/g, ' ').trim();
  return { hash, entryReason, frameUrl: frame.url().slice(0, 160), text: text.slice(0, 1200), clickResult, errorsSoFar: [...errors] };
};
