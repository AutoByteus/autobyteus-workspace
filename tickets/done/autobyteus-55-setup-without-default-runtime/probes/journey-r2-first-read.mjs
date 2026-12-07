// Round 2, measurement for API-09/API-12: until the page's first reading of the runtimes returns, the notice offers the
// terminal command; then the sign-in button takes its place. How long does the user see that? No pass/fail threshold:
// it records, per page load, when the command and the button appear and how long the runtime reading took.
//   usage: node journey-r2-first-read.mjs <out>
import path from 'node:path';
import { createWorld, writeResult, test, ROOT, sleep } from './harness.mjs';

const outputDir = path.resolve(process.argv[2]);
const BRIEF = `${ROOT}/applications/brief-studio/dist/importable-package`;
const result = { startedAt: new Date().toISOString(), loads: [], errors: [] };
const world = await createWorld('r2firstread', outputDir);
try {
  await world.startBackend();
  await world.importPackage(BRIEF);
  const id = (await world.applications()).find((app) => app.localApplicationId === 'brief-studio').id;
  await world.startFrontend();
  const page = await world.openStudio();
  await page.addInitScript(() => {
    window.__seen = {};
    const ids = { notice: 'application-launch-readiness-notice', command: 'application-sign-in-command', button: 'application-sign-in-button' };
    new MutationObserver(() => {
      for (const [key, testId] of Object.entries(ids)) {
        const present = Boolean(document.querySelector(`[data-testid="${testId}"]`));
        if (present && window.__seen[key] === undefined) window.__seen[key] = Math.round(performance.now());
      }
    }).observe(document, { childList: true, subtree: true });
  });
  let reads = [];
  page.on('requestfinished', (request) => {
    const operation = /"operationName":"(\w*AgentRuntime\w*)"/.exec(request.postData() ?? '')?.[1];
    if (operation) reads.push({ operation, ms: Math.round(request.timing().responseEnd) });
  });
  for (let load = 1; load <= 6; load += 1) {
    reads = [];
    await world.openApplication(page, id);
    await page.locator(test('application-sign-in-button')).waitFor({ timeout: 60000 });
    await sleep(500);
    const seen = await page.evaluate(() => window.__seen);
    result.loads.push({
      load, nodeUpSeconds: Math.round((Date.now() - world.backendStartedAt) / 1000),
      commandBeforeButtonMs: seen.command === undefined ? 0 : seen.button - seen.command, seen, reads,
    });
  }
  result.pageErrors = page.pageErrors;
} catch (error) {
  result.errors.push({ error: error.stack ?? String(error) });
} finally {
  await world.close();
}
result.finishedAt = new Date().toISOString();
await writeResult(path.join(outputDir, 'first-read.json'), result);
console.log(JSON.stringify({ errors: result.errors.map((e) => e.error.split('\n')[0]), loads: result.loads.map((l) => ({ load: l.load, up: l.nodeUpSeconds, commandBeforeButtonMs: l.commandBeforeButtonMs, reads: l.reads })) }));
process.exit(result.errors.length ? 1 : 0);
