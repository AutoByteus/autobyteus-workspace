// API-05 J11 (DI-001): Settings → Server Settings → Advanced → raw settings: add the custom setting
// AUTOBYTEUS_EDIT_TEST_VAULT=true by hand, as a person would.
export default async (page, [key, value, shot]) => {
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.getByRole('button', { name: 'Server Settings', exact: true }).click();
  await page.locator('[data-testid="settings-nav-server-settings-advanced"]').click();
  await page.waitForTimeout(800);
  const keyInput = page.locator('input[placeholder="Enter new setting key"]');
  if (!(await keyInput.count())) {
    const raw = page.locator('button', { hasText: /raw|all settings|advanced/i });
    const labels = await raw.allInnerTexts();
    if (await raw.count()) await raw.last().click();
    await page.waitForTimeout(800);
    if (!(await keyInput.count())) return { error: 'no key input', rawButtons: labels };
  }
  await keyInput.fill(key);
  const row = keyInput.locator('xpath=ancestor::tr[1]');
  await row.locator('input').nth(1).fill(value);
  await row.getByRole('button', { name: 'Save' }).click();
  await page.waitForTimeout(2000);
  const body = await page.locator('body').innerText();
  if (shot) await page.screenshot({ path: shot });
  return { notes: body.split('\n').map((l) => l.trim()).filter((l) => /setting|error|fail/i.test(l) && l.length < 120).slice(0, 6),
    rowPresent: await page.locator(`[data-testid="server-setting-value-${key}"]`).count() };
};
