// E2E-03 continued: the application was open (running) when it was replaced. AutoByteus keeps an entered application's
// page as it was left (ApplicationKeptPage); the user sees the new build after "Reload application". AB940_INSTANCE.
import { attach, buildMarker, check, log, openApplications, shot, t, until, windowOf } from './desktop.mjs';

const { browser, context } = await attach();
const page = await windowOf(context, (entry) => entry.entryId === 'embedded-local');
check(await page.locator(t('application-full-mode')).count() === 1, 'the kept page is on screen');
log('before Reload application, the page shows:', await buildMarker(page));
await shot(page, 'E2E-03-kept-page-before-reload');
await page.locator(t('application-controls-menu-button-row')).or(page.locator(t('application-controls-menu-button-strip'))).first().click();
await page.locator(t('application-controls-reload')).click();
await until('the new build on screen', async () => (await buildMarker(page)) === 'Build two', 60_000, 1000);
check(true, 'after Reload application the page shows the new build (Build two)');
await shot(page, 'E2E-03-new-build-open');
await openApplications(page);
log('E2E-03 (continued) | Pass');
await browser.close();
