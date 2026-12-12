// API-08: in the entered Brief Studio page, create a brief through its TypeScript page (typed GraphQL client) and wait
// until the list shows it. args: <screenshot path>
export default async ({ page, args }) => {
  const [shot] = args;
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.waitForTimeout(400);
  await page.evaluate(() => { location.hash = '#/applications'; });
  await page.locator('[data-testid="applications-installed"]').getByRole('button', { name: 'Open Brief Studio', exact: true }).first().click();
  await page.waitForTimeout(1500);
  const enter = page.locator('[data-testid="application-page-enter"]');
  if (await enter.count() && await enter.isEnabled()) await enter.click();
  const deadline = Date.now() + 90000;
  let frame = null;
  while (!frame && Date.now() < deadline) {
    for (const f of page.frames()) {
      if (f === page.mainFrame()) continue;
      if (await f.locator('#brief-title-input').count().catch(() => 0)) { frame = f; break; }
    }
    if (!frame) await page.waitForTimeout(500);
  }
  if (!frame) throw new Error('Brief Studio page not found');
  const title = `API-08 TypeScript brief ${Date.now()}`;
  await frame.locator('#brief-title-input').fill(title);
  await frame.locator('#create-brief-button').click();
  await frame.getByText(title).first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: shot });
  const text = (await frame.locator('body').innerText()).replace(/\s+/g, ' ').trim();
  return { title, listed: text.includes(title), text: text.slice(text.indexOf('Briefs'), text.indexOf('Briefs') + 400) };
};
