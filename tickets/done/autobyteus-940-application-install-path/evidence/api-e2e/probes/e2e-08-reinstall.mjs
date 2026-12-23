// E2E-08: an installed file application the node now refuses (its manifest made older than the node accepts, as an
// AutoByteus upgrade would leave it): the card offers Reinstall, which opens the same dialog on the path field.
// AB940_INSTANCE, AB940_DOCKER, AB940_PORT.
import { execFileSync } from 'node:child_process';
import { attach, cardOf, check, enterAndRead, log, openApplicationPage, openApplications, shot, submitPath, t, textOf, until, windowOf } from './desktop.mjs';

const docker = (...args) => execFileSync(process.env.AB940_DOCKER, args, { encoding: 'utf8' });
const manifests = docker('exec', 'ab940-node', 'sh', '-c', "find /home/autobyteus -path '*rolecheck*' -name application.json -not -path '*/Downloads/*'").trim().split('\n').filter(Boolean);
log('installed manifest(s):', manifests);
check(manifests.length === 1, 'one installed copy', manifests);
docker('exec', 'ab940-node', 'sed', '-i', 's/"frontendSdkContractVersion": "7"/"frontendSdkContractVersion": "6"/', manifests[0]);
docker('restart', 'ab940-node');
await until('the node to answer again', async () => (await fetch(`http://127.0.0.1:${process.env.AB940_PORT}/rest/health`).catch(() => null))?.ok, 180_000, 1000);

const { browser, context } = await attach();
const page = await windowOf(context, (entry) => entry.entryId !== 'embedded-local');
await page.reload({ waitUntil: 'load' });
await openApplications(page);
const unavailable = page.locator(t('application-unavailable-card'));
await unavailable.first().waitFor();
log('refused card:', (await unavailable.first().innerText()).replace(/\s+/g, ' '));
await shot(page, 'E2E-08-refused-card');
await unavailable.locator(t('application-unavailable-reinstall')).click();
await page.locator(t('application-path-input')).waitFor();
await until('the field focused', async () => page.locator(t('application-path-input')).evaluate((item) => item === document.activeElement), 10_000);
check(true, 'Reinstall opens the dialog on the path field');
await submitPath(page, '/home/autobyteus/Downloads/rolecheck-0.2.0.tar.gz');
await page.locator(t('application-file-warning')).waitFor();
await page.locator(t('application-file-install')).click();
await page.locator(t('application-file-replace')).waitFor();
log('question:', await textOf(page, 'application-file-replace'));
await page.locator(t('application-file-replace-confirm')).click();
await page.locator(t('application-install-dialog')).waitFor({ state: 'detached' });
await openApplications(page);
const card = cardOf(page, 'Role Check');
await card.waitFor();
check(await unavailable.count() === 0, 'no refused card is left');
check((await card.locator(t('application-card-source')).innerText()).trim() === 'From a file', 'From a file again');
await shot(page, 'E2E-08-reinstalled');
await openApplicationPage(page, 'Role Check');
const marker = await enterAndRead(page);
check(marker === 'Build two', 'the reinstalled application opens', marker);
await openApplications(page);
log('E2E-08 | Pass');
await browser.close();
