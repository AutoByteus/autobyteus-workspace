import fs from 'node:fs/promises';
import { resolveProjectTool, runProjectTool } from '../project-tools/project-tool.js';
import path from 'node:path';
import { writeApplicationDeclarations } from './application-declarations-writer.js';

/** A project is type-checked when it has a `tsconfig.json` at its root (a 0.2.0 starter has none: UC-007). */
export const projectHasTypeCheck = async (projectRoot: string): Promise<boolean> => {
  try {
    await fs.access(path.join(path.resolve(projectRoot), 'tsconfig.json'));
    return true;
  } catch {
    return false;
  }
};

// A hoisted vue-tsc is not a request to check this project with it.
export const resolveProjectTypeChecker = async (projectRoot: string): Promise<string> => {
  const manifest = await fs.readFile(path.join(projectRoot, 'package.json'), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return '{}';
    throw error;
  });
  const { dependencies, devDependencies } = JSON.parse(manifest);
  const vue = dependencies?.['vue-tsc'] ?? devDependencies?.['vue-tsc'];
  return resolveProjectTool(projectRoot, vue !== undefined ? 'vue-tsc' : 'tsc');
};

/**
 * Type-checks a project once: refreshes its application declarations, then runs the project's checker in build mode over its
 * `tsconfig.json`, whose errors (file:line) go to the terminal. Returns `'no-tsconfig'` without a `tsconfig.json`;
 * throws when TypeScript is missing or the check fails.
 */
export const runProjectTypeCheck = async (projectRoot: string): Promise<'checked' | 'no-tsconfig'> => {
  const root = path.resolve(projectRoot);
  if (!await projectHasTypeCheck(root)) return 'no-tsconfig';
  const toolPath = await resolveProjectTypeChecker(root);
  await writeApplicationDeclarations(root);
  const exitCode = await runProjectTool({ projectRoot: root, toolPath, args: ['-b', 'tsconfig.json'] });
  if (exitCode !== 0) throw new Error('Type check failed.');
  return 'checked';
};
