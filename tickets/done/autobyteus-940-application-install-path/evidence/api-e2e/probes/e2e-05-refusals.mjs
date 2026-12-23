// E2E-05: in the Linux node's window, the wrong paths a user can type: each gives its reason, keeps the path and installs
// nothing. AB940_INSTANCE.
import { attach, check, log, openApplications, openDialog, refusalFor, shot, submitPath, t, textOf, until, windowOf } from './desktop.mjs';

const { browser, context } = await attach();
const page = await windowOf(context, (entry) => entry.entryId !== 'embedded-local');
const cards = async () => { await openApplications(page); return page.locator(t('application-card')).evaluateAll((items) => items.map((item) => `${item.querySelector('h3')?.innerText} | ${item.querySelector('[data-testid="application-card-source"]')?.innerText ?? ''}`)); };
const before = await cards();
log('installed before:', before);

await openDialog(page);
const cases = [
  ['~/Downloads/rolecheck-0.1.0.tar.gz', 'Enter an absolute path on this node, for example /home/me/app.tar.gz.'],
  ['/home/autobyteus/Downloads/rolecheck-0.1.0.zip', 'rolecheck-0.1.0.zip is not a .tar.gz file. Enter the path of a .tar.gz application file or of an application folder.'],
  ['/home/autobyteus/Downloads/not-a-package', "This folder is not an application package: it has no 'applications' folder."],
  ['/home/autobyteus/Downloads/huge.tar.gz', 'huge.tar.gz is larger than 100 MiB.'],
];
for (const [value, expected] of cases) {
  const reason = await refusalFor(page, value);
  log(value, '->', reason);
  check(reason === expected, `the reason for ${value}`, reason);
  check(await page.locator(t('application-file-warning')).count() === 0, 'refused before any warning');
}
await shot(page, 'E2E-05-refusal-too-large');

// A damaged file is only read after the owner agrees.
await submitPath(page, '/home/autobyteus/Downloads/broken.tar.gz');
await page.locator(t('application-file-warning')).waitFor();
await page.locator(t('application-file-install')).click();
await page.locator(t('application-install-error')).waitFor();
const broken = await textOf(page, 'application-install-error');
log('broken.tar.gz ->', broken);
check(broken.length > 0 && !/is not from the list/.test(broken), 'a damaged file gives its own reason', broken);
await until('the field again', async () => page.locator(t('application-path-input')).isEnabled());
check(await page.locator(t('application-path-input')).inputValue() === '/home/autobyteus/Downloads/broken.tar.gz', 'the path stays in the field');
await shot(page, 'E2E-05-refusal-damaged');

await page.locator(t('application-install-dialog')).press('Escape');
const after = await cards();
check(JSON.stringify(after) === JSON.stringify(before), 'nothing was installed or changed', after);
log('E2E-05 | Pass');
await browser.close();
