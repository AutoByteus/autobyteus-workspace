// API-08: install an application from a folder through Applications → "Install from file or folder" → folder → Install.
// args: <folder path> <screenshot path>
export default async ({ page, args }) => {
  const [folder, shot] = args;
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.waitForTimeout(400);
  await page.evaluate(() => { location.hash = '#/applications'; });
  await page.locator('[data-testid="applications-install-your-own"]').first().click();
  await page.locator('[data-testid="application-install-dialog"]').waitFor({ timeout: 15000 });
  await page.locator('[data-testid="application-folder-input"]').fill(folder);
  await page.locator('[data-testid="application-folder-install"]').click();
  const outcome = await Promise.race([
    page.locator('[data-testid="application-install-dialog"]').waitFor({ state: 'detached', timeout: 180000 }).then(() => 'dialog closed'),
    page.locator('[data-testid="application-install-error"]').waitFor({ timeout: 180000 }).then(async () => `error: ${(await page.locator('[data-testid="application-install-error"]').textContent())?.trim()}`),
  ]);
  await page.waitForTimeout(800);
  await page.screenshot({ path: shot });
  const installed = (await page.locator('[data-testid="applications-installed"]').textContent().catch(() => ''))?.replace(/\s+/g, ' ').trim();
  return { outcome, installed };
};
