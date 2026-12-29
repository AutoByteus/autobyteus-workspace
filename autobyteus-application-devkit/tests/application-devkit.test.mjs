import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadApplicationDevkitConfig,
  materializeApplicationTemplate,
  packApplicationProject,
  validateApplicationPackage,
} from '../dist/index.js';
import { resolveStandaloneApplicationTarget } from '../dist/standalone/standalone-application-target.js';
import { linkStarterToolchain } from './helpers/starter-toolchain.mjs';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempRoot = path.join(packageRoot, '.tmp-tests');
const cliPath = path.join(packageRoot, 'dist', 'cli.js');
const runCli = (args, cwd) => spawnSync(process.execPath, [cliPath, ...args], { cwd, encoding: 'utf8', timeout: 120_000 });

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
  assert.equal(await fileExists(path.join(target, 'autobyteus-app.config.ts')), true);
  assert.equal(await fileExists(path.join(target, 'autobyteus-app.config.mjs')), false);
  for (const tsconfig of ['tsconfig.json', 'tsconfig.base.json', 'tsconfig.backend.json', 'tsconfig.frontend.json']) {
    assert.equal(await fileExists(path.join(target, tsconfig)), true, tsconfig);
  }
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
  assert.equal(applicationManifest.ui.frontendSdkContractVersion, '7');
  assert.deepEqual(Object.keys(applicationManifest.backend), ['bundleManifest']);
  assert.deepEqual(backendManifest.sdkCompatibility, {
    backendDefinitionContractVersion: '7',
    frontendSdkContractVersion: '7',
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

test('pack and validate accept required extensions, and refuse a wrong declaration naming the field', async () => {
  const target = path.join(await createTempDirectory('required-extensions'), 'sample-app');
  await materializeApplicationTemplate({ targetDirectory: target, applicationId: 'sample-app', applicationName: 'Sample App' });
  await rewriteApplicationManifest(target, { requiredExtensions: ['computer-engine'] });
  const result = await packApplicationProject({ projectRoot: target });
  assert.deepEqual((await validateApplicationPackage(result.packageRoot)).diagnostics, []);
  const manifestPath = path.join(result.packageRoot, 'applications/sample-app/application.json');
  const packed = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  assert.deepEqual(packed.requiredExtensions, ['computer-engine']);

  for (const [requiredExtensions, message] of [
    ['computer-engine', 'requiredExtensions must be an array of extension ids.'],
    [[''], 'requiredExtensions[0] must be an extension id.'],
    [['computer-engine', 'computer-engine'], "requiredExtensions contains duplicate id 'computer-engine'."],
  ]) {
    await fs.writeFile(manifestPath, `${JSON.stringify({ ...packed, requiredExtensions }, null, 2)}\n`);
    const validation = await validateApplicationPackage(result.packageRoot);
    assert.equal(validation.valid, false);
    assert.deepEqual(validation.diagnostics.map(({ path: at, message: said }) => [at, said]), [['requiredExtensions', message]]);
  }

  await rewriteApplicationManifest(target, { requiredExtensions: ['computer-engine', 'computer-engine'] });
  await assert.rejects(packApplicationProject({ projectRoot: target }), /requiredExtensions contains duplicate id 'computer-engine'\./);
});

test('pack and validate accept an application\'s name in other languages, and refuse a wrong declaration naming the language and field', async () => {
  const target = path.join(await createTempDirectory('translations'), 'sample-app');
  await materializeApplicationTemplate({ targetDirectory: target, applicationId: 'sample-app', applicationName: 'Garden Planner' });
  const manifestPath = path.join(target, 'dist/importable-package/applications/sample-app/application.json');
  for (const translations of [{ 'zh-CN': { name: '花园规划', description: '规划你的花圃。' } }, { 'zh-CN': { name: '花园规划' } }, { fr: { name: 'Jardin' } }, null]) {
    await rewriteApplicationManifest(target, { translations });
    const result = await packApplicationProject({ projectRoot: target });
    assert.deepEqual((await validateApplicationPackage(result.packageRoot)).diagnostics, []);
    assert.deepEqual(JSON.parse(await fs.readFile(manifestPath, 'utf8')).translations, translations);
  }

  const packed = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  for (const [translations, message] of [
    [['花园规划'], 'translations must be an object of languages.'],
    [{ 'zh-cn': { name: '花园规划' } }, "translations has the key 'zh-cn': use the language tag 'zh-CN'."],
    [{ zh_CN: { name: '花园规划' } }, "translations has the key 'zh_CN': use a language tag such as 'zh-CN'."],
    [{ '': { name: '花园规划' } }, "translations has the key '': use a language tag such as 'zh-CN'."],
    [{ 'zh-CN': {} }, 'translations.zh-CN must have a name or a description.'],
    [{ 'zh-CN': { nmae: '花园规划' } }, "translations.zh-CN contains unsupported key 'nmae'."],
    [{ 'zh-CN': { name: ' ' } }, 'translations.zh-CN.name must be a non-empty text.'],
    [{ 'zh-CN': { description: 7 } }, 'translations.zh-CN.description must be a non-empty text.'],
  ]) {
    await fs.writeFile(manifestPath, `${JSON.stringify({ ...packed, translations }, null, 2)}\n`);
    const validation = await validateApplicationPackage(path.join(target, 'dist/importable-package'));
    assert.equal(validation.valid, false);
    assert.deepEqual(validation.diagnostics.map(({ code, path: at, message: said }) => [code, at, said]), [['INVALID_MANIFEST', 'translations', message]]);
  }

  await rewriteApplicationManifest(target, { translations: { 'zh-cn': { name: '花园规划' } } });
  await assert.rejects(packApplicationProject({ projectRoot: target }), /translations has the key 'zh-cn': use the language tag 'zh-CN'\./);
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

    // The subscription is listed before a polled folder (macOS) has been read for the first time, and a file written
    // before that read is never reported. So write new files until the watcher reports one from the folder.
    const frontendObserved = () => observedPaths.some((observed) => path.dirname(observed) === alternateFrontend);
    for (let index = 0; index < 10 && !frontendObserved(); index += 1) {
      await fs.writeFile(path.join(alternateFrontend, `changed-${index}.js`), 'export {};\n', 'utf8');
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    assert.ok(frontendObserved(), 'watcher to observe the reconfigured frontend input');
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

// The starter's own config file (`autobyteus-app.config.ts`), rewritten.
const writeDevkitConfig = async (projectRoot, config) => {
  await fs.writeFile(
    path.join(projectRoot, 'autobyteus-app.config.ts'),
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

test('AC-007: the devkit config loads from autobyteus-app.config.ts (runtime imports included) or .mjs, and both is refused', async () => {
  const target = path.join(await createTempDirectory('config-forms'), 'sample-app');
  await materializeApplicationTemplate({ targetDirectory: target, applicationId: 'sample-app', applicationName: 'Sample App' });
  const typescriptConfig = path.join(target, 'autobyteus-app.config.ts');
  // A runtime package import resolves from the project (the bundled config is imported from the project root).
  await fs.writeFile(typescriptConfig, [
    "import type { ApplicationDevkitConfig } from '@autobyteus/application-devkit';",
    "import { APPLICATION_MANIFEST_VERSION } from '@autobyteus/application-sdk-contracts';",
    'const port: number = 41000 + Number(APPLICATION_MANIFEST_VERSION);',
    'export default { dev: { port } } satisfies ApplicationDevkitConfig;',
    '',
  ].join('\n'));

  const fromTypeScript = await loadApplicationDevkitConfig(target);
  assert.equal(fromTypeScript.configPath, typescriptConfig);
  assert.equal(fromTypeScript.config.dev.port, 41005);
  assert.deepEqual((await fs.readdir(target)).filter((name) => name.startsWith('.autobyteus-app.config.')), [], 'the temporary file is removed');

  const moduleConfig = path.join(target, 'autobyteus-app.config.mjs');
  await fs.writeFile(moduleConfig, 'export default { dev: { port: 41999 } };\n');
  await assert.rejects(
    loadApplicationDevkitConfig(target),
    { message: `Both autobyteus-app.config.ts and autobyteus-app.config.mjs are in ${target}. Keep one of them.` },
  );

  await fs.rm(typescriptConfig);
  const fromModule = await loadApplicationDevkitConfig(target);
  assert.equal(fromModule.configPath, moduleConfig);
  assert.equal(fromModule.config.dev.port, 41999);
});

test('AC-004: pack builds without source maps by default; --source-maps and the dev pack inline them', async () => {
  const { packApplicationProjectAtomically } = await import('../dist/development/atomic-application-pack.js');
  const target = path.join(await createTempDirectory('source-maps'), 'sample-app');
  await materializeApplicationTemplate({ targetDirectory: target, applicationId: 'sample-app', applicationName: 'Sample App' });
  await linkStarterToolchain(target);
  const bundles = (root) => ['ui/app.js', 'backend/dist/entry.mjs'].map((bundle) => path.join(root, 'applications/sample-app', bundle));
  const inlineMap = /\/\/# sourceMappingURL=data:application\/json;base64,/;
  const assertMaps = async (root, expected, label) => {
    for (const bundle of bundles(root)) {
      const content = await fs.readFile(bundle, 'utf8');
      assert.equal(inlineMap.test(content), expected, `${label}: ${bundle}`);
    }
    const files = await fs.readdir(root, { recursive: true });
    assert.deepEqual(files.filter((name) => name.endsWith('.map')), [], `${label}: no .map files`);
  };

  await assertMaps((await packApplicationProject({ projectRoot: target })).packageRoot, false, 'packApplicationProject');

  const packed = runCli(['pack'], target);
  assert.equal(packed.status, 0, packed.stdout + packed.stderr);
  await assertMaps(path.join(target, 'dist/importable-package'), false, 'pack');

  const withMaps = runCli(['pack', '--source-maps'], target);
  assert.equal(withMaps.status, 0, withMaps.stdout + withMaps.stderr);
  await assertMaps(path.join(target, 'dist/importable-package'), true, 'pack --source-maps');

  const devRoot = path.join(target, 'dist/dev-package');
  await packApplicationProjectAtomically({ projectRoot: target, packageRoot: devRoot });
  await assertMaps(devRoot, true, 'dev pack');
  const backendMap = (await fs.readFile(bundles(devRoot)[1], 'utf8')).match(/base64,([A-Za-z0-9+/=]+)\s*$/)[1];
  assert.ok(JSON.parse(Buffer.from(backendMap, 'base64').toString('utf8')).sources.some((source) => source.endsWith('src/backend/index.ts')));
});

test('AC-008: the 0.2.0 starter source, unchanged, builds and validates with this devkit (no tsconfig, .mjs config)', async () => {
  const target = path.join(await createTempDirectory('starter-0.2.0'), 'legacy-app');
  await fs.cp(path.join(packageRoot, 'tests/fixtures/starter-0.2.0'), target, { recursive: true });
  // The fixture's one change from the 0.2.0 starter is `ui.frontendSdkContractVersion` "7": the page contract's clean cut
  // (autobyteus-789) asks every app to declare it, whatever its language.
  // A type error the 0.2.0 project never checked: it still builds (UC-007).
  await fs.appendFile(path.join(target, 'src/frontend/app.ts'), '\nconst unchecked: number = "x";\nexport { unchecked };\n');

  const packed = runCli(['pack'], target);
  assert.equal(packed.status, 0, packed.stdout + packed.stderr);
  const validated = runCli(['validate', '--package-root', 'dist/importable-package', '--target', 'package'], target);
  assert.equal(validated.status, 0, validated.stdout + validated.stderr);
  assert.equal((await loadApplicationDevkitConfig(target)).configPath, path.join(target, 'autobyteus-app.config.mjs'));
  assert.equal(await fileExists(path.join(target, '.autobyteus')), false, 'no declarations are written for a project without a tsconfig.json');
});

// The resolver reads nothing from disk: it is given the two facts of the project state it needs (a plain object here).
const targetProjectRoot = path.join(os.tmpdir(), 'abx-standalone-target-project');
const targetState = {
  manifest: { id: 'sample-app' },
  outputPackageRoot: path.join(targetProjectRoot, 'build-output', 'package'),
};
const resolveTarget = (input) => resolveStandaloneApplicationTarget({ projectRoot: targetProjectRoot, state: targetState, ...input });
const DEV_REFUSAL = '--dev cannot be combined with --package-root or --data-dir.';

test('standalone target: start without overrides uses the built package, the standalone data dir and the manifest id', () => {
  const expected = {
    packageRoot: targetState.outputPackageRoot,
    appDataDir: path.join(targetProjectRoot, '.autobyteus', 'standalone-data'),
    localApplicationId: 'sample-app',
  };

  assert.deepEqual(resolveTarget({ mode: 'start' }), expected);
  assert.deepEqual(resolveTarget({ mode: 'start', packageRoot: null, dataDir: null }), expected);
});

test('standalone target: start overrides replace each path on its own and are made absolute against the working directory', () => {
  const packageOverride = path.join(targetProjectRoot, 'custom', 'package');
  const dataOverride = path.join(targetProjectRoot, 'custom', 'data');

  assert.deepEqual(resolveTarget({ mode: 'start', packageRoot: packageOverride, dataDir: dataOverride }), {
    packageRoot: packageOverride,
    appDataDir: dataOverride,
    localApplicationId: 'sample-app',
  });
  assert.equal(resolveTarget({ mode: 'start', packageRoot: packageOverride }).appDataDir, path.join(targetProjectRoot, '.autobyteus', 'standalone-data'));
  assert.equal(resolveTarget({ mode: 'start', dataDir: dataOverride }).packageRoot, targetState.outputPackageRoot);

  const relative = resolveTarget({ mode: 'start', packageRoot: path.join('relative', 'package'), dataDir: path.join('relative', 'data') });
  assert.equal(relative.packageRoot, path.join(process.cwd(), 'relative', 'package'));
  assert.equal(relative.appDataDir, path.join(process.cwd(), 'relative', 'data'));
});

test('standalone target: dev uses its own package and data dir under .autobyteus/dev and the manifest id', () => {
  const expected = {
    packageRoot: path.join(targetProjectRoot, '.autobyteus', 'dev', 'package'),
    appDataDir: path.join(targetProjectRoot, '.autobyteus', 'dev', 'data'),
    localApplicationId: 'sample-app',
  };

  assert.deepEqual(resolveTarget({ mode: 'dev' }), expected);
  assert.deepEqual(resolveTarget({ mode: 'dev', packageRoot: null, dataDir: null }), expected);
});

test('standalone target: dev refuses a package root or a data dir, each alone and together', () => {
  const overrides = {
    'a package root': { packageRoot: path.join(targetProjectRoot, 'custom', 'package') },
    'a data dir': { dataDir: path.join(targetProjectRoot, 'custom', 'data') },
    'both': { packageRoot: path.join(targetProjectRoot, 'custom', 'package'), dataDir: path.join(targetProjectRoot, 'custom', 'data') },
  };

  for (const [name, override] of Object.entries(overrides)) {
    assert.throws(() => resolveTarget({ mode: 'dev', ...override }), { message: DEV_REFUSAL }, name);
  }
});

test('standalone target: the resolved target is frozen in both modes', () => {
  assert.equal(Object.isFrozen(resolveTarget({ mode: 'start' })), true);
  assert.equal(Object.isFrozen(resolveTarget({ mode: 'dev' })), true);
});
