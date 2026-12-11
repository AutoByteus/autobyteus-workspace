// API-05 J10: click Save Key with a key and sample every visible text change for 4 s to catch a transient message.
export default async (page, [providerLabel, value]) => {
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.getByRole('button', { name: 'API Keys', exact: true }).click();
  await page.locator('button', { hasText: new RegExp(`^\\s*${providerLabel}\\s*[0-9—]`) }).first().click();
  const input = page.locator('input[type="password"]').first();
  await input.fill('');
  await input.pressSequentially(value, { delay: 2 });
  const before = new Set((await page.locator('body').innerText()).split('\n').map((l) => l.trim()));
  await page.getByRole('button', { name: 'Save Key' }).click();
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    for (const l of (await page.locator('body').innerText()).split('\n').map((x) => x.trim())) if (l && !before.has(l)) seen.add(l);
    await page.waitForTimeout(200);
  }
  return { newTextDuringSave: [...seen].filter((l) => !l.includes(value)).slice(0, 10) };
};
