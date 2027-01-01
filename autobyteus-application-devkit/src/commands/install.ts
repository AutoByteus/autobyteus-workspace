import path from 'node:path';
import { resolveApplicationDevelopmentProjectState } from '../development/application-development-project-state.js';
import { packApplicationProjectAtomically } from '../development/atomic-application-pack.js';
import { installInLocalAutoByteus, installMessage } from '../local-autobyteus/local-application-install.js';
import { runProjectTypeCheck } from '../type-check/project-type-check.js';
import { parseCommandOptions, readStringFlag } from './command-options.js';

export const runInstallCommand = async (args: string[]): Promise<void> => {
  const options = parseCommandOptions(args);
  const projectRoot = path.resolve(readStringFlag(options, 'project-root') ?? process.cwd());
  const dataFolder = readStringFlag(options, 'autobyteus-data');
  if ('autobyteus-data' in options.flags && !dataFolder) throw new Error('--autobyteus-data needs a folder.');
  await runProjectTypeCheck(projectRoot);
  const { outputPackageRoot: packageRoot, manifest } = await resolveApplicationDevelopmentProjectState(projectRoot);
  await packApplicationProjectAtomically({ projectRoot, packageRoot, sourceMaps: false });
  const result = await installInLocalAutoByteus({ packageRoot, dataFolder });
  const message = installMessage(manifest.name, result);
  if (result.problem !== null) throw new Error(message);
  console.log(message);
};
