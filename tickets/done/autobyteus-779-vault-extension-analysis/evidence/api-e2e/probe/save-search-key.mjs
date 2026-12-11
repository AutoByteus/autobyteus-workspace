// API-05 J4: Settings → Server Settings → web search card: provider Serper, key, Save. Value never printed.
export default async (page, [value, shot]) => {
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.getByRole('button', { name: 'Server Settings', exact: true }).click();
  const select = page.locator('[data-testid="search-provider-select"]');
  await select.waitFor();
  await select.selectOption('serper');
  const input = page.locator('[data-testid="search-serper-api-key"]');
  await input.fill('');
  await input.click();
  await input.pressSequentially(value, { delay: 5 });
  const save = page.getByRole('button', { name: /save web search/i });
  const candidates = [await save.getAttribute('aria-label')];
  await save.click();
  await page.waitForTimeout(3000);
  const body = await page.locator('body').innerText();
  if (shot) await page.screenshot({ path: shot });
  const notes = body.split('\n').map((l) => l.trim()).filter((l) => /saved|updated|error|fail|read[_ -]only|SECRET_VAULT|configured/i.test(l)).slice(0, 8);
  return { saveButtonCandidates: candidates, notes, valueVisibleInPage: body.includes(value) };
};
