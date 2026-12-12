import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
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

/** The project's own `tsc` (the compiler its editor uses), resolved from its `package.json`. */
export const resolveProjectTypeScript = (projectRoot: string): string => {
  const projectRequire = createRequire(path.join(path.resolve(projectRoot), 'package.json'));
  try {
    return projectRequire.resolve('typescript/bin/tsc');
  } catch {
    throw new Error(
      `TypeScript is not installed in ${path.resolve(projectRoot)}: add it with "npm install --save-dev typescript" (or pnpm add -D typescript).`,
    );
  }
};

/**
 * Type-checks a project once: refreshes its application declarations, then runs the project's `tsc -b` over its
 * `tsconfig.json`, whose errors (file:line) go to the terminal. Returns `'no-tsconfig'` without a `tsconfig.json`;
 * throws when TypeScript is missing or the check fails.
 */
export const runProjectTypeCheck = async (projectRoot: string): Promise<'checked' | 'no-tsconfig'> => {
  const root = path.resolve(projectRoot);
  if (!await projectHasTypeCheck(root)) return 'no-tsconfig';
  const tsc = resolveProjectTypeScript(root);
  await writeApplicationDeclarations(root);
  const exitCode = await new Promise<number | null>((resolve, reject) => {
    const child = spawn(process.execPath, [tsc, '-b', 'tsconfig.json'], { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
    child.once('error', reject);
    child.once('close', (code) => resolve(code));
  });
  if (exitCode !== 0) throw new Error('Type check failed.');
  return 'checked';
};
