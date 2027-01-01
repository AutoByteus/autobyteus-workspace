import path from 'node:path';
import { resolveApplicationDevelopmentProjectState } from './application-development-project-state.js';
import { packApplicationProjectAtomically } from './atomic-application-pack.js';
import { watchApplicationProject } from './application-project-watch.js';
import { waitForDevelopmentShutdown } from './development-process-lifetime.js';
import { installInLocalAutoByteus, installMessage } from '../local-autobyteus/local-application-install.js';
import { writeApplicationDeclarations } from '../type-check/application-declarations-writer.js';
import { startProjectTypeCheckWatch } from '../type-check/project-type-check-watch.js';

export const runStudioDevelopmentSession = async (input: {
  projectRoot: string;
  dataFolder: string | null;
}): Promise<void> => {
  const projectRoot = path.resolve(input.projectRoot);
  const buildAndReload = async (): Promise<void> => {
    const { outputPackageRoot: packageRoot, manifest } = await resolveApplicationDevelopmentProjectState(projectRoot);
    await packApplicationProjectAtomically({ projectRoot, packageRoot, sourceMaps: true });
    const result = await installInLocalAutoByteus({ packageRoot, dataFolder: input.dataFolder });
    const message = installMessage(manifest.name, result);
    if (result.problem !== null) console.error(message);
    else console.log(message);
  };
  // Beside the reload path: type errors are printed, never wait for, and never stop a reload.
  const typeCheckWatch = await startProjectTypeCheckWatch(projectRoot);
  try {
    await buildAndReload();
    const watcher = await watchApplicationProject({
      projectRoot,
      onChange: async (changedPath) => {
        console.log(`Application source changed: ${path.relative(projectRoot, changedPath)}`);
        // On every change, not only an application.json one: the watcher hands over only the latest of the paths
        // saved during a rebuild. The writer writes only when application.json gives different declarations.
        if (typeCheckWatch) {
          await writeApplicationDeclarations(projectRoot);
        }
        await buildAndReload();
      },
    });
    console.log('Watching for changes. Press Ctrl-C to stop.');
    await waitForDevelopmentShutdown(async () => {
      await watcher.close();
      await typeCheckWatch?.close();
    });
  } catch (error) {
    await typeCheckWatch?.close();
    throw error;
  }
};
