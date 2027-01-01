import { spawnProjectTool } from '../project-tools/project-tool.js';
import path from 'node:path';
import readline from 'node:readline';
import { writeApplicationDeclarations } from './application-declarations-writer.js';
import { projectHasTypeCheck, resolveProjectTypeChecker } from './project-type-check.js';

export type ProjectTypeCheckWatch = {
  close: () => Promise<void>;
};

const LINE_PREFIX = '[typecheck] ';

/**
 * The type check beside `dev`: refreshes the application declarations, then runs the project's
 * checker in watch mode and prints its output with a `[typecheck]` prefix. It never blocks a reload. Not started
 * (`null`) without a `tsconfig.json`, or, with a printed note, without TypeScript.
 */
export const startProjectTypeCheckWatch = async (projectRoot: string): Promise<ProjectTypeCheckWatch | null> => {
  const root = path.resolve(projectRoot);
  if (!await projectHasTypeCheck(root)) return null;
  let tsc: string;
  try {
    tsc = await resolveProjectTypeChecker(root);
  } catch (error) {
    console.error(`${LINE_PREFIX}${error instanceof Error ? error.message : String(error)} Types are not checked.`);
    return null;
  }
  await writeApplicationDeclarations(root);
  const child = spawnProjectTool({
    projectRoot: root, toolPath: tsc, args: ['-b', 'tsconfig.json', '--watch', '--preserveWatchOutput'], stdio: 'pipe',
  });
  const exited = new Promise<void>((resolve) => {
    child.once('close', () => resolve());
  });
  for (const stream of [child.stdout!, child.stderr!]) {
    readline.createInterface({ input: stream, crlfDelay: Infinity }).on('line', (line) => {
      if (line.trim()) console.log(`${LINE_PREFIX}${line}`);
    });
  }
  return {
    close: async () => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
      await exited;
    },
  };
};
