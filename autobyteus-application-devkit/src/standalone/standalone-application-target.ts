import path from 'node:path';
import { resolveApplicationDevelopmentProjectState } from '../development/application-development-project-state.js';

/** The standalone application a devkit command works on: its package, its standalone data dir and its local id. */
export type StandaloneApplicationTarget = Readonly<{
  packageRoot: string;
  appDataDir: string;
  localApplicationId: string;
}>;

/**
 * The one owner of the standalone target paths (autobyteus-39):
 * - `start`: the project's built package (`output.packageRoot`) and `.autobyteus/standalone-data`, each overridable;
 * - `dev`: the `dev` session's own package and data dir, `.autobyteus/dev/package` and `.autobyteus/dev/data`.
 */
export const resolveStandaloneApplicationTarget = async (input: {
  projectRoot: string;
  mode: 'start' | 'dev';
  packageRoot?: string | null;
  dataDir?: string | null;
}): Promise<StandaloneApplicationTarget> => {
  const projectRoot = path.resolve(input.projectRoot);
  if (input.mode === 'dev' && (input.packageRoot || input.dataDir)) {
    throw new Error('--dev cannot be combined with --package-root or --data-dir.');
  }
  const state = await resolveApplicationDevelopmentProjectState(projectRoot);
  if (input.mode === 'dev') {
    return Object.freeze({
      packageRoot: path.join(projectRoot, '.autobyteus', 'dev', 'package'),
      appDataDir: path.join(projectRoot, '.autobyteus', 'dev', 'data'),
      localApplicationId: state.manifest.id,
    });
  }
  return Object.freeze({
    packageRoot: path.resolve(input.packageRoot ?? state.outputPackageRoot),
    appDataDir: path.resolve(input.dataDir ?? path.join(projectRoot, '.autobyteus', 'standalone-data')),
    localApplicationId: state.manifest.id,
  });
};
