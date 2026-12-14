// IMP-06 | autobyteus-830 | rendered check on the paired phone page (the /mobile bundle), Lead Radar 36404ac + SDK 716f3eb46c.
// Run via vite-node in a disposable Lead Radar clone, on an isolated node with the project's test doubles only.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { startEnvironment, makeSyntheticKey, gate, heldBy, runSearch, waitWorkEnded, waitFor,
  PROFILE_WITH_SITE, searchThenChat, callTool } from './tests/e2e/support/harness.js';
import { loadBrowser } from './tests/e2e/support/studio-web.js';
import { POSTS, POST_AGE_DAYS, quoteOf, dayOf } from './tests/e2e/support/corpus.js';
import { answerFromCorpus } from './tests/e2e/support/tavily-stub.js';

const webDir = process.env.AUTOBYTEUS_WEB_DIR!;
const output = process.env.SHOTS!;
fs.mkdirSync(output);
const PHONE_HOST = '192.168.77.31'; // as tests/e2e/lead-radar.phone.e2e.test.ts: mapped to loopback inside the browser only
let browser, env, hold, lastPage;
const errors: string[] = [];
let stage = 'node';
const note = (s: string) => { stage = s; console.log(s); };
const posts = [POSTS.redditAsk, POSTS.redditPain, POSTS.hnAsk];
const reasons = ['A small agency needs an automatic calendar check before each client can book.',
  'They are willing to pay to replace the email exchange with a booking link.',
  'The team specifically wants an open source, self-hosted tool.'];
const query = 'scheduling tool double booking';
const search = 'Find small agencies struggling with double booking for Cal.com';
const launch = [
  () => callTool('submit_profile', PROFILE_WITH_SITE),
  () => callTool('search_tavily', { query, scope: 'posts' }),
  () => callTool('submit_leads', { queriesRun: [query], leads: posts.map((post, i) => ({
    url: post.url, platform: i === 2 ? 'hackernews' : 'reddit', title: post.title, quote: quoteOf(post, 0, 10),
    reason: reasons[i], score: 9 - i, kind: i === 1 ? 'complaining' : 'asking',
    postedAt: dayOf([POST_AGE_DAYS.redditAsk, POST_AGE_DAYS.redditPain, POST_AGE_DAYS.hnAsk][i]),
  })) }),
  () => callTool('submit_drafts', { drafts: posts.map((post) => ({ leadUrl: post.url,
    text: "Have you tried checking your team's availability before offering a time? Disclosure: I work on Cal.com." })) }),
  () => ({ kind: 'text', text: 'I found 3 leads and wrote 3 drafts.' }),
];

try {
  env = await startEnvironment();
  note('isolated node ready');
  env.tavily.setBehavior(answerFromCorpus);
  assert.equal((await env.configure([{ key: 'tavilyApiKey', action: 'SET_SECRET', secret: makeSyntheticKey() }])).status, 200);
  const port = new URL(env.node.baseUrl).port;
  assert.equal((await env.node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status, 200);
  const pairing = await env.node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network',
    serverBaseUrl: `http://${PHONE_HOST}:${port}`, serverName: 'Lead Radar Phone Test', trustedPrivateHttpAcknowledged: true });
  assert.equal(pairing.status, 201);
  env.model.setScript(searchThenChat(launch, {}));
  note('fixture search');
  const result = await runSearch(env, search);
  assert.equal(result.final.status, 'done');
  await waitWorkEnded(env, result.searchId);

  note('pair phone');
  const { chromium, executablePath } = loadBrowser(webDir);
  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
  console.log('Chromium', browser.version());
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
  const page = await context.newPage();
  lastPage = page;
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => { errors.push(e.name); console.log('pageerror', e.name); });
  page.on('console', (m) => { if (m.type() === 'error') { errors.push('console'); console.log('console error', m.text().match(/status of \d+/)?.[0] ?? 'non-HTTP'); } });
  await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.getByTestId('mobile-pair-button').click({ timeout: 60000 });
  await page.getByTestId('mobile-run-list').waitFor({ timeout: 60000 });
  note('open Lead Radar');
  await page.getByTestId('mobile-applications-button').click();
  await page.getByTestId(`mobile-application-row-${env.applicationId}`).click();
  await waitFor('Lead Radar open on the phone', async () => (await page.getByTestId('mobile-application-screen').getAttribute('data-state')) === 'open' || null, 120000);
  const app = page.frameLocator('iframe[src*="/application-pages/"]').first();
  await app.locator('article.lead').first().waitFor({ timeout: 120000 });

  const button = app.getByTestId('agent-chat-launcher');
  const panel = app.getByTestId('agent-chat-panel');
  const input = app.getByTestId('agent-chat-input');
  const shot = async (label: string) => {
    // The resting state: a button hidden right after a tap keeps Chromium's :hover when it returns (a phone has no hover).
    if (await button.isVisible()) await button.hover();
    await app.locator('.topbar').hover();
    await button.evaluate(async () => { await document.fonts.ready; await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))); });
    await page.screenshot({ path: path.join(output, 'paired-' + label + '.png') });
  };
  const inspect = async (label: string, expected: string) => {
    await app.getByRole('button', { name: expected, exact: true }).waitFor();
    await shot(label);
    const facts = await button.evaluate((el) => {
      const r = el.getBoundingClientRect(), css = getComputedStyle(el);
      return { name: el.getAttribute('aria-label'), title: el.title, text: el.innerText, size: [r.width, r.height], radius: css.borderRadius,
        color: css.backgroundColor, right: innerWidth - r.right, bottom: innerHeight - r.bottom, spin: el.querySelector('.abc-spin')?.offsetWidth ?? null,
        dot: Boolean(el.querySelector('.abc-dot')), frame: [innerWidth, innerHeight] };
    });
    console.log(JSON.stringify({ label, ...facts }));
    assert.equal(facts.name, expected); assert.equal(facts.title, expected); assert.equal(facts.text, '');
    assert.deepEqual(facts.size, [52, 52]); assert.equal(facts.radius, '50%');
    assert.equal(facts.right, 16); assert.equal(facts.bottom, 16); assert.equal(facts.frame[0], 390);
    assert.equal(facts.spin, label === 'working' ? 20 : null); assert.equal(facts.dot, label === 'unseen');
    assert.equal(facts.color, label === 'working' ? 'rgb(255, 255, 255)' : 'rgb(79, 70, 229)');
  };

  note('title bar');
  const header = await app.locator('.topbar').evaluate((el) => ({ text: el.innerText.trim(), height: el.offsetHeight, pills: el.querySelectorAll('.pill').length,
    overflow: document.documentElement.scrollWidth > innerWidth }));
  console.log(JSON.stringify({ header }));
  assert.equal(header.text, 'Lead Radar'); assert(!header.pills && !header.overflow);
  await inspect('title', 'Chat with the agent');
  await app.locator('#leads-card').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  note('closed');
  await inspect('closed', 'Chat with the agent');
  await button.tap();
  await panel.waitFor();
  await app.getByTestId('agent-chat-log').getByText('I found 3 leads and wrote 3 drafts.').waitFor();
  note('open');
  await shot('open');
  const hint = await input.evaluate((el) => {
    const css = getComputedStyle(el), ctx = document.createElement('canvas').getContext('2d')!;
    ctx.font = css.font;
    return { text: el.placeholder, wrap: getComputedStyle(el, '::placeholder').whiteSpace, width: ctx.measureText(el.placeholder).width,
      available: el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight), height: el.clientHeight, scroll: el.scrollHeight };
  });
  console.log(JSON.stringify({ hint }));
  assert.equal(hint.text, 'Ask about these leads'); assert.equal(hint.wrap, 'nowrap');
  assert(hint.width < hint.available && hint.height >= hint.scroll);
  hold = gate();
  env.model.setScript(searchThenChat(launch, {}, [heldBy(hold, { kind: 'text', text: 'Start with the Reddit question about double booking. They are looking for a tool right now.' })]));
  await input.tap();
  await input.fill('Which lead should I contact first?');
  await app.getByTestId('agent-chat-send').tap();
  await app.getByTestId('agent-chat-working').waitFor();
  await app.getByTestId('agent-chat-close').tap();
  note('working');
  await inspect('working', 'Agent working…');
  hold.release();
  await waitWorkEnded(env, result.searchId);
  note('reply');
  await inspect('unseen', 'Chat with the agent, new reply');
  await button.tap();
  await panel.waitFor();
  await app.getByTestId('agent-chat-close').tap();
  await app.getByRole('button', { name: 'Chat with the agent', exact: true }).waitFor();
  assert.equal(await button.locator('.abc-dot').count(), 0);
  note('reply cleared');
  console.log('browser errors', errors.length);
  assert.equal(errors.length, 0);
} catch (e) {
  console.error('PREVIEW FAILED at', stage, e.name, e.code ?? '', String(e.message).split(':')[0].replace(/[^a-zA-Z ._-]/g, '').slice(0, 70));
  console.error('stack', e.stack.split('\n').filter((l) => !/(key|token|secret|credential|password|tavily|auth|own_|headers|Cookie|Bearer|data:|http)/i.test(l)).slice(-14).map((l) => l.replace(/[A-Za-z0-9_-]{30,}/g, '…').slice(0, 200)).join('\n'));
  process.exitCode = 1;
  await lastPage?.screenshot({ path: path.join(output, 'paired-failure.png') }).catch(() => {});
} finally {
  hold?.release();
  await browser?.close();
  await env?.cleanup();
  console.log('cleaned up', Boolean(env));
  if (!env) process.exit(1);
}
