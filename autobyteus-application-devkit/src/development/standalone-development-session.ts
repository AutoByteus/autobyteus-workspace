import path from 'node:path';
import {
  ENGINE_COMMAND_SHUTDOWN_BUDGET_MS,
  startEngineHost,
  type EngineHost,
} from '../engine/autobyteus-engine-controller.js';
import { resolveAutoByteusInstallation, type InstallationLookupOptions } from '../engine/autobyteus-installation.js';
import { resolveApplicationDevelopmentProjectState } from './application-development-project-state.js';
import { resolveStandaloneApplicationTarget } from '../standalone/standalone-application-target.js';
import { packApplicationProjectAtomically } from './atomic-application-pack.js';
import { watchApplicationProject } from './application-project-watch.js';
import {
  openDevelopmentBrowserSession,
  type DevelopmentBrowserSession,
} from './development-browser-session.js';
import { waitForDevelopmentShutdown } from './development-process-lifetime.js';

export const runStandaloneDevelopmentSession = async (input: {
  projectRoot: string;
  host: string;
  portOverride: number | null;
  publicBaseUrl: string | null;
  autobyteusPath: string | null;
  openBrowser: boolean;
  lookup?: InstallationLookupOptions;
}): Promise<void> => {
  const projectRoot = path.resolve(input.projectRoot);
  const installation = await resolveAutoByteusInstallation({ ...input.lookup, explicitPath: input.autobyteusPath });
  let hostHandle: EngineHost | null = null;
  let browserSession: DevelopmentBrowserSession | null = null;
  let watcher: Awaited<ReturnType<typeof watchApplicationProject>> | null = null;
  let closePromise: Promise<void> | null = null;
  const closeSession = (): Promise<void> => {
    closePromise ??= (async () => {
      await watcher?.close();
      try {
        await browserSession?.close();
      } finally {
        await hostHandle?.stop();
      }
    })();
    return closePromise;
  };
  const buildAndStart = async (reloadBrowser: boolean): Promise<void> => {
    // The config and the manifest are read once per rebuild: the port, `standalone.enabled` and the id come from it.
    const state = await resolveApplicationDevelopmentProjectState(projectRoot);
    if (!state.config.config.standalone.enabled) {
      throw new Error(
        'Standalone development is disabled. Set standalone.enabled to true in autobyteus-app.config.mjs.',
      );
    }
    if (hostHandle) {
      await hostHandle.stop();
      hostHandle = null;
    }
    const target = resolveStandaloneApplicationTarget({ projectRoot, state, mode: 'dev' });
    await packApplicationProjectAtomically({ projectRoot, packageRoot: target.packageRoot });
    const host = await startEngineHost(installation, {
      packageRoot: target.packageRoot,
      localApplicationId: target.localApplicationId,
      appDataDir: target.appDataDir,
      host: input.host,
      port: input.portOverride ?? state.config.config.dev.port,
      publicBaseUrl: input.publicBaseUrl,
    });
    hostHandle = host;
    // An engine that stops by itself is reported; the watcher keeps running and the next
    // source change starts a new host.
    void host.exited.then((error) => {
      console.error(`${error.message} Change a source file to start it again.`);
    });
    console.log(`Standalone application ready: ${host.url}`);
    if (input.openBrowser) {
      if (browserSession && reloadBrowser) {
        await browserSession.reload(host.url);
      } else if (!browserSession) {
        browserSession = await openDevelopmentBrowserSession(host.url);
      }
    }
  };
  try {
    await buildAndStart(false);
    watcher = await watchApplicationProject({
      projectRoot,
      onChange: async (changedPath) => {
        console.log(`Application source changed: ${path.relative(projectRoot, changedPath)}`);
        await buildAndStart(true);
      },
    });
    await waitForDevelopmentShutdown(closeSession, ENGINE_COMMAND_SHUTDOWN_BUDGET_MS);
  } catch (error) {
    await closeSession();
    throw error;
  }
};
