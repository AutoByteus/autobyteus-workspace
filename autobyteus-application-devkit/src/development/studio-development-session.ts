import path from 'node:path';
import { resolveApplicationDevelopmentProjectState } from './application-development-project-state.js';
import { packApplicationProjectAtomically } from './atomic-application-pack.js';
import { watchApplicationProject } from './application-project-watch.js';
import { waitForDevelopmentShutdown } from './development-process-lifetime.js';
import { StudioApplicationClient } from './studio-application-client.js';
import { writeApplicationDeclarations } from '../type-check/application-declarations-writer.js';
import { startProjectTypeCheckWatch } from '../type-check/project-type-check-watch.js';

export const runStudioDevelopmentSession = async (input: {
  projectRoot: string;
  studioUrl: string;
}): Promise<void> => {
  const projectRoot = path.resolve(input.projectRoot);
  const client = new StudioApplicationClient(input.studioUrl);
  const buildAndReload = async (): Promise<void> => {
    const state = await resolveApplicationDevelopmentProjectState(projectRoot);
    await packApplicationProjectAtomically({
      projectRoot,
      packageRoot: state.outputPackageRoot,
    });
    const selected = await client.ensureLocalPackage(
      state.outputPackageRoot,
      state.manifest.id,
    );
    await client.reloadApplication(selected.applicationId);
    console.log(`Studio package ready: ${selected.packageId}`);
  };
  // Beside the reload path: type errors are printed, never wait for, and never stop a reload.
  const typeCheckWatch = await startProjectTypeCheckWatch(projectRoot);
  try {
    await buildAndReload();
    console.log("Use Studio's “Reload application” action to remount the current application view.");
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
        console.log('Studio package reload complete; remount the view with “Reload application”.');
      },
    });
    await waitForDevelopmentShutdown(async () => {
      await watcher.close();
      await typeCheckWatch?.close();
    });
  } catch (error) {
    await typeCheckWatch?.close();
    throw error;
  }
};
