import { existsSync } from 'node:fs';
import path from 'node:path';
import type { ResolvedApplicationProjectPaths } from '../paths/application-project-paths.js';
import { resolveProjectTool, runProjectTool } from '../project-tools/project-tool.js';

export const resolveViteConfigCandidatePaths = (root: string): string[] =>
  ['ts', 'mts', 'js', 'mjs'].map((extension) => path.join(root, `vite.config.${extension}`));

export const buildViteFrontend = async ({ paths, sourceMaps }: {
  paths: ResolvedApplicationProjectPaths;
  sourceMaps: boolean;
}): Promise<void> => {
  const { projectRoot } = paths;
  const config = resolveViteConfigCandidatePaths(projectRoot).find(existsSync);
  if (!config) throw new Error(`frontend.builder is 'vite', but ${projectRoot} has no vite.config.ts (or .mts, .js, .mjs).`);
  const exitCode = await runProjectTool({
    projectRoot,
    toolPath: resolveProjectTool(projectRoot, 'vite'),
    args: [
      'build', paths.sourceFrontendRoot, '--config', config, '--base', './',
      '--outDir', paths.generatedUiRoot, '--emptyOutDir', '--logLevel', 'warn',
      ...(sourceMaps ? ['--sourcemap', 'inline'] : []),
    ],
  });
  if (exitCode !== 0) throw new Error('The page build failed (Vite).');
};
