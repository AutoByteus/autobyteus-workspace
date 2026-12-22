// evidence harness, autobyteus-39 API/E2E, 2026-12-22, commit a33b82c655; run from the scratch folder (node step.mjs <cdp port> <file>)
// Shared moves in the desktop window for the application journeys.
import { sleep, waitFor } from './cdp.mjs';
export const openApplication = async (page, name) => {
  await page.getByText('Applications', { exact: true }).first().click();
  await sleep(1500);
  await page.getByRole('button', { name: `Open ${name}` }).first().click();
  await sleep(1500);
  const enter = page.getByTestId('application-page-enter');
  if (await enter.count() && await enter.isVisible()) {
    await waitFor('Enter enabled', () => enter.isEnabled(), 60000);
    await enter.click();
  }
  const slug = name === 'Lead Radar' ? 'lead-radar' : 'configuration-probe';
  return waitFor(`${name} page`, async () => {
    const frames = page.frames().filter((f) => f.url().includes('/application-pages/'));
    for (const f of frames) if (await f.locator(slug === 'lead-radar' ? '#request' : 'body[data-ready="1"]').count().catch(() => 0)) return f;
    return null;
  }, 90000);
};
