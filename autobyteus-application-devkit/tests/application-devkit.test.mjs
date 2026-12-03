import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  materializeApplicationTemplate,
  packApplicationProject,
  validateApplicationPackage,
} from '../dist/index.js';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempRoot = path.join(packageRoot, '.tmp-tests');

const createTempDirectory = async (name) => {
  const directory = path.join(tempRoot, `${Date.now()}-${process.pid}-${name}`);
  await fs.rm(directory, { recursive: true, force: true });
  await fs.mkdir(directory, { recursive: true });
  return directory;
};

test('create materializes the canonical source/dist project layout', async () => {
  const target = path.join(await createTempDirectory('create'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });

  assert.equal(await fileExists(path.join(target, 'application.json')), true);
  assert.equal(await fileExists(path.join(target, 'autobyteus-app.config.mjs')), true);
  assert.equal(await fileExists(path.join(target, 'src/frontend/app.ts')), true);
  assert.equal(await fileExists(path.join(target, 'src/backend/index.ts')), true);
  assert.equal(await fileExists(path.join(target, 'ui')), false);
  assert.equal(await fileExists(path.join(target, 'backend')), false);
});

test('create writes the starter .gitignore (kept as `gitignore` in the template: npm and pnpm never pack a .gitignore)', async () => {
  const target = path.join(await createTempDirectory('create-gitignore'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });

  assert.deepEqual(
    (await fs.readFile(path.join(target, '.gitignore'), 'utf8')).split('\n').filter(Boolean),
    ['node_modules/', 'dist/', '.autobyteus/'],
  );
  assert.equal(await fileExists(path.join(target, 'gitignore')), false);
});

test('create writes the starter pnpm-workspace.yaml that approves esbuild\'s build script (pnpm 11 and later fail the install without it)', async () => {
  const target = path.join(await createTempDirectory('create-pnpm-workspace'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });

  const workspaceFile = await fs.readFile(path.join(target, 'pnpm-workspace.yaml'), 'utf8');
  assert.match(workspaceFile, /^allowBuilds:\n {2}esbuild: true$/m);
  assert.match(workspaceFile, /^packages:\n {2}- "\."$/m);
});

test('pack emits a valid importable package under dist/importable-package', async () => {
  const target = path.join(await createTempDirectory('pack'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });

  const result = await packApplicationProject({ projectRoot: target });
  const appRoot = path.join(result.packageRoot, 'applications/sample-app');

  assert.equal(result.validation.valid, true);
  assert.equal(await fileExists(path.join(appRoot, 'application.json')), true);
  assert.equal(await fileExists(path.join(appRoot, 'ui/index.html')), true);
  assert.equal(await fileExists(path.join(appRoot, 'ui/app.js')), true);
  assert.equal(await fileExists(path.join(appRoot, 'backend/bundle.json')), true);
  assert.equal(await fileExists(path.join(appRoot, 'backend/dist/entry.mjs')), true);
  assert.equal(await fileExists(path.join(target, 'ui')), false);
  assert.equal(await fileExists(path.join(target, 'backend')), false);

  const validation = await validateApplicationPackage(result.packageRoot);
  assert.equal(validation.valid, true);
  const applicationManifest = JSON.parse(await fs.readFile(path.join(appRoot, 'application.json'), 'utf8'));
  const backendManifest = JSON.parse(await fs.readFile(path.join(appRoot, 'backend/bundle.json'), 'utf8'));
  assert.equal(applicationManifest.manifestVersion, '5');
  assert.equal(applicationManifest.ui.frontendSdkContractVersion, '6');
  assert.deepEqual(Object.keys(applicationManifest.backend), ['bundleManifest']);
  assert.deepEqual(backendManifest.sdkCompatibility, {
    backendDefinitionContractVersion: '7',
    frontendSdkContractVersion: '6',
  });
  assert.deepEqual(Object.keys(backendManifest.supportedExposures).sort(), [
    'commands', 'eventHandlers', 'graphql', 'notifications', 'queries', 'routes', 'webSockets',
  ]);
});

test('pack validates the real Brief Studio Team package through every current definition root', async () => {
  const briefSource = path.resolve(packageRoot, '../applications/brief-studio');
  const target = path.join(await createTempDirectory('brief-studio-pack'), 'brief-studio');
  await fs.cp(briefSource, target, {
    recursive: true,
    filter: (source) => {
      const topLevelName = path.relative(briefSource, source).split(path.sep)[0];
      return topLevelName !== 'dist' && topLevelName !== 'node_modules';
    },
  });

  const result = await packApplicationProject({ projectRoot: target });

  assert.equal(result.validation.valid, true);
  assert.equal(
    await fileExists(path.join(
      result.applicationRoot,
      'agent-teams/brief-studio-team/team-config.json',
    )),
    true,
  );
});

test('pack builds a Team slot package without the engine\'s standalone Team-scope default check (validate runs it)', async () => {
  const target = path.join(await createTempDirectory('team-scope-defaults'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });
  await rewriteApplicationManifest(target, {
    executionResourceSlots: [{
      slotKey: 'team',
      name: 'Team',
      allowedExecutionResourceKinds: ['AGENT_TEAM'],
      allowedExecutionResourceSources: ['bundle'],
      required: true,
      supportedLaunchConfig: {
        AGENT_TEAM: {
          runtimeKind: true,
          llmModelIdentifier: true,
          llmConfig: true,
          workspaceRootPath: true,
          memberOverrides: {
            runtimeKind: true,
            llmModelIdentifier: true,
            llmConfig: true,
          },
        },
      },
      defaultExecutionResourceRef: {
        source: 'bundle',
        kind: 'AGENT_TEAM',
        localId: 'sample-team',
      },
    }],
  });

  const teamRoot = path.join(target, 'src/agent-teams/sample-team');
  const agentRoot = path.join(teamRoot, 'agents/lead');
  await fs.mkdir(agentRoot, { recursive: true });
  await fs.writeFile(
    path.join(teamRoot, 'team.md'),
    '---\nname: Sample Team\ndescription: Validates complete Team launch defaults.\ncategory: Testing\n---\nCoordinate the sample Agent.\n',
    'utf8',
  );
  await fs.writeFile(
    path.join(agentRoot, 'agent.md'),
    '---\nname: Lead\ndescription: Leads the sample Team.\ncategory: Testing\nrole: Lead\n---\nLead the sample Team.\n',
    'utf8',
  );
  await fs.writeFile(path.join(agentRoot, 'agent-config.json'), `${JSON.stringify({
    toolNames: [],
    skillNames: [],
    defaultLaunchConfig: {
      runtimeKind: 'autobyteus',
      llmModelIdentifier: 'gpt-test',
      llmConfig: null,
    },
  }, null, 2)}\n`, 'utf8');
  const teamConfigPath = path.join(teamRoot, 'team-config.json');
  const teamConfig = {
    coordinatorMemberName: 'lead',
    members: [{
      memberName: 'lead',
      ref: 'lead',
      refScope: 'team_local',
    }],
    handoffs: [],
    avatarUrl: null,
    defaultLaunchConfig: null,
  };
  await fs.writeFile(teamConfigPath, `${JSON.stringify(teamConfig, null, 2)}\n`, 'utf8');

  // The engine's standalone check (Team-scope defaults must be complete) runs in `validate`
  // inside an AutoByteus installation; `pack` needs no installation and does not run it. The
  // engine's rejection itself is proven in the server's
  // tests/integration/application-backend/standalone-package-portable-defaults.integration.test.ts.
  const incompleteDefaults = await packApplicationProject({ projectRoot: target });
  assert.equal(incompleteDefaults.validation.valid, true);

  await fs.writeFile(teamConfigPath, `${JSON.stringify({
    ...teamConfig,
    defaultLaunchConfig: {
      runtimeKind: 'autobyteus',
      llmModelIdentifier: 'gpt-test',
      llmConfig: null,
    },
  }, null, 2)}\n`, 'utf8');
  const result = await packApplicationProject({ projectRoot: target });
  assert.equal(result.validation.valid, true);
  assert.equal(
    await fileExists(path.join(
      result.applicationRoot,
      'agent-teams/sample-team/team-config.json',
    )),
    true,
  );
});

test('atomic development pack keeps generated package metadata canonical after staging rename', async () => {
  const { packApplicationProjectAtomically } = await import(
    '../dist/development/atomic-application-pack.js'
  );
  const target = path.join(await createTempDirectory('atomic-pack-metadata'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });
  const canonicalPackageRoot = path.join(target, 'dist/importable-package');

  await packApplicationProjectAtomically({
    projectRoot: target,
    packageRoot: canonicalPackageRoot,
  });

  const readme = await fs.readFile(path.join(canonicalPackageRoot, 'README.md'), 'utf8');
  assert.match(readme, new RegExp(`- ${escapeRegExp(canonicalPackageRoot)}(?:\\r?\\n)`));
  assert.doesNotMatch(readme, /[/\\]\.pack-staging-[^/\\\r\n]+/);
});

test('validator rejects stale manifests, nested exposure authority, and six-flag backend bundles', async (t) => {
  const cases = [
    {
      name: 'stale-application-v4',
      mutate: (applicationManifest) => { applicationManifest.manifestVersion = '4'; },
      expectedPath: 'manifestVersion',
    },
    {
      name: 'nested-application-exposures',
      mutate: (applicationManifest) => { applicationManifest.backend.supportedExposures = { webSockets: true }; },
      expectedPath: 'backend.supportedExposures',
    },
    {
      name: 'secret-configuration-field-with-default',
      mutate: (applicationManifest) => {
        applicationManifest.configurationFields = [{ key: 'apiKey', label: 'API key', kind: 'secret', default: 'sk-in-package' }];
      },
      expectedPath: 'configurationFields',
    },
    {
      name: 'missing-websocket-exposure',
      mutate: (_applicationManifest, backendManifest) => { delete backendManifest.supportedExposures.webSockets; },
      expectedPath: 'supportedExposures.webSockets',
    },
  ];
  for (const scenario of cases) {
    await t.test(scenario.name, async () => {
      const target = path.join(await createTempDirectory(scenario.name), 'sample-app');
      await materializeApplicationTemplate({ targetDirectory: target, applicationId: 'sample-app', applicationName: 'Sample App' });
      const result = await packApplicationProject({ projectRoot: target });
      const appRoot = path.join(result.packageRoot, 'applications/sample-app');
      const appPath = path.join(appRoot, 'application.json');
      const backendPath = path.join(appRoot, 'backend/bundle.json');
      const applicationManifest = JSON.parse(await fs.readFile(appPath, 'utf8'));
      const backendManifest = JSON.parse(await fs.readFile(backendPath, 'utf8'));
      scenario.mutate(applicationManifest, backendManifest);
      await fs.writeFile(appPath, `${JSON.stringify(applicationManifest, null, 2)}\n`);
      await fs.writeFile(backendPath, `${JSON.stringify(backendManifest, null, 2)}\n`);
      const validation = await validateApplicationPackage(result.packageRoot);
      assert.equal(validation.valid, false);
      assert.equal(validation.diagnostics.some((diagnostic) => diagnostic.path === scenario.expectedPath), true);
    });
  }
});

test('validator accepts declared configuration fields of every kind', async () => {
  const target = path.join(await createTempDirectory('configuration-fields'), 'sample-app');
  await materializeApplicationTemplate({ targetDirectory: target, applicationId: 'sample-app', applicationName: 'Sample App' });
  await rewriteApplicationManifest(target, {
    configurationFields: [
      { key: 'name', label: 'Name', kind: 'text', required: true, maxLength: 80 },
      { key: 'tone', label: 'Tone', kind: 'choice', default: 'friendly', options: [{ value: 'friendly', label: 'Friendly' }] },
      { key: 'maxLeads', label: 'Maximum', kind: 'number', integer: true, min: 1, max: 50, default: 10 },
      { key: 'apiKey', label: 'API key', kind: 'secret' },
    ],
  });
  const result = await packApplicationProject({ projectRoot: target });
  const validation = await validateApplicationPackage(result.packageRoot);
  assert.deepEqual(validation.diagnostics, []);
  assert.equal(validation.valid, true);
});

test('validator reports actionable diagnostics for missing generated files', async () => {
  const target = path.join(await createTempDirectory('invalid'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });
  const result = await packApplicationProject({ projectRoot: target });
  await fs.rm(path.join(result.packageRoot, 'applications/sample-app/ui/index.html'));

  const validation = await validateApplicationPackage(result.packageRoot);
  assert.equal(validation.valid, false);
  assert.equal(validation.diagnostics.some((diagnostic) => (
    diagnostic.code === 'MISSING_PACKAGE_FILE'
    && diagnostic.message.includes('ui.entryHtml')
  )), true);
});

test('validator rejects an explicit v6 backend-definition compatibility fixture', async () => {
  const target = path.join(await createTempDirectory('backend-v6-rejection'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });
  const result = await packApplicationProject({ projectRoot: target });
  const backendManifestPath = path.join(
    result.packageRoot,
    'applications/sample-app/backend/bundle.json',
  );
  const backendManifest = JSON.parse(await fs.readFile(backendManifestPath, 'utf8'));
  backendManifest.sdkCompatibility.backendDefinitionContractVersion = '6';
  await fs.writeFile(
    backendManifestPath,
    `${JSON.stringify(backendManifest, null, 2)}\n`,
    'utf8',
  );

  const validation = await validateApplicationPackage(result.packageRoot);
  assert.equal(validation.valid, false);
  assert.equal(validation.diagnostics.some((diagnostic) => (
    diagnostic.code === 'UNSUPPORTED_CONTRACT_VERSION'
    && diagnostic.path === 'sdkCompatibility.backendDefinitionContractVersion'
    && diagnostic.message.includes('must be "7"')
  )), true);
});

test('pack rejects unsafe application ids before package writes', async (t) => {
  for (const unsafeId of ['../escaped', 'a/b']) {
    await t.test(unsafeId, async () => {
      const target = path.join(await createTempDirectory(`unsafe-id-${unsafeId.replace(/[^a-z0-9]/gi, '-')}`), 'sample-app');
      await materializeApplicationTemplate({
        targetDirectory: target,
        applicationId: 'sample-app',
        applicationName: 'Sample App',
      });
      await rewriteApplicationManifest(target, { id: unsafeId });

      await assert.rejects(
        () => packApplicationProject({ projectRoot: target }),
        /application\.json id .*only letters, numbers, underscores, or hyphens/,
      );
      assert.equal(await fileExists(path.join(target, 'dist/importable-package')), false);
    });
  }
});

test('pack validates generated application roots as direct applications children', async () => {
  const target = path.join(await createTempDirectory('path-owner-unsafe-id'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });

  const { DEFAULT_APPLICATION_DEVKIT_CONFIG, resolveApplicationProjectPaths } = await import('../dist/index.js');
  assert.throws(
    () => resolveApplicationProjectPaths({
      projectRoot: target,
      config: DEFAULT_APPLICATION_DEVKIT_CONFIG,
      localApplicationId: '../escaped',
    }),
    /generatedApplicationRoot must be a direct child/,
  );
  assert.throws(
    () => resolveApplicationProjectPaths({
      projectRoot: target,
      config: DEFAULT_APPLICATION_DEVKIT_CONFIG,
      localApplicationId: 'a/b',
    }),
    /generatedApplicationRoot must be a direct child/,
  );
});

test('pack rejects agents and agent-teams source/output overlap before output cleanup', async (t) => {
  for (const sourceField of ['agentsDir', 'agentTeamsDir']) {
    await t.test(sourceField, async () => {
      const target = path.join(await createTempDirectory(`overlap-${sourceField}`), 'sample-app');
      await materializeApplicationTemplate({
        targetDirectory: target,
        applicationId: 'sample-app',
        applicationName: 'Sample App',
      });
      await writeDevkitConfig(target, {
        source: {
          [sourceField]: 'dist/importable-package',
        },
        output: {
          packageRoot: 'dist/importable-package',
        },
      });
      const sentinelPath = path.join(target, 'dist/importable-package/source-sentinel.txt');
      await fs.mkdir(path.dirname(sentinelPath), { recursive: true });
      await fs.writeFile(sentinelPath, 'keep-source', 'utf8');

      await assert.rejects(
        () => packApplicationProject({ projectRoot: target }),
        (error) => error instanceof Error
          && error.message.includes(`output.packageRoot must not overlap source.${sourceField}.`),
      );
      assert.equal(await fs.readFile(sentinelPath, 'utf8'), 'keep-source');
    });
  }
});

test('validator reports unsafe local application ids in generated packages', async () => {
  const target = path.join(await createTempDirectory('unsafe-validate'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });
  const result = await packApplicationProject({ projectRoot: target });
  await rewriteApplicationManifest(path.join(result.packageRoot, 'applications/sample-app'), { id: 'a/b' });

  const validation = await validateApplicationPackage(result.packageRoot);
  assert.equal(validation.valid, false);
  assert.equal(validation.diagnostics.some((diagnostic) => (
    diagnostic.code === 'INVALID_LOCAL_APPLICATION_ID'
    && diagnostic.message.includes('application.json id')
  )), true);
});

test('controlled development browser retains and explicitly reloads the active page', async () => {
  const { PlaywrightDevelopmentBrowserSession } = await import(
    '../dist/development/development-browser-session.js'
  );
  const calls = [];
  const page = {
    isClosed: () => false,
    reload: async (options) => { calls.push(['reload', options]); },
    goto: async (url, options) => { calls.push(['goto', url, options]); },
  };
  let contextCloseCount = 0;
  let browserCloseCount = 0;
  const session = new PlaywrightDevelopmentBrowserSession(
    { close: async () => { browserCloseCount += 1; } },
    { close: async () => { contextCloseCount += 1; } },
    page,
    'http://127.0.0.1:43124',
  );

  await session.reload('http://127.0.0.1:43124/');
  await session.reload('http://127.0.0.1:43125');
  await session.close();
  await session.close();

  assert.deepEqual(calls, [
    ['reload', { waitUntil: 'domcontentloaded' }],
    ['goto', 'http://127.0.0.1:43125', { waitUntil: 'domcontentloaded' }],
  ]);
  assert.equal(contextCloseCount, 1);
  assert.equal(browserCloseCount, 1);
});

test('project watcher replaces resolved input subscriptions after config changes', async () => {
  const {
    resolveApplicationProjectWatchPaths,
    watchApplicationProject,
  } = await import('../dist/development/application-project-watch.js');
  const {
    resolveApplicationDevelopmentProjectState,
  } = await import('../dist/development/application-development-project-state.js');
  const target = path.join(await createTempDirectory('dynamic-watch'), 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });
  const alternateFrontend = path.join(target, 'alternate/frontend');
  const alternateBackend = path.join(target, 'alternate/backend');
  const alternateAgents = path.join(target, 'alternate/agents');
  const alternateTeams = path.join(target, 'alternate/agent-teams');
  await Promise.all([
    fs.mkdir(alternateFrontend, { recursive: true }),
    fs.mkdir(alternateBackend, { recursive: true }),
    fs.mkdir(alternateAgents, { recursive: true }),
    fs.mkdir(alternateTeams, { recursive: true }),
  ]);

  const observedPaths = [];
  const watcher = await watchApplicationProject({
    projectRoot: target,
    onChange: async (changedPath) => { observedPaths.push(path.resolve(changedPath)); },
  });
  try {
    await writeDevkitConfig(target, {
      source: {
        frontendDir: 'alternate/frontend',
        backendDir: 'alternate/backend',
        agentsDir: 'alternate/agents',
        agentTeamsDir: 'alternate/agent-teams',
      },
      output: { packageRoot: 'alternate-output/importable-package' },
      dev: { port: 43199 },
    });
    await waitForCondition(
      () => watcher.getWatchedPaths().includes(alternateFrontend),
      'watcher to subscribe to the reconfigured frontend path',
    );

    const changedFrontendPath = path.join(alternateFrontend, 'changed.js');
    await fs.writeFile(changedFrontendPath, 'export {};\n', 'utf8');
    await waitForCondition(
      () => observedPaths.includes(changedFrontendPath),
      'watcher to observe the reconfigured frontend input',
    );
    await rewriteApplicationManifest(target, { id: 'renamed-app' });
    await waitForCondition(
      () => observedPaths.includes(path.join(target, 'application.json')),
      'watcher to observe the changed source manifest',
    );

    const state = await resolveApplicationDevelopmentProjectState(target);
    const resolvedPaths = await resolveApplicationProjectWatchPaths(target);
    assert.equal(state.manifest.id, 'renamed-app');
    assert.equal(state.config.config.dev.port, 43199);
    assert.equal(
      state.outputPackageRoot,
      path.join(target, 'alternate-output/importable-package'),
    );
    assert.equal(resolvedPaths.includes(alternateFrontend), true);
    assert.equal(resolvedPaths.includes(path.join(target, 'src/frontend')), false);
  } finally {
    await watcher.close();
  }
});

test('Studio client imports once, refreshes the existing package, resolves current identity, and then reloads its backend', async () => {
  const { StudioApplicationClient } = await import(
    '../dist/development/studio-application-client.js'
  );
  const originalFetch = globalThis.fetch;
  const operations = [];
  let registered = false;
  let refreshed = false;
  globalThis.fetch = async (url, init) => {
    if (!String(url).endsWith('/graphql')) {
      const applicationId = decodeURIComponent(String(url).match(
        /\/rest\/applications\/([^/]+)\/backend\/reload$/,
      )?.[1] ?? '');
      operations.push(`backend-reload:${applicationId}`);
      return new Response(null, { status: 204 });
    }
    const body = JSON.parse(init.body);
    if (body.query.includes('query DevkitApplicationPackages')) {
      operations.push('list-packages');
      return Response.json({
        data: {
          applicationPackages: registered ? [{ packageId: 'pkg-current' }] : [],
        },
      });
    }
    if (body.query.includes('mutation DevkitImportApplicationPackage')) {
      operations.push('import-package');
      assert.equal(registered, false);
      registered = true;
      return Response.json({ data: { importApplicationPackage: [{ packageId: 'pkg-current' }] } });
    }
    if (body.query.includes('query DevkitApplicationPackageDetails')) {
      operations.push('package-details');
      return Response.json({
        data: { applicationPackageDetails: { rootPath: '/tmp/current-package' } },
      });
    }
    if (body.query.includes('mutation DevkitReloadApplicationPackage')) {
      operations.push('reload-package');
      assert.equal(registered, true);
      refreshed = true;
      return Response.json({
        data: { reloadApplicationPackage: [{ packageId: 'pkg-current' }] },
      });
    }
    if (body.query.includes('query DevkitApplications')) {
      operations.push('list-applications');
      return Response.json({
        data: {
          listApplications: [{
            id: refreshed ? 'canonical-current' : 'canonical-initial',
            localApplicationId: refreshed ? 'renamed-app' : 'initial-app',
            packageId: 'pkg-current',
          }],
        },
      });
    }
    throw new Error(`Unexpected query: ${body.query}`);
  };
  try {
    const client = new StudioApplicationClient('http://127.0.0.1:8000');
    const initial = await client.ensureLocalPackage('/tmp/current-package', 'initial-app');
    await client.reloadApplication(initial.applicationId);
    const current = await client.ensureLocalPackage('/tmp/current-package', 'renamed-app');
    await client.reloadApplication(current.applicationId);
    assert.deepEqual(initial, {
      packageId: 'pkg-current',
      applicationId: 'canonical-initial',
    });
    assert.deepEqual(current, {
      packageId: 'pkg-current',
      applicationId: 'canonical-current',
    });
    assert.deepEqual(operations, [
      'list-packages',
      'import-package',
      'list-packages',
      'package-details',
      'list-applications',
      'backend-reload:canonical-initial',
      'list-packages',
      'package-details',
      'reload-package',
      'list-applications',
      'backend-reload:canonical-current',
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

const rewriteApplicationManifest = async (projectRoot, overrides) => {
  const manifestPath = path.join(projectRoot, 'application.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  await fs.writeFile(manifestPath, `${JSON.stringify({ ...manifest, ...overrides }, null, 2)}\n`, 'utf8');
};

const writeDevkitConfig = async (projectRoot, config) => {
  await fs.writeFile(
    path.join(projectRoot, 'autobyteus-app.config.mjs'),
    `export default ${JSON.stringify(config, null, 2)};\n`,
    'utf8',
  );
};

const fileExists = async (targetPath) => {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
};

const waitForCondition = async (condition, label, timeoutMs = 5000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.fail(`Timed out waiting for ${label}.`);
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
