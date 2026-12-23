// E2E-03: on the desktop app's own node, 0.1.0 is installed (E2E-01) and in use. The user saves a setting, then installs
// 0.2.0 by path: warning, "Replace Role Check?". Cancel changes nothing; Replace keeps the setting and shows the new build.
// AB940_INSTANCE, AB940_WORK.
import path from 'node:path';
import { attach, cardOf, check, enterAndRead, log, openApplicationPage, openApplications, openDialog, shot, submitPath, t, textOf, until, windowOf } from './desktop.mjs';

const v2 = path.join(process.env.AB940_WORK, 'rolecheck-0.2.0.tar.gz');
const field = (page, key) => page.locator(`${t(`application-configuration-field-${key}`)} input, ${t(`application-configuration-field-${key}`)} textarea`);
const { browser, context } = await attach();
const page = await windowOf(context, (entry) => entry.entryId === 'embedded-local');

await openApplicationPage(page, 'Role Check');
await page.locator(t('application-configuration-section')).waitFor();
check(await field(page, 'closing').count() === 0, '0.1.0 has no closing setting');
await field(page, 'greeting').fill('howdy from before');
await page.locator(t('application-configuration-save')).click();
await until('the save to finish', async () => !(await page.locator(t('application-configuration-reset')).isVisible().catch(() => false))
  || (await page.locator(t('application-configuration-save')).isDisabled()));
check(await page.locator(t('application-configuration-save-error')).count() === 0, 'the setting saved');
check(await enterAndRead(page) === 'Build one', '0.1.0 is in use');

const askToReplace = async () => {
  await openDialog(page);
  await submitPath(page, v2);
  await page.locator(t('application-file-warning')).waitFor();
  await page.locator(t('application-file-install')).click();
  await page.locator(t('application-file-replace')).waitFor();
};
await askToReplace();
const question = await textOf(page, 'application-file-replace');
log('question:', question);
check(question.startsWith('Replace Role Check?'), 'the question names the application');
check(question.includes('Role Check is already installed from a file. Its data and settings are kept.'), 'the question says what is kept');
await shot(page, 'E2E-03-replace-question');
await page.locator(t('application-file-replace-cancel')).click();
await page.locator(t('application-path-input')).waitFor();
check(await page.locator(t('application-path-input')).inputValue() === v2, 'Cancel returns to the field with the path');
await page.locator(t('application-install-dialog')).press('Escape');
await page.locator(t('application-install-dialog')).waitFor({ state: 'detached' });
await openApplications(page);
check(await cardOf(page, 'Role Check').count() === 1, 'one Role Check card after Cancel');
check(!(await cardOf(page, 'Role Check').innerText()).includes('Replaced'), 'nothing was replaced');
await openApplicationPage(page, 'Role Check');
check(await field(page, 'closing').count() === 0, 'still 0.1.0 after Cancel (no closing setting)');

await askToReplace();
await page.locator(t('application-file-replace-confirm')).click();
await page.locator(t('application-install-dialog')).waitFor({ state: 'detached' });
await openApplications(page);
const card = cardOf(page, 'Role Check');
await until('the Replaced mark', async () => (await card.locator(t('application-card-mark')).innerText()).includes('Replaced'));
check(await card.count() === 1, 'still one Role Check card');
check((await card.locator(t('application-card-source')).innerText()).trim() === 'From a file', 'still From a file');
await shot(page, 'E2E-03-replaced-card');
await openApplicationPage(page, 'Role Check');
await field(page, 'closing').waitFor();
check(await field(page, 'greeting').inputValue() === 'howdy from before', 'the saved setting is kept');
check(await field(page, 'closing').inputValue() === 'bye', 'the new setting of 0.2.0 shows its default');
await shot(page, 'E2E-03-settings-kept');
const marker = await enterAndRead(page);
check(marker === 'Build two', 'the application shows the new build', marker);
await shot(page, 'E2E-03-new-build-open');
await openApplications(page);
log('E2E-03 | Pass');
await browser.close();
