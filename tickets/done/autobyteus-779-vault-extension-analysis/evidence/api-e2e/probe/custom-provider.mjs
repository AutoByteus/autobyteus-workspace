// API-05 J5: API Keys → New Provider → name, base URL, key → Load Models → Save; then read the providers list
// through the renderer's own GraphQL request (the desktop attaches the credential), or delete it again.
const providers = (page) => page.evaluate(async () => {
  const backend = (await window.electronAPI?.getServerBaseUrl?.()) ?? null;
  return backend;
});
export default async (page, [mode, value, baseUrl, shot]) => {
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.getByRole('button', { name: 'API Keys', exact: true }).click();
  if (mode === 'create') {
    await page.locator('button', { hasText: /^\s*New Provider/ }).first().click();
    const inputs = page.locator('section input, div input').filter({ hasNot: page.locator('[type=checkbox]') });
    const editor = page.locator('h3', { hasText: /custom provider/i }).locator('xpath=ancestor::*[.//input][1]');
    const fields = editor.locator('input');
    await fields.nth(0).fill('Fake 779 Journey');
    await fields.nth(1).fill(baseUrl);
    await fields.nth(2).click();
    await fields.nth(2).pressSequentially(value, { delay: 5 });
    await editor.getByRole('button', { name: /load models/i }).click();
    await page.waitForTimeout(2500);
    const buttons = await editor.locator('button').allInnerTexts();
    await editor.locator('button').nth(1).click();
    await page.waitForTimeout(3000);
  } else {
    await page.locator('button', { hasText: /^\s*Fake 779 Journey/ }).first().click();
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('[data-testid="delete-custom-provider-button"]').click();
    await page.waitForTimeout(800);
    const confirm = page.getByRole('button', { name: /^(delete|confirm|remove)/i });
    if (await confirm.count()) await confirm.last().click();
    await page.waitForTimeout(3000);
  }
  const body = await page.locator('body').innerText();
  if (shot) await page.screenshot({ path: shot });
  const providerRows = body.split('\n').map((l) => l.trim()).filter((l) => /Fake 779/.test(l));
  const notes = body.split('\n').map((l) => l.trim()).filter((l) => /saved|created|deleted|removed|error|fail|read[_ -]only|SECRET_VAULT|configured/i.test(l)).slice(0, 8);
  return { mode, providerRows, notes, valueVisibleInPage: body.includes(value) };
};
