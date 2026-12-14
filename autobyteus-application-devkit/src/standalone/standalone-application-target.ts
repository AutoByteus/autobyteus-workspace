import path from 'node:path';

/** The standalone application a devkit command works on: its package, its standalone data dir and its local id. */
export type StandaloneApplicationTarget = Readonly<{
  packageRoot: string;
  appDataDir: string;
  localApplicationId: string;
}>;

/** What the target needs from the project state the caller resolved: the manifest's id and the built package's root. */
type StandaloneTargetProjectState = Readonly<{
  manifest: Readonly<{ id: string }>;
  outputPackageRoot: string;
}>;

/**
 * The one owner of the standalone target paths (autobyteus-39):
 * - `start`: the project's built package (`output.packageRoot`) and `.autobyteus/standalone-data`, each overridable;
 * - `dev`: the `dev` session's own package and data dir, `.autobyteus/dev/package` and `.autobyteus/dev/data`.
 * It reads nothing: the caller passes the project state it resolved once for its action, so the config and the manifest
 * are read once per `start`, per `config` run and per `dev` rebuild.
 */
export const resolveStandaloneApplicationTarget = (input: {
  projectRoot: string;
  state: StandaloneTargetProjectState;
  mode: 'start' | 'dev';
  packageRoot?: string | null;
  dataDir?: string | null;
}): StandaloneApplicationTarget => {
  const projectRoot = path.resolve(input.projectRoot);
  if (input.mode === 'dev' && (input.packageRoot || input.dataDir)) {
    throw new Error('--dev cannot be combined with --package-root or --data-dir.');
  }
  if (input.mode === 'dev') {
    return Object.freeze({
      packageRoot: path.join(projectRoot, '.autobyteus', 'dev', 'package'),
      appDataDir: path.join(projectRoot, '.autobyteus', 'dev', 'data'),
      localApplicationId: input.state.manifest.id,
    });
  }
  return Object.freeze({
    packageRoot: path.resolve(input.packageRoot ?? input.state.outputPackageRoot),
    appDataDir: path.resolve(input.dataDir ?? path.join(projectRoot, '.autobyteus', 'standalone-data')),
    localApplicationId: input.state.manifest.id,
  });
};
