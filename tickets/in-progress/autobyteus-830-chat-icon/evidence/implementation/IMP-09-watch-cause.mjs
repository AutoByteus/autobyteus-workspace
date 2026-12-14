// IMP-09 | autobyteus-830 | why the devkit case "project watcher replaces resolved input subscriptions after config
// changes" can time out. Usage: node watch-cause.mjs <built devkit folder> <new scratch folder>
import { createRequire, syncBuiltinESMExports } from 'node:module';
import crypto from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [devkit, scratch] = process.argv.slice(2);
const fs = createRequire(import.meta.url)('node:fs');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition, ms) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { if (condition()) return true; await sleep(25); }
  return condition();
};
fs.mkdirSync(scratch);

// A. libuv: fs.watchFile takes its baseline on the thread pool, after the call returns. Run with UV_THREADPOOL_SIZE=1.
for (const poolBusy of [false, true]) {
  const directory = path.join(scratch, `a-${poolBusy}`);
  fs.mkdirSync(directory);
  if (poolBusy) crypto.pbkdf2('a', 'b', 2_000_000, 64, 'sha512', () => {});
  let events = 0;
  fs.watchFile(directory, { interval: 100 }, () => { events += 1; });
  if (!poolBusy) await sleep(300);
  fs.writeFileSync(path.join(directory, 'changed.js'), 'x');
  await sleep(6000);
  console.log(`A ${poolBusy ? 'write before the first stat' : 'write after the first stat '}: events=${events}`);
  fs.unwatchFile(directory);
}

// B. The devkit watcher itself. The test's steps, with only the start of the new frontend folder's poll delayed, as a
// busy thread pool delays its first stat. 'ready' and getWatchedPaths() do not wait for that stat.
const load = (file) => import(pathToFileURL(path.join(devkit, 'dist', file)).href);
const realWatchFile = fs.watchFile;
for (const delayMs of [0, 1000]) {
  const target = path.join(scratch, `b-${delayMs}`, 'sample-app');
  fs.mkdirSync(path.dirname(target));
  const frontend = path.join(target, 'alternate/frontend');
  fs.watchFile = (file, options, listener) => {
    if (delayMs && file === frontend) { setTimeout(() => realWatchFile(file, options, listener), delayMs); return undefined; }
    return realWatchFile(file, options, listener);
  };
  syncBuiltinESMExports();
  const { materializeApplicationTemplate } = await load('index.js');
  const { watchApplicationProject } = await load('development/application-project-watch.js');
  await materializeApplicationTemplate({ targetDirectory: target, applicationId: 'sample-app', applicationName: 'Sample App' });
  for (const name of ['frontend', 'backend', 'agents', 'agent-teams']) fs.mkdirSync(path.join(target, 'alternate', name), { recursive: true });
  const observed = [];
  const watcher = await watchApplicationProject({ projectRoot: target, onChange: async (changed) => { observed.push(path.resolve(changed)); } });
  const source = Object.fromEntries([['frontendDir', 'frontend'], ['backendDir', 'backend'], ['agentsDir', 'agents'], ['agentTeamsDir', 'agent-teams']].map(([key, name]) => [key, `alternate/${name}`]));
  fs.writeFileSync(path.join(target, 'autobyteus-app.config.ts'), `export default ${JSON.stringify({ source })};\n`);
  const subscribed = await until(() => watcher.getWatchedPaths().includes(frontend), 5000);
  const first = path.join(frontend, 'changed.js');
  fs.writeFileSync(first, 'export {};\n');
  const seen = await until(() => observed.includes(first), 15000);
  const second = path.join(frontend, 'later.js');
  fs.writeFileSync(second, 'export {};\n');
  const laterSeen = await until(() => observed.includes(second), 5000);
  console.log(`B poll start delayed ${delayMs} ms: subscribed=${subscribed} firstWriteSeenWithin15s=${seen} laterWriteSeen=${laterSeen}`);
  await watcher.close();
}
