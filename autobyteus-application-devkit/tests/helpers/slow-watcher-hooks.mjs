// Test-only module hooks, registered by slow-watcher.mjs: they start the project's file watcher
// late, as a loaded machine does, and say when it is up. Importing this file changes nothing.
//
// `dev` prints "ready" before its watcher exists, and the watcher ignores what is already on
// disk, so a case that edits a source file must wait for SLOW_WATCHER_UP_NOTICE, which is
// printed once the watcher has finished its start (chokidar's own "ready").

export const SLOW_WATCHER_DELAY_MS = 1500;
export const SLOW_WATCHER_NOTICE = `[slow-watcher] the project watcher starts ${SLOW_WATCHER_DELAY_MS} ms late`;
export const SLOW_WATCHER_UP_NOTICE = '[slow-watcher] the project watcher is up';

const WATCH_MODULE = '/dist/development/application-project-watch.js';
const WRAPPED = `${WATCH_MODULE}?slow-watcher`;

export async function resolve(specifier, context, nextResolve) {
  const resolved = await nextResolve(specifier, context);
  return resolved.url.endsWith(WATCH_MODULE)
    ? { ...resolved, url: `${resolved.url}?slow-watcher`, shortCircuit: true }
    : resolved;
}

export async function load(url, context, nextLoad) {
  if (!url.endsWith(WRAPPED)) return nextLoad(url, context);
  const original = JSON.stringify(url.replace('?slow-watcher', '?unwrapped'));
  return {
    format: 'module',
    shortCircuit: true,
    source: `
      import { watchApplicationProject as start } from ${original};
      export * from ${original};
      export const watchApplicationProject = async (input) => {
        process.stdout.write(${JSON.stringify(`${SLOW_WATCHER_NOTICE}\n`)});
        await new Promise((resolve) => setTimeout(resolve, ${SLOW_WATCHER_DELAY_MS}));
        const watcher = await start(input);
        process.stdout.write(${JSON.stringify(`${SLOW_WATCHER_UP_NOTICE}
`)});
        return watcher;
      };
    `,
  };
}
