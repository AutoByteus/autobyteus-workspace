// Test-only module hooks, registered by raised-minimum.mjs: they replace the devkit's recorded
// minimum AutoByteus version with one above every real release. Importing this file changes nothing.

export const RAISED_MINIMUM_AUTOBYTEUS_VERSION = '98.0.0';

const MINIMUM_MODULE = '/dist/engine/minimum-autobyteus-version.js';

export async function load(url, context, nextLoad) {
  if (!url.endsWith(MINIMUM_MODULE)) return nextLoad(url, context);
  return {
    format: 'module',
    shortCircuit: true,
    source: `export const MINIMUM_AUTOBYTEUS_VERSION = '${RAISED_MINIMUM_AUTOBYTEUS_VERSION}';\n`,
  };
}
