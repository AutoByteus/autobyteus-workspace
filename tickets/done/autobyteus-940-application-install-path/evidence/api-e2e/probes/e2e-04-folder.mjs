// E2E-04: in the Linux node's window, a built folder by path: no question, "From a folder". The folder is then rebuilt and
// ⋯ Reload shows the change. AB940_INSTANCE, AB940_WORK, AB940_DOCKER.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { attach, buildMarker, cardOf, check, enterAndRead, log, openApplicationPage, openApplications, openDialog, shot, submitPath, t, until, windowOf } from './desktop.mjs';

const folder = '/home/autobyteus/rolefolder-package';
const work = process.env.AB940_WORK;
const project = path.join(work, 'dk/work/rolefolder');
const { browser, context } = await attach();
const page = await windowOf(context, (entry) => entry.entryId !== 'embedded-local');

await openDialog(page);
await submitPath(page, folder);
await page.locator(t('application-install-dialog')).waitFor({ state: 'detached' });
check(await page.locator(t('application-file-warning')).count() === 0, 'a folder asks no question');
await openApplications(page);
const card = cardOf(page, 'Role Folder');
await card.waitFor();
await until('the Installed mark', async () => (await card.locator(t('application-card-mark')).innerText()).includes('Installed'));
check((await card.locator(t('application-card-source')).innerText()).trim() === 'From a folder', 'the card says From a folder');
check((await card.locator(t('application-card-source')).getAttribute('title')).includes(folder), 'the folder is linked where it is');
await shot(page, 'E2E-04-folder-installed');
await openApplicationPage(page, 'Role Folder');
const first = await enterAndRead(page);
check(first === 'Folder build one', 'the folder application opens', first);

const source = path.join(project, 'src/frontend/app.ts');
const before = fs.readFileSync(source, 'utf8');
if (before.includes('Folder build one')) fs.writeFileSync(source, before.replace('Folder build one', 'Folder build two'));
execFileSync('npm', ['run', 'build'], { cwd: project, stdio: 'ignore', env: { PATH: process.env.PATH, HOME: path.join(work, 'dk/home') } });
execFileSync(process.env.AB940_DOCKER, ['cp', `${path.join(project, 'dist/importable-package')}/.`, `ab940-node:${folder}/`]);
log('folder rebuilt on the node');

await openApplications(page);
await card.locator(t('application-card-menu-button')).click();
await page.locator(t('application-card-reload')).click();
await until('the Reloaded mark', async () => (await card.locator(t('application-card-mark')).innerText()).includes('Reloaded'));
await shot(page, 'E2E-04-reloaded');
await openApplicationPage(page, 'Role Folder');
// The application was entered above, so AutoByteus kept that page (ApplicationKeptPage: shown as it was left until
// Reload application or Stop). What the kept page shows is recorded; the rebuilt page must show after Reload application.
log('entering again after the package Reload shows:', await enterAndRead(page));
await page.locator(t('application-controls-menu-button-row')).or(page.locator(t('application-controls-menu-button-strip'))).first().click();
await page.locator(t('application-controls-reload')).click();
await until('the rebuilt page on screen', async () => (await buildMarker(page)) === 'Folder build two', 60_000, 1000);
check(true, 'the application shows the rebuilt page (Folder build two)');
await shot(page, 'E2E-04-rebuilt-open');
await openApplications(page);
log('E2E-04 | Pass');
await browser.close();
