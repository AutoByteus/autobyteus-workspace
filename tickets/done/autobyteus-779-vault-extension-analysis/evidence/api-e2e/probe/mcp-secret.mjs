// API-05 J6: Settings → MCP Servers → Add Server (Streamable HTTP) with a token → Save Configuration.
// In an editable instance the MCP secret must stay refused (SECRET_VAULT_READ_ONLY). Token value never printed.
const field = (page, label) => page.locator('label', { hasText: label }).locator('xpath=ancestor::div[1]').locator('input,select,textarea').first();
export default async (page, [value, shot]) => {
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.getByRole('button', { name: 'API Keys', exact: true }).click();
  await page.getByRole('button', { name: 'MCP Servers', exact: true }).first().click();
  await page.getByRole('button', { name: 'Add Server', exact: true }).click();
  await field(page, 'Server ID').fill('j6-mcp-779');
  await field(page, 'Transport Type').selectOption('STREAMABLE_HTTP');
  for (const label of ['Enable this server on save', 'Discover & register tools on save']) {
    const box = field(page, label);
    if (await box.isChecked()) await box.uncheck();
  }
  await field(page, 'URL').fill('http://127.0.0.1:9/mcp');
  const token = field(page, 'Token (Optional)');
  await token.click();
  await token.pressSequentially(value, { delay: 5 });
  await page.getByRole('button', { name: 'Save Configuration' }).click();
  await page.waitForTimeout(3000);
  const body = await page.locator('body').innerText();
  if (shot) await page.screenshot({ path: shot });
  const notes = body.split('\n').map((l) => l.trim()).filter((l) => /saved|error|fail|read[_ -]only|SECRET_VAULT|could not/i.test(l)).slice(0, 8);
  return { notes, readOnlyShown: /SECRET_VAULT_READ_ONLY|read[- ]only/i.test(body), valueVisibleInPage: body.includes(value) };
};
