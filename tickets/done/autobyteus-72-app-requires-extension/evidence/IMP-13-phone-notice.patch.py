# Check: IMP-13. Commit: 3351f1485b. Date: 2026-12-25.
# Temporary: patches the phone probe's MSP-781-3 to declare a required extension and record the notice. Restore after.
import pathlib, sys
p = pathlib.Path(sys.argv[1]) / 'autobyteus-web/tests/e2e/phone/mobile-applications-781-cases.mjs'
s = p.read_text()
def sub(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)
sub("model: 'gemini-retired-781' },", "model: 'gemini-retired-781', requiredExtensions: ['computer-engine'] },")
sub("JSON.stringify({ ...manifest, name: spec.name,", "JSON.stringify({ ...manifest, ...(spec.requiredExtensions ? { requiredExtensions: spec.requiredExtensions } : {}), name: spec.name,")
sub("  const node = await serverAt('apps781', await freePort());\n", """  // autobyteus-72 check: a signed stand-in catalog with a `computer-engine` package, on loopback.
  const { createHash, generateKeyPairSync, sign } = await import('node:crypto');
  const catalogPort = await freePort();
  const description = { id: 'computer-engine', name: 'Computer Engine', description: 'A stand-in.', version: '1.0.0', contractVersion: 4, offeredOn: 'every-node', platforms: ['linux-x64'], provides: 'computer-engine', translations: { 'zh-CN': { name: '电脑引擎', description: '替身。' } } };
  const bytes = Buffer.from('not downloaded in this check');
  const keys = generateKeyPairSync('ed25519');
  const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `http://127.0.0.1:${catalogPort}/engine.tar.gz`, sha256: createHash('sha256').update(bytes).digest('hex') }] }));
  const catalogServer = http.createServer((request, response) => {
    response.end(request.url.endsWith('.sig') ? Buffer.from(sign(null, catalog, keys.privateKey).toString('base64')) : catalog);
  });
  await new Promise(resolve => catalogServer.listen(catalogPort, '127.0.0.1', resolve));
  catalogServer.unref();
  const node = await serverAt('apps781', await freePort(), { AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `http://127.0.0.1:${catalogPort}/extensions-catalog.json`, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString() });
""")
sub("      await shot('MSP-781-3-configure');\n", """      await shot('MSP-781-3-configure');
      const noticeOf = target => target.evaluate(() => {
        const box = document.querySelector('[data-testid="application-required-extensions-notice"]');
        if (!box) return null;
        const scroll = document.querySelector('[data-testid="mobile-application-configure-scroll"]');
        return { text: box.innerText, links: box.querySelectorAll('a').length, firstInScroll: scroll?.firstElementChild === box,
          checkAgainHeight: box.querySelector('[data-testid="application-required-extensions-check-again"]')?.getBoundingClientRect().height ?? null,
          widths: [box.scrollWidth, box.clientWidth, document.documentElement.scrollWidth, window.innerWidth] };
      });
      evidence.ar72 = { en: await noticeOf(page) };
      await page.locator(sel('application-required-extensions-check-again')).click();
      await sleep(1500);
      evidence.ar72.enAfterCheckAgain = await noticeOf(page);
      const zh = await page.context().newPage();
      try {
        await zh.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'));
        await zh.goto(`${phoneOrigin}/mobile`);
        await zh.locator(sel('mobile-menu-button')).first().click();
        await zh.locator(sel('mobile-menu-applications')).click();
        await zh.locator(sel(`mobile-application-row-${modelId}`)).click();
        await zh.locator(sel('mobile-application-state-configure')).click();
        await zh.locator(sel('application-required-extensions-notice')).waitFor();
        evidence.ar72.zh = await noticeOf(zh);
        await zh.screenshot({ path: path.join(outputDir, 'AR72-phone-notice-zh.png') });
      } catch (error) {
        evidence.ar72.zhError = String(error);
        await zh.screenshot({ path: path.join(outputDir, 'AR72-phone-zh-failed.png') }).catch(() => undefined);
      } finally {
        await zh.evaluate(() => localStorage.removeItem('autobyteus.localization.preference-mode')).catch(() => undefined);
        await zh.close();
      }
""")
p.write_text(s)
