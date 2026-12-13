// MSP-816-1 (AC-005). A list of only refused installs is not an empty list.
// MSP-816-2 (AC-006, DEC-010). A damaged file has a different remedy from an old file.
// Run: pnpm test:e2e:mobile-shell --cases=MSP-816-1,MSP-816-2 after the server and mobile builds.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { buildConfigurationProbePackage } from '../../../autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs';

const installs = [
  { id: 'lead-radar', name: 'Lead Radar', version: '1.1.0' },
  { id: 'proofline', name: 'Proofline', version: '0.2.2' },
];

// Stand in for a node that accepted these packages before the contract cut.
// No listing service: the phone must get the rows from the node, not the list.
const seedRefusedInstalls = async (dataDir, sourceKind) => {
  const folder = path.join(dataDir, 'application-packages');
  const records = [];
  for (const { id, name, version } of installs) {
    const pkg = buildConfigurationProbePackage({ destination: path.join(folder, id), applicationId: id, fields: [] });
    const manifest = JSON.parse(await fs.readFile(pkg.manifestPath, 'utf8'));
    manifest.name = name;
    manifest.ui.frontendSdkContractVersion = '6';
    const damaged = sourceKind === 'FILE' && id === 'proofline';
    await fs.writeFile(pkg.manifestPath, damaged ? '{' : JSON.stringify(manifest));
    const listingId = `autobyteus/${id}`;
    const now = new Date().toISOString();
    const record = { sourceKind, rootPath: pkg.packageRoot, createdAt: now, updatedAt: now };
    records.push(sourceKind === 'LISTING'
      ? { ...record, packageId: `application-listing:${listingId}`, listingId, name, version }
      : { ...record, packageId: `application-file:${id}`, fileName: `${id}-${version}.tar.gz` });
  }
  await fs.writeFile(path.join(folder, 'registry.json'), JSON.stringify(records));
};

/** Also used against the two actual packages in the one-time release transition check. */
export const checkRefusedApplicationsOnPhone = async ({ node, chromium, executablePath, outputDir, sourceKind = 'LISTING' }) => {
  const host = '192.168.77.32';
  const base = `http://${host}:${node.port}`;
  const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
  assert.equal(settings.status, 200);
  const session = await node.rest('POST', '/remote-access/pairing-sessions', {
    connectionWay: 'local_network', serverBaseUrl: base, serverName: 'Update Test Node', trustedPrivateHttpAcknowledged: true,
  });
  assert.equal(session.status, 201);
  const browser = await chromium.launch({ executablePath, headless: true, args: [`--host-resolver-rules=MAP ${host} 127.0.0.1`] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US' });
    const forbidden = [];
    page.on('request', request => {
      if (request.url().endsWith('/graphql') && /applicationListing\b/.test(request.postData() ?? '')) forbidden.push('listing');
      if (/\/applications\/[^/]+\/(page|backend)(\/|$)/.test(new URL(request.url()).pathname)) forbidden.push('launch');
    });
    await page.goto(session.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.getByTestId('mobile-pair-button').tap({ timeout: 60_000 });
    await page.getByTestId('mobile-applications-button').tap({ timeout: 60_000 });
    const list = page.getByTestId('mobile-applications-list');
    const rows = list.locator('[data-testid^="mobile-unavailable-application-row-"]');
    await rows.first().waitFor({ timeout: 30_000 });
    assert.equal(await page.getByTestId('mobile-applications-empty').count(), 0);
    assert.equal(await rows.count(), installs.length);
    const styles = [];
    for (const { id, name } of installs) {
      const damaged = sourceKind === 'FILE' && id === 'proofline';
      // A broken JSON manifest has no trusted display name. Look for its local ID instead.
      const row = rows.filter({ has: page.getByText(damaged ? id : name, { exact: true }) });
      assert.equal(await row.getAttribute('data-refusal'), damaged ? 'INVALID' : 'MADE_FOR_OLDER_AUTOBYTEUS');
      assert.equal(await row.getByTestId('mobile-unavailable-application-reason').innerText(),
        damaged ? 'Its files have a problem.' : 'Needs an update.');
      assert.equal(await row.getByTestId('mobile-unavailable-application-remedy').innerText(),
        damaged ? 'See why in AutoByteus on your computer.' : 'Update it in AutoByteus on your computer.');
      assert.equal(await row.locator('a,button,[role="button"]').count(), 0);
      // DEC-008: mute the tile, not the reason or the row as a whole.
      const style = await row.evaluate(element => {
        const tile = getComputedStyle(element.querySelector('.grayscale'));
        const reason = element.querySelector('[data-testid="mobile-unavailable-application-reason"]');
        return { rowOpacity: getComputedStyle(element).opacity, iconOpacity: tile.opacity, filter: tile.filter,
          name: getComputedStyle(reason.previousElementSibling).color, reason: getComputedStyle(reason).color,
          remedy: getComputedStyle(reason.nextElementSibling).color };
      });
      assert.equal(style.rowOpacity, '1');
      assert.equal(style.iconOpacity, '0.6');
      assert.equal(style.filter, 'grayscale(1)');
      assert.equal(style.name, style.remedy);
      assert.notEqual(style.name, style.reason);
      styles.push(style);
      await row.tap();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      assert.equal(await page.getByTestId('mobile-application-screen').isVisible(), false);
      assert.equal(await list.isVisible(), true);
    }
    await page.screenshot({ path: path.join(outputDir, sourceKind === 'LISTING' ? 'MSP-816-1.png' : 'MSP-816-2.png') });
    assert.deepEqual(forbidden, []);
    return { rows: await rows.allInnerTexts(), styles, forbidden };
  } finally { await browser.close(); }
};

export const runMobileApplications816Cases = async ({ runCase, serverAt, freePort, chromium, executablePath, outputDir }) => {
  const check = async sourceKind => {
    const node = await serverAt(`apps816-${sourceKind}`, await freePort());
    try {
      await node.stop();
      await seedRefusedInstalls(node.dataDir, sourceKind);
      await node.start();
      return await checkRefusedApplicationsOnPhone({ node, chromium, executablePath, outputDir, sourceKind });
    } finally { await node.stop(); }
  };
  await runCase('MSP-816-1', () => check('LISTING'));
  await runCase('MSP-816-2', () => check('FILE'));
};
