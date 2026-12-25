// E2E-06: the .tar.gz the application was installed from is deleted and the node restarts: the application is still there
// and opens. AB940_INSTANCE, AB940_DOCKER, AB940_PORT.
import { execFileSync } from 'node:child_process';
import { attach, cardOf, check, enterAndRead, log, openApplicationPage, openApplications, shot, t, until, windowOf } from './desktop.mjs';

const docker = (...args) => execFileSync(process.env.AB940_DOCKER, args, { encoding: 'utf8' });
docker('exec', 'ab940-node', 'rm', '/home/autobyteus/Downloads/rolecheck-0.1.0.tar.gz');
check(!docker('exec', 'ab940-node', 'ls', '/home/autobyteus/Downloads').includes('rolecheck-0.1.0.tar.gz'), 'the installed file is deleted');
docker('restart', 'ab940-node');
await until('the node to answer again', async () => (await fetch(`http://127.0.0.1:${process.env.AB940_PORT}/rest/health`).catch(() => null))?.ok, 180_000, 1000);
log('node restarted');

const { browser, context } = await attach();
const page = await windowOf(context, (entry) => entry.entryId !== 'embedded-local');
await page.reload({ waitUntil: 'load' });
await openApplications(page);
const card = cardOf(page, 'Role Check');
await card.waitFor();
check((await card.locator(t('application-card-source')).innerText()).trim() === 'From a file', 'still installed, From a file');
await shot(page, 'E2E-06-after-restart');
await openApplicationPage(page, 'Role Check');
const marker = await enterAndRead(page);
check(marker === 'Build one', 'it opens after the file is gone and the node restarted', marker);
await openApplications(page);
log('E2E-06 | Pass');
await browser.close();
