// E2E-01: the desktop app's own node window. One field, no file button, no Browse…; a .zip path is refused; a released
// .tar.gz in a folder with a space in its name installs after the warning, says "From a file" and opens.
// AB940_INSTANCE, AB940_WORK (folder holding "My Downloads/").
import fs from 'node:fs';
import path from 'node:path';
import { attach, cardOf, check, dialogShape, log, openApplications, openDialog, refusalFor, shot, submitPath, t, textOf, until, windowOf, enterAndRead } from './desktop.mjs';

const work = process.env.AB940_WORK;
const file = path.join(work, 'My Downloads', 'rolecheck-0.1.0.tar.gz');
const zip = path.join(work, 'My Downloads', 'rolecheck-0.1.0.zip');
const { info, browser, context } = await attach();
const page = await windowOf(context, (entry) => entry.entryId === 'embedded-local');
log('E2E-01 | instance build', info.instanceId, '| own node window');

await openDialog(page);
const shape = await dialogShape(page);
log('dialog:', shape);
check(/^Absolute path on \S/.test(shape.label), 'the label names the node', shape.label);
check(shape.inputs.length === 1 && shape.inputs[0] === 'text', 'one text field, no file input', shape.inputs);
check(shape.buttons.join('|') === '[Close]|Install', 'only Close and Install: no file button, no Browse…', shape.buttons);
await shot(page, 'E2E-01-own-window-field');

const zipReason = await refusalFor(page, zip);
log('reason for a .zip:', zipReason);
check(zipReason === 'rolecheck-0.1.0.zip is not a .tar.gz file. Enter the path of a .tar.gz application file or of an application folder.', 'the .zip reason');

await submitPath(page, file);
await page.locator(t('application-file-warning')).waitFor();
const warning = await textOf(page, 'application-file-warning');
log('warning:', warning);
check(warning.includes('Not checked by AutoByteus') && warning.includes('rolecheck-0.1.0.tar.gz is not from the list'), 'the warning names the file');
check(await cardOf(page, 'Role Check').count() === 0, 'nothing is installed at the warning');
await shot(page, 'E2E-01-own-window-warning');
await page.locator(t('application-file-install')).click();
await page.locator(t('application-install-dialog')).waitFor({ state: 'detached' });
const card = cardOf(page, 'Role Check');
await card.waitFor();
await until('the Installed mark', async () => (await card.locator(t('application-card-mark')).innerText()).includes('Installed'));
check((await card.locator(t('application-card-source')).innerText()).trim() === 'From a file', 'the card says From a file');
check(fs.existsSync(file), 'the file stays where it was');
await shot(page, 'E2E-01-own-window-installed');

await card.locator(t('application-card-open-button')).click();
await page.locator(t('application-page-header')).waitFor();
const marker = await enterAndRead(page);
check(marker === 'Build one', 'the installed application opens and shows its page', marker);
await shot(page, 'E2E-01-own-window-application-open');
await openApplications(page);
log('E2E-01 | Pass');
await browser.close();
