// Check: IMP-15 — the round-2 screenshots and the inspections they carry
// Command: vite-node shots.ts in a throwaway Lead Radar clone (SHOTS, AUTOBYTEUS_SERVER_DIR/WEB_DIR, ANDROID_SERIAL_UNDER_TEST, PROOFLINE_BEFORE/AFTER)
// Commit: Lead Radar f7c4b15; Proofline bed662f against 4d543c3; AutoByteus 0cb73348f5
// Environment: macOS arm64; isolated node with the project's test doubles (scripted model, Tavily stub, fake codex, empty login, fake Nebius key); Studio web; Chromium 145 desktop 1440x900 and phone 390x844; Chrome on a read-only, headless Android 15 emulator; the Mac is shared (load 38-56)
// Date: 2026-12-14
// autobyteus-830 round 2: screenshots of Lead Radar 1.2.2 (no own top row) for the founder, with the checks of AC-008 they show.
// Run with vite-node in a disposable Lead Radar clone, on an isolated node with the project's test doubles only.
// SHOTS: output folder. ANDROID_SERIAL_UNDER_TEST + ADB: an emulator of mine already booted (else the Android part is left out).
// PROOFLINE_BEFORE / PROOFLINE_AFTER: the 0.3.0 and 0.3.1 importable packages, for the same start page on the same surfaces.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { startEnvironment, makeSyntheticKey, runSearch, waitWorkEnded, waitFor, PROFILE_WITH_SITE, searchThenChat, callTool } from './tests/e2e/support/harness.js';
import { loadBrowser, reserveLoopbackPort, startStudioWeb, warmStudioWeb } from './tests/e2e/support/studio-web.js';
import { POSTS, POST_AGE_DAYS, quoteOf, dayOf } from './tests/e2e/support/corpus.js';
import { answerFromCorpus } from './tests/e2e/support/tavily-stub.js';

const webDir = process.env.AUTOBYTEUS_WEB_DIR!;
const output = process.env.SHOTS!;
const serial = process.env.ANDROID_SERIAL_UNDER_TEST;
const only = process.env.ONLY === 'proofline';
const adb = (...args: string[]) => execFileSync(process.env.ADB!, ['-s', serial!, ...args]).toString().trim();
fs.mkdirSync(output);
const PHONE_HOST = '192.168.77.31'; // as tests/e2e/lead-radar.phone.e2e.test.ts: mapped to loopback inside the browser only
const posts = [POSTS.redditAsk, POSTS.redditPain, POSTS.hnAsk];
const reasons = ['A small agency needs an automatic calendar check before each client can book.',
  'They are willing to pay to replace the email exchange with a booking link.',
  'The team specifically wants an open source, self-hosted tool.'];
const query = 'scheduling tool double booking';
const sentence = 'Find small agencies struggling with double booking for Cal.com';
const launch = [
  () => callTool('submit_profile', PROFILE_WITH_SITE),
  () => callTool('search_tavily', { query, scope: 'posts' }),
  () => callTool('submit_leads', { queriesRun: [query], leads: posts.map((post, i) => ({
    url: post.url, platform: i === 2 ? 'hackernews' : 'reddit', title: post.title, quote: quoteOf(post, 0, 10),
    reason: reasons[i], score: 9 - i, kind: i === 1 ? 'complaining' : 'asking',
    postedAt: dayOf([POST_AGE_DAYS.redditAsk, POST_AGE_DAYS.redditPain, POST_AGE_DAYS.hnAsk][i]!),
  })) }),
  () => callTool('submit_drafts', { drafts: posts.map((post) => ({ leadUrl: post.url,
    text: "Have you tried checking your team's availability before offering a time? Disclosure: I work on Cal.com." })) }),
  () => ({ kind: 'text', text: 'I found 3 leads and wrote 3 drafts.' }),
];

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let env: Any, web: Any, browser: Any, device: Any, androidContext: Any;
const errors: string[] = [];
let stage = 'node';
const note = (s: string) => { stage = s; console.log(s); };

/** AC-008 on one surface: no top row, the hero first, no sideways scroll, and nothing of the host over the page's top edge. */
const inspect = async (label: string, host: Any, frameSelector: string) => {
  const app = host.frameLocator(frameSelector).first();
  const inside = await app.locator('.page').evaluate((page: Element) => {
    window.scrollTo(0, 0);
    const hero = page.querySelector('.hero')!.getBoundingClientRect();
    const heading = page.querySelector('h1')!.getBoundingClientRect();
    return { topbars: document.querySelectorAll('.topbar, .brand').length, heroTop: hero.top, headingTop: heading.top,
      overflow: document.documentElement.scrollWidth > innerWidth, frame: [innerWidth, innerHeight] };
  });
  const box = await host.locator(frameSelector).first().boundingBox();
  const covering = await host.evaluate(([x, y, width]: number[]) => [0.03, 0.5, 0.97].map((f) => document.elementFromPoint(x! + width! * f, y! + 6)?.tagName), [box.x, box.y, box.width]);
  console.log(JSON.stringify({ label, ...inside, frameAt: [Math.round(box.x), Math.round(box.y)], atTopEdge: covering }));
  assert.equal(inside.topbars, 0); assert.equal(inside.heroTop, 0); assert(!inside.overflow);
  assert.deepEqual(covering, ['IFRAME', 'IFRAME', 'IFRAME']);
};
const finished = async () => {
  await new Promise((done) => setTimeout(done, 1500));
  await document.fonts.ready;
  await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})));
};
const settle = async (app: Any, root = '.page') => {
  await app.owner().evaluate(finished);
  await app.locator(root).evaluate(finished);
};
/** The whole emulator screen, only when nothing of Android or Chrome lies over the page. */
const shootAndroid = async (name: string) => {
  adb('shell', 'uiautomator', 'dump', '/sdcard/imp830.xml');
  assert(!/No thanks|make things easier/.test(adb('shell', 'cat', '/sdcard/imp830.xml')), `a sheet covers the page: ${name}`);
  await device.screenshot({ path: path.join(output, name) });
};
const selectSearch = async (app: Any) => {
  await app.locator('article.lead').first().waitFor({ timeout: 120_000 }).catch(async () => {
    await app.locator('#history > *').first().click();
    await app.locator('article.lead').first().waitFor({ timeout: 60_000 });
  });
  assert.equal(await app.locator('article.lead').count(), 3);
};
const leadTop = async (app: Any) => app.locator('article.lead').first().evaluate((lead: Element) => {
  lead.scrollIntoView({ block: 'start', behavior: 'instant' });
  return lead.getBoundingClientRect().top;
});

const FRAME = 'iframe';
const PHONE_FRAME = 'iframe[src*="/application-pages/"]';
const openOnPhone = async (page: Any, mobileUrl: string) => {
  await page.goto(mobileUrl, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.getByTestId('mobile-pair-button').click({ timeout: 120_000 });
  await page.getByTestId('mobile-run-list').waitFor({ timeout: 120_000 });
  await page.getByTestId('mobile-applications-button').click();
  await page.getByTestId(`mobile-application-row-${env.applicationId}`).click();
  await waitFor('Lead Radar open on the phone', async () => (await page.getByTestId('mobile-application-screen').getAttribute('data-state')) === 'open' || null, 180_000);
  const app = page.frameLocator(PHONE_FRAME).first();
  await app.locator('#request').waitFor({ timeout: 180_000 });
  return app;
};

try {
  const webPort = await reserveLoopbackPort();
  env = await startEnvironment({ allowedOrigin: `http://127.0.0.1:${webPort}` });
  note('isolated node ready');
  env.tavily.setBehavior(answerFromCorpus);
  assert.equal((await env.configure([{ key: 'tavilyApiKey', action: 'SET_SECRET', secret: makeSyntheticKey() }])).status, 200);
  const port = new URL(env.node.baseUrl).port;
  assert.equal((await env.node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status, 200);
  const pair = async (name: string) => {
    const pairing = await env.node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network',
      serverBaseUrl: `http://${PHONE_HOST}:${port}`, serverName: name, trustedPrivateHttpAcknowledged: true });
    assert.equal(pairing.status, 201);
    return pairing.body.mobileUrl as string;
  };

  note('start Studio web');
  web = await startStudioWeb(webDir, webPort, env.node.baseUrl, env.node.credential);
  const { chromium, executablePath } = loadBrowser(webDir);
  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
  await warmStudioWeb(browser, web.url);
  console.log('Chromium', browser.version());
  const watch = (page: Any, kind: string) => {
    page.setDefaultTimeout(90_000);
    page.on('pageerror', (e: Error) => { errors.push(`${kind} ${e.name}`); });
  };

  note('desktop: start page');
  const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await desktopContext.setExtraHTTPHeaders({ authorization: `Bearer ${env.node.credential}` });
  await desktopContext.addInitScript(() => { try { localStorage.setItem('autobyteus.localization.preference-mode', 'en'); } catch { /* a sandboxed frame */ } });
  const desktop = await desktopContext.newPage();
  watch(desktop, 'desktop');
  let desktopApp: Any, phoneApp: Any, android: Any, androidApp: Any;
  if (!only) {
  await desktop.goto(`${web.url}/applications/${encodeURIComponent(env.applicationId)}`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await waitFor('Enter to open', async () => desktop.getByRole('button', { name: 'Enter', exact: true }).isEnabled().catch(() => false), 120_000);
  await desktop.getByRole('button', { name: 'Enter', exact: true }).click();
  await desktop.getByTestId('application-full-mode').waitFor({ timeout: 180_000 });
  desktopApp = desktop.frameLocator(FRAME).first();
  await desktopApp.locator('#request').waitFor({ timeout: 180_000 });
  await settle(desktopApp);
  await inspect('desktop start', desktop, FRAME);
  await desktop.screenshot({ path: path.join(output, 'desktop-start.png'), animations: 'disabled' });
  }

  note('phone 390x844: start page');
  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
  const phone = await phoneContext.newPage();
  watch(phone, 'phone');
  if (!only) {
  phoneApp = await openOnPhone(phone, await pair('Phone 390'));
  await settle(phoneApp);
  await inspect('phone start', phone, PHONE_FRAME);
  await phone.screenshot({ path: path.join(output, 'phone-start.png'), animations: 'disabled' });
  }

  if (serial) {
    note('Android emulator: start page');
    const { _android } = createRequire(path.join(webDir, 'package.json'))('playwright-core') as Any;
    device = (await _android.devices()).find((d: Any) => d.serial() === serial);
    assert(device, `no Android device ${serial}`);
    console.log(JSON.stringify({ device: device.model(), android: (await device.shell('getprop ro.build.version.release')).toString().trim() }));
    adb('reverse', `tcp:${port}`, `tcp:${port}`);
    adb('shell', 'am', 'set-debug-app', '--persistent', 'com.android.chrome');
    adb('shell', 'pm', 'grant', 'com.android.chrome', 'android.permission.POST_NOTIFICATIONS');
    androidContext = await device.launchBrowser({ args: ['--disable-fre', '--no-default-browser-check', '--no-first-run', `--host-resolver-rules="MAP ${PHONE_HOST} 127.0.0.1"`], locale: 'en-US' });
    android = await androidContext.newPage();
    watch(android, 'android');
    if (!only) {
    androidApp = await openOnPhone(android, await pair('Android'));
    await settle(androidApp);
    await inspect('android start', android, PHONE_FRAME);
    await shootAndroid('android-start.png');
    }
  }

  if (!only) {
  note('fixture search');
  env.model.setScript(searchThenChat(launch, {}));
  const result = await runSearch(env, sentence);
  assert.equal(result.final.status, 'done');
  await waitWorkEnded(env, result.searchId);

  note('results: desktop');
  await selectSearch(desktopApp);
  await settle(desktopApp);
  await inspect('desktop results', desktop, FRAME);
  await desktop.screenshot({ path: path.join(output, 'desktop-results.png'), animations: 'disabled' });
  console.log(JSON.stringify({ label: 'desktop lead scrolled into view', leadTop: await leadTop(desktopApp) }));
  await desktop.screenshot({ path: path.join(output, 'desktop-results-leads.png'), animations: 'disabled' });
  await desktopApp.getByTestId('agent-chat-launcher').click();
  await desktopApp.getByTestId('agent-chat-panel').waitFor();
  await desktopApp.getByTestId('agent-chat-log').getByText('I found 3 leads and wrote 3 drafts.').waitFor();
  await desktopApp.locator('.page').evaluate(() => window.scrollTo(0, 0));
  await settle(desktopApp);
  const docked = await desktopApp.getByTestId('agent-chat-panel').evaluate((panel: Element) => {
    const r = panel.getBoundingClientRect();
    return { top: r.top, right: innerWidth - r.right, bottom: innerHeight - r.bottom, width: r.width };
  });
  console.log(JSON.stringify({ label: 'desktop docked chat', ...docked }));
  assert.equal(docked.top, 0); assert.equal(docked.right, 0);
  await desktop.screenshot({ path: path.join(output, 'desktop-chat-docked.png'), animations: 'disabled' });
  await desktopApp.getByTestId('agent-chat-close').click();

  note('desktop: Full screen');
  await desktop.locator('[data-testid^="application-controls-menu-button-"]:visible').first().click();
  await desktop.getByTestId('application-controls-fullScreen').click();
  await desktopApp.locator('#request').waitFor();
  await desktop.mouse.move(720, 500);
  await settle(desktopApp);
  await inspect('desktop full screen', desktop, FRAME);
  await desktop.screenshot({ path: path.join(output, 'desktop-fullscreen.png'), animations: 'disabled' });

  note('results: phone 390x844');
  await selectSearch(phoneApp);
  await settle(phoneApp);
  await inspect('phone results', phone, PHONE_FRAME);
  await phone.screenshot({ path: path.join(output, 'phone-results.png'), animations: 'disabled' });
  console.log(JSON.stringify({ label: 'phone lead scrolled into view', leadTop: await leadTop(phoneApp) }));
  await phone.screenshot({ path: path.join(output, 'phone-results-leads.png'), animations: 'disabled' });

  if (serial) {
    note('results: Android emulator');
    await selectSearch(androidApp);
    await settle(androidApp);
    await inspect('android results', android, PHONE_FRAME);
    await shootAndroid('android-results.png');
    console.log(JSON.stringify({ label: 'android lead scrolled into view', leadTop: await leadTop(androidApp) }));
    await shootAndroid('android-results-leads.png');
  }
  }

  // ---- Proofline: the same start page, 0.3.0 and 0.3.1, on the same node and surfaces (AC-009). A fake key: nothing is called. ----
  const ids: Record<string, string> = {};
  const packages: Record<string, string> = {};
  const importProofline = async (when: 'before' | 'after') => {
    const source = when === 'before' ? process.env.PROOFLINE_BEFORE! : process.env.PROOFLINE_AFTER!;
    const imported = await env.node.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`, { input: { sourceKind: 'LOCAL_PATH', source } });
    assert(!imported.errors?.length, `import ${when}: ${JSON.stringify(imported.errors)}`);
    const listed = await env.node.graphql(`{ listApplications { id localApplicationId packageId } }`);
    // the mutation returns every package: find this one by the folder its id carries
    const found = (listed.data.listApplications as Any[]).find((a) => a.localApplicationId === 'proofline' && decodeURIComponent(a.packageId).endsWith(`:${source}`));
    assert(found, `Proofline ${when} was not listed`);
    ids[when] = found.id;
    packages[when] = found.packageId;
    assert.equal((await env.node.rest('PUT', `/applications/${encodeURIComponent(found.id)}/configuration`, { changes: [{ key: 'nebiusApiKey', action: 'SET_SECRET', secret: 'test-key-not-real' }] })).status, 200);
  };
  const removeProofline = async (when: 'before' | 'after') => {
    const removed = await env.node.graphql(`mutation($packageId: String!) { removeApplicationPackage(packageId: $packageId) { packageId } }`, { packageId: packages[when] });
    assert(!removed.errors?.length, `remove ${when}: ${JSON.stringify(removed.errors)}`);
  };
  const measure = async (label: string, host: Any, frameSelector: string) => {
    const app = host.frameLocator(frameSelector).first();
    await app.locator('#examples .chip').first().waitFor();
    await settle(app, '.bar');
    const facts = await app.locator('.bar').evaluate((bar: Element) => {
      window.scrollTo(0, 0);
      const heading = document.querySelector('#hero h1')!.getBoundingClientRect();
      return { rowHeight: bar.getBoundingClientRect().height, headlineTop: heading.top, link: document.getElementById('nav-view')!.textContent,
        note: !document.getElementById('setup-note')!.hidden, overflow: document.documentElement.scrollWidth > innerWidth, frame: [innerWidth, innerHeight] };
    });
    console.log(JSON.stringify({ label, ...facts }));
    assert.equal(facts.link, 'How we measure'); assert(!facts.overflow && !facts.note);
    return facts;
  };
  const rows: Record<string, Any> = {};
  for (const when of ['before', 'after'] as const) {
    note(`Proofline ${when}: import`);
    await importProofline(when);
    note(`Proofline ${when}: desktop`);
    await desktop.goto(`${web.url}/applications/${encodeURIComponent(ids[when]!)}`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    // Studio keeps its full-mode host mounted and hidden: what is visible says whether the app is entered.
    await desktop.locator('[data-testid="application-full-mode"]:visible, [data-testid="application-page-enter"]:visible').first().waitFor({ timeout: 180_000 });
    if (!(await desktop.getByTestId('application-full-mode').isVisible())) {
      await waitFor('Enter to open', async () => desktop.getByRole('button', { name: 'Enter', exact: true }).isEnabled().catch(() => false), 120_000);
      await desktop.getByRole('button', { name: 'Enter', exact: true }).click();
    }
    await desktop.getByTestId('application-full-mode').waitFor({ timeout: 180_000 });
    const front = 'iframe:visible';
    await desktop.frameLocator(front).first().locator('#form').waitFor({ timeout: 180_000 });
    await desktop.mouse.move(2, 2);
    rows[`desktop ${when}`] = await measure(`Proofline desktop ${when}`, desktop, front);
    await desktop.screenshot({ path: path.join(output, `proofline-desktop-${when}.png`), animations: 'disabled' });
    if (when === 'after') {
      // "How we measure" and "Back to the app" work as before, on the node.
      const app = desktop.frameLocator(front).first();
      await app.locator('#nav-view').click();
      await app.locator('#view-eval:not([hidden]) .take').first().waitFor();
      await desktop.screenshot({ path: path.join(output, 'proofline-desktop-after-evaluation.png'), animations: 'disabled' });
      await app.locator('#nav-view').click();
      await app.locator('#view-app:not([hidden])').waitFor();
      console.log('Proofline: How we measure and Back to the app work');
    }
    for (const [surface, page] of [['phone', phone], ['android', android]] as const) {
      if (!page) continue;
      note(`Proofline ${when}: ${surface}`);
      await page.goto(await pair(`${surface} ${when}`), { waitUntil: 'domcontentloaded', timeout: 180_000 });
      const pairButton = page.getByTestId('mobile-pair-button');
      const applications = page.getByTestId('mobile-applications-button');
      await pairButton.or(applications).first().waitFor({ timeout: 120_000 });
      if (await pairButton.isVisible()) await pairButton.click();
      await applications.click({ timeout: 120_000 });
      await page.getByTestId(`mobile-application-row-${ids[when]}`).click();
      await waitFor('Proofline open on the phone', async () => (await page.getByTestId('mobile-application-screen').getAttribute('data-state')) === 'open' || null, 180_000);
      const front = `${PHONE_FRAME}:visible`;
      await page.frameLocator(front).first().locator('#form').waitFor({ timeout: 180_000 });
      rows[`${surface} ${when}`] = await measure(`Proofline ${surface} ${when}`, page, front);
      if (surface === 'android') await shootAndroid(`proofline-android-${when}.png`);
      else await page.screenshot({ path: path.join(output, `proofline-phone-${when}.png`), animations: 'disabled' });
    }
    if (when === 'before') await removeProofline(when);
  }
  for (const surface of ['desktop', 'phone', 'android']) {
    if (!rows[`${surface} before`]) continue;
    const moved = { rowShorter: rows[`${surface} before`].rowHeight - rows[`${surface} after`].rowHeight, headlineHigher: rows[`${surface} before`].headlineTop - rows[`${surface} after`].headlineTop };
    console.log(JSON.stringify({ label: `Proofline ${surface} moved`, ...moved }));
    assert(moved.rowShorter > 0 && moved.headlineHigher > 0);
  }
  console.log('page errors', errors.length, errors.join(', '));
  assert.equal(errors.length, 0);
  console.log('PASS');
} catch (e: Any) {
  console.error('FAILED at', stage, e.name, String(e.message).replace(/[A-Za-z0-9_-]{30,}/g, '…').slice(0, 600));
  process.exitCode = 1;
} finally {
  if (serial) try { adb('reverse', '--remove-all'); } catch { /* the emulator is gone */ }
  await androidContext?.close().catch(() => {});
  await device?.close().catch(() => {});
  await browser?.close().catch(() => {});
  await web?.stop().catch(() => {});
  await env?.cleanup().catch(() => {});
  console.log('cleaned up', Boolean(env));
  if (!env) process.exit(1);
}
