// API-07: install a package file through Applications → "Install your own" → choose file → Install (the user's path).
// args: <file path> <screenshot dir>
import path from 'node:path';
export default async ({ page, args }) => {
  const [file, shots] = args;
  await page.evaluate(() => { location.hash = '#/applications'; });
  await page.locator('[data-testid="applications-install-your-own"]').first().click();
  await page.locator('[data-testid="application-install-dialog"]').waitFor({ timeout: 15000 });
  await page.locator('[data-testid="application-file-input"]').setInputFiles(file);
  await page.locator('[data-testid="application-file-warning"]').waitFor({ timeout: 15000 });
  const warning = (await page.locator('[data-testid="application-file-warning"]').textContent())?.replace(/\s+/g, ' ').trim();
  await page.screenshot({ path: path.join(shots, 'API-07-file-warning.png') });
  await page.locator('[data-testid="application-file-install"]').click();
  const outcome = await Promise.race([
    page.locator('[data-testid="application-install-dialog"]').waitFor({ state: 'detached', timeout: 120000 }).then(() => 'dialog closed'),
    page.locator('[data-testid="application-install-error"]').waitFor({ timeout: 120000 }).then(async () => `error: ${(await page.locator('[data-testid="application-install-error"]').textContent())?.trim()}`),
  ]);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(shots, 'API-07-after-install.png') });
  const installed = (await page.locator('[data-testid="applications-installed"]').textContent().catch(() => ''))?.replace(/\s+/g, ' ').trim();
  return { warning, outcome, installed, hash: await page.evaluate(() => location.hash) };
};
