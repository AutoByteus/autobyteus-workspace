import path from 'node:path';
import { packApplicationProject } from '../package/package-assembler.js';
import { runProjectTypeCheck } from '../type-check/project-type-check.js';
import { parseCommandOptions, readBooleanFlag, readStringFlag } from './command-options.js';

export const runPackCommand = async (args: string[]): Promise<void> => {
  const options = parseCommandOptions(args);
  const projectRoot = path.resolve(readStringFlag(options, 'project-root') ?? process.cwd());
  // A project with a tsconfig.json is type-checked first; one without (a 0.2.0 starter) packs as before.
  await runProjectTypeCheck(projectRoot);
  const result = await packApplicationProject({
    projectRoot,
    outputPackageRootOverride: readStringFlag(options, 'out'),
    sourceMaps: readBooleanFlag(options, 'source-maps'),
  });
  console.log(`Generated importable package at ${result.packageRoot}`);
  console.log('Put it into AutoByteus: npm run install:app (or pnpm install:app), or choose the folder on the Applications page.');
};
