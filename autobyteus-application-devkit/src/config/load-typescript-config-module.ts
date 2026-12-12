import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

/**
 * Imports an `autobyteus-app.config.ts`: esbuild bundles it (packages stay imports) to a temporary
 * `.autobyteus-app.config.<uuid>.mjs` in the project root, so its package imports resolve from the project's
 * `node_modules`, then the file is imported and removed.
 */
export const importTypeScriptConfigModule = async (configPath: string): Promise<unknown> => {
  const bundled = await build({
    entryPoints: [configPath],
    bundle: true,
    packages: 'external',
    platform: 'node',
    format: 'esm',
    target: 'node22',
    write: false,
    logLevel: 'silent',
  });
  const temporaryPath = path.join(path.dirname(configPath), `.autobyteus-app.config.${randomUUID()}.mjs`);
  try {
    await fs.writeFile(temporaryPath, bundled.outputFiles[0]!.text, 'utf8');
    return await import(pathToFileURL(temporaryPath).href);
  } finally {
    await fs.rm(temporaryPath, { force: true });
  }
};
