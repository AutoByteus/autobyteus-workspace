// API-05: Settings → API Keys → select <provider label> → type <value> → Save Key.
// Reports the selected provider's visible status before and after, and any refusal text; never prints the value.
const statusOf = async (page, label) => page.evaluate((label) => {
  const lines = document.body.innerText.split('\n').map((l) => l.trim()).filter(Boolean);
  const start = lines.lastIndexOf(label);
  return lines.slice(start + 1, start + 3).find((l) => /configured/i.test(l)) ?? null;
}, label);
export default async (page, [providerLabel, value, shot]) => {
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.getByRole('button', { name: 'API Keys', exact: true }).click();
  await page.locator('button', { hasText: new RegExp(`^\\s*${providerLabel}\\s*[0-9—]`) }).first().click();
  await page.waitForTimeout(800);
  const statusBefore = await statusOf(page, providerLabel);
  const input = page.locator('input[type="password"]').first();
  await input.click();
  await input.pressSequentially(value, { delay: 5 });
  await page.getByRole('button', { name: 'Save Key' }).click();
  await page.waitForTimeout(3000);
  const statusAfter = await statusOf(page, providerLabel);
  const bodyText = await page.locator('body').innerText();
  const refusal = bodyText.split('\n').map((l) => l.trim()).filter((l) => /read[_ -]only|SECRET_VAULT|fail|error|could not/i.test(l)).slice(0, 5);
  if (shot) await page.screenshot({ path: shot });
  return { providerLabel, statusBefore, statusAfter, refusal, valueVisibleInPage: bodyText.includes(value) };
};
