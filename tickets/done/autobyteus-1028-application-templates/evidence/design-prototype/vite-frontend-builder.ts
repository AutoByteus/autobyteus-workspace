import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { ResolvedApplicationProjectPaths } from '../paths/application-project-paths.js';

/** Builds the page with the project's own Vite and its `vite.config.ts`. */
export const buildViteFrontend = async (input: {
  paths: ResolvedApplicationProjectPaths;
  sourceMaps: boolean;
}): Promise<void> => {
  const { projectRoot } = input.paths;
  const packagePath = createRequire(path.join(projectRoot, 'package.json')).resolve('vite/package.json');
  const bin = (JSON.parse(await fs.readFile(packagePath, 'utf8')) as { bin: { vite: string } }).bin.vite;
  const started = performance.now();
  const exitCode = await new Promise<number | null>((resolve, reject) => {
    const child = spawn(process.execPath, [
      path.join(path.dirname(packagePath), bin), 'build', input.paths.sourceFrontendRoot,
      '--config', path.join(projectRoot, 'vite.config.ts'), '--base', './',
      '--outDir', input.paths.generatedUiRoot, '--emptyOutDir', '--logLevel', 'warn',
      ...(input.sourceMaps ? ['--sourcemap', 'inline'] : []),
    ], { cwd: projectRoot, stdio: ['ignore', 'inherit', 'inherit'] });
    child.once('error', reject);
    child.once('close', resolve);
  });
  if (exitCode !== 0) throw new Error('The page build failed (Vite).');
  if (process.env.PROTO_TIMING) console.log(`vite build ${Math.round(performance.now() - started)} ms NODE_ENV=${process.env.NODE_ENV}`);
};
