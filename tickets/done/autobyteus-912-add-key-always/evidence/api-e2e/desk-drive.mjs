// autobyteus-912 DESK-01: drives an already started isolated desktop instance over its control port, as a user would:
// Settings -> Key Vault -> a provider. Made-up keys only.
//   node desk-drive.mjs <worktree> <controlPort> <evidence folder>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const [worktree, port, out] = process.argv.slice(2);
const { chromium } = createRequire(`${worktree}/autobyteus-web/package.json`)('playwright-core');
const result = { caseId: 'DESK-01', command: 'node evidence/api-e2e/desk-drive.mjs <worktree> <controlPort> evidence/api-e2e', commit: '6e405c901c (desktop build of a fresh clone)',
  environment: 'macOS (Darwin 25.5.0, arm64), isolated AutoByteus instance 1.5.20-beta.9, own data root, mock keychain', date: new Date().toISOString(), checks: [], browserErrors: [] };
const check = (name, ok, got) => { result.checks.push({ name, ok: Boolean(ok), ...(got === undefined ? {} : { got }) }); console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : JSON.stringify(got)); };
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
const page = browser.contexts()[0].pages()[0];
page.setDefaultTimeout(60_000);
page.on('pageerror', (e) => result.browserErrors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') result.browserErrors.push(`console: ${m.text()}`); });
const id = (name) => page.getByTestId(`vault-${name}`);
const rows = id('form-add');
const typed = async () => Promise.all((await rows.all()).map(async (row) => [await row.getByTestId('vault-label-input').inputValue(), await row.getByTestId('vault-key-input').inputValue()]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const shot = (name) => page.screenshot({ path: `${out}/DESK-01-${name}.png` });
const inUse = (label) => page.getByTestId(`vault-key-${label}`).locator('[data-testid="vault-in-use"], [data-testid="vault-used-with"]').count();
try {
  await page.getByRole('link', { name: 'Settings' }).or(page.getByRole('button', { name: 'Settings' })).first().click();
  await id('provider-MINIMAX').click();
  await page.getByTestId('vault-keys-MINIMAX').waitFor();
  await rows.first().waitFor();
  result.address = page.url().replace(/^.*app\.asar/, 'app.asar');
  check('MiniMax without a key: Add key visible, one "Default" row, no Cancel, no saved key', await id('add').isVisible() && same(await typed(), [['Default', '']]) && await id('add-cancel').count() === 0 && await page.locator('[data-testid^="vault-key-"].vault-row').count() === 0, await typed());
  await shot('minimax-no-key');
  await rows.nth(0).getByTestId('vault-key-input').fill('synthetic-default-typed');
  await id('add').click();
  await id('add').click();
  check('two clicks: three rows, the cursor in the last name field, button visible, typed text kept',
    await rows.count() === 3 && await rows.nth(2).getByTestId('vault-label-input').evaluate((e) => e === document.activeElement) && await id('add').isVisible() && same(await typed(), [['Default', 'synthetic-default-typed'], ['', ''], ['', '']]), await typed());
  await shot('minimax-three-rows');
  await rows.nth(2).getByTestId('vault-add-cancel').click();
  check('Cancel closes only its row', same(await typed(), [['Default', 'synthetic-default-typed'], ['', '']]), await typed());
  await rows.nth(1).getByTestId('vault-label-input').fill('Work');
  await rows.nth(1).getByTestId('vault-key-input').fill('synthetic-work-typed');
  await rows.nth(1).getByTestId('vault-save').click();
  await page.getByTestId('vault-key-Work').waitFor();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="vault-form-add"]').length === 1);
  check('second row saved first: "Work" is a saved key and in use; the "Default" row keeps its typed key', await inUse('Work') === 1 && same(await typed(), [['Default', 'synthetic-default-typed']]), await typed());
  await shot('minimax-second-saved');
  await rows.nth(0).getByTestId('vault-save').click();
  await page.getByTestId('vault-key-Default').waitFor();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="vault-form-add"]').length === 0);
  check('"Default" saved as a second key; "Work" stays in use; Add key visible', await inUse('Work') === 1 && await inUse('Default') === 0 && await id('add').isVisible());
  await shot('minimax-both-saved');
  await id('provider-GEMINI').click();
  await id('choice-GEMINI_AI_STUDIO').click();
  await page.getByTestId('vault-keys-GEMINI_AI_STUDIO').waitFor();
  await rows.nth(0).getByTestId('vault-key-input').fill('synthetic-default-typed');
  await id('add').click();
  await rows.nth(1).getByTestId('vault-label-input').fill('Work');
  await rows.nth(1).getByTestId('vault-key-input').fill('synthetic-work-typed');
  await rows.nth(1).getByTestId('vault-save').click();
  await page.getByTestId('vault-key-Work').waitFor();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="vault-form-add"]').length === 1);
  await page.waitForTimeout(2000);
  check('Gemini AI Studio, first key saved from the second row: the "Default" row keeps its typed key after the node\'s choice is read again', same(await typed(), [['Default', 'synthetic-default-typed']]) && await inUse('Work') === 1 && await id('add').isVisible(), await typed());
  await shot('gemini-second-saved');
} catch (error) {
  result.error = String(error.stack ?? error);
  console.log(result.error);
  await shot('at-error').catch(() => {});
}
result.result = !result.error && result.checks.every((c) => c.ok) ? 'Pass' : 'Fail';
fs.writeFileSync(`${out}/DESK-01-result.json`, JSON.stringify(result, null, 1) + '\n');
console.log(result.result, `${result.checks.filter((c) => c.ok).length}/${result.checks.length}`, 'browserErrors', result.browserErrors.length);
await browser.close();
