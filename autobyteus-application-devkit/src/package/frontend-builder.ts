import fs from 'node:fs/promises';
import type { ResolvedApplicationDevkitConfig } from '../config/application-devkit-config.js';
import type { ResolvedApplicationProjectPaths } from '../paths/application-project-paths.js';
import { buildEsbuildFrontend } from './esbuild-frontend-builder.js';
import { buildViteFrontend } from './vite-frontend-builder.js';

export const buildFrontendAssets = async ({ paths, frontend, sourceMaps }: {
  paths: ResolvedApplicationProjectPaths;
  frontend: ResolvedApplicationDevkitConfig['frontend'];
  sourceMaps: boolean;
}): Promise<void> => {
  await fs.rm(paths.generatedUiRoot, { recursive: true, force: true });
  await fs.mkdir(paths.generatedUiRoot, { recursive: true });
  if (frontend.builder === 'vite') return buildViteFrontend({ paths, sourceMaps });
  return buildEsbuildFrontend({ paths, frontend, sourceMaps });
};
