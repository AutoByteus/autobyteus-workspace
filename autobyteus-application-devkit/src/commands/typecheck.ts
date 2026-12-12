import path from 'node:path';
import { runProjectTypeCheck } from '../type-check/project-type-check.js';
import { parseCommandOptions, readStringFlag } from './command-options.js';

export const runTypecheckCommand = async (args: string[]): Promise<void> => {
  const options = parseCommandOptions(args);
  const projectRoot = path.resolve(readStringFlag(options, 'project-root') ?? process.cwd());
  if (await runProjectTypeCheck(projectRoot) === 'no-tsconfig') {
    throw new Error(`No tsconfig.json in ${projectRoot}: nothing to type-check.`);
  }
  console.log('Type check passed.');
};
