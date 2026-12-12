#!/usr/bin/env node
// The packed-package check for the four application SDK packages (RELEASE.md, "Application SDK
// packages (npm)"; AC-001, AC-002). Run it after building the four packages.
//
//   node scripts/application-sdk/verify-packed-packages.mjs [--keep <dir>] [--installed-pnpm-only]
//       Packs the four packages (`pnpm pack`, which resolves `workspace:` ranges), inspects each
//       tarball, then installs them from the tarballs into empty folders with npm and with pnpm,
//       creates a starter with the packed devkit, checks the starter's files (.gitignore, the
//       pnpm build approval) and runs `pnpm install`, `typecheck`, `test`, `build` (pack),
//       `validate --target package` and `release` in it, and checks that a type error fails `build`
//       (autobyteus-810). Publishes nothing. `--keep <dir>` leaves the four tarballs in <dir> (the publish job
//       publishes exactly these files).
//       pnpm runs once with the pnpm that runs this script and once with each newer pnpm line
//       (11 and the latest), installed with npm into the scratch folder, because pnpm 11 and later
//       refuse to install a dependency whose build script is not approved, where pnpm 10 only warns.
//       (Not through corepack: corepack cannot start pnpm 12 and later, which have no `bin/pnpm.cjs`.)
//       `--installed-pnpm-only` skips the newer lines (no network for them).
//   node scripts/application-sdk/verify-packed-packages.mjs --registry
//       The same install and starter steps against the registry, after publishing (AC-011).
//
// The starter is installed in a folder outside the repository: nothing here uses a checkout.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SDK_PACKAGES, defaultRepositoryRoot, readSdkVersions } from './application-sdk-release.mjs';

const CONTRACTS = '@autobyteus/application-sdk-contracts';
const DEVKIT = '@autobyteus/application-devkit';
const SMOKE_APPLICATION_ID = 'smoke-app';
// The starter files npm and pnpm would drop or the install needs; the devkit's `create` writes them.
const STARTER_GITIGNORE_ENTRIES = ['node_modules/', 'dist/', '.autobyteus/'];
// pnpm lines checked besides the pnpm that runs this script (pnpm 10 in the repository).
const NEWER_PNPM_SPECS = ['11', 'latest'];
const DEPENDENCY_SECTIONS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const SERVER_IMPORT = /(?:from|import\s*\(|require\s*\()\s*['"]autobyteus-server-ts['"]/;

const log = (message) => console.log(`[verify-packed] ${message}`);
// A type error the starter's `build` must refuse (autobyteus-810, AC-001).
const TYPE_ERROR_PROBE = "\nconst typeCheckProbe: number = 'not a number';\nvoid typeCheckProbe;\n";

// NODE_ENV=production makes npm and pnpm skip devDependencies (the starter's devkit): the check
// stands for a developer's own install, so it does not inherit the caller's NODE_ENV. A pnpm on
// PATH may be corepack's: it must neither ask before downloading a pnpm nor write a
// `packageManager` pin into a project.
const childEnvironment = () => {
  const environment = { ...process.env };
  delete environment.NODE_ENV;
  environment.COREPACK_ENABLE_DOWNLOAD_PROMPT = '0';
  environment.COREPACK_ENABLE_AUTO_PIN = '0';
  return environment;
};

const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    env: childEnvironment(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} failed (exit ${result.status}) in ${options.cwd ?? process.cwd()}:\n`
      + `${result.stdout ?? ''}${result.stderr ?? ''}`,
    );
  }
  return result.stdout;
};

/** Runs a command that must fail; returns its output. */
const runExpectingFailure = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    env: childEnvironment(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
  if (result.status === 0) {
    throw new Error(`${command} ${args.join(' ')} succeeded in ${options.cwd ?? process.cwd()}; it must fail.`);
  }
  return `${result.stdout ?? ''}${result.stderr ?? ''}`;
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

const allowedTarballEntry = (entry, name) => {
  if (['package/package.json', 'package/LICENSE', 'package/README.md'].includes(entry)) return true;
  if (entry.startsWith('package/dist/')) return true;
  return name === DEVKIT && entry.startsWith('package/templates/');
};

const packPackages = (root, outputDirectory, version) => {
  const tarballs = {};
  for (const { name, directory } of SDK_PACKAGES) {
    const packageRoot = path.join(root, directory);
    if (!fs.existsSync(path.join(packageRoot, 'dist', 'index.js'))) {
      throw new Error(`${name} is not built (${directory}/dist/index.js is missing). Build the four packages first.`);
    }
    const packed = JSON.parse(run('pnpm', ['pack', '--json', '--pack-destination', outputDirectory], { cwd: packageRoot }));
    tarballs[name] = path.resolve(outputDirectory, path.basename(packed.filename));
    if (!tarballs[name].endsWith(`-${version}.tgz`)) {
      throw new Error(`${name}: the packed file ${tarballs[name]} does not carry version ${version}.`);
    }
  }
  return tarballs;
};

// Rejects a tarball that is not what we publish: a `workspace:` range or a server dependency, a
// file outside dist/templates/README/LICENSE, a missing license, a wrong version, or a license
// that differs from the package's source (scripts/check_licensing.py owns which license that is).
const inspectTarball = (name, tarball, version, scratch, sourceLicense) => {
  const problems = [];
  const entries = run('tar', ['-tzf', tarball]).split('\n').map((line) => line.trim()).filter(Boolean);
  for (const entry of entries) {
    if (!allowedTarballEntry(entry, name)) problems.push(`${name}: unexpected file in the tarball: ${entry}`);
  }
  for (const required of ['package/LICENSE', 'package/dist/index.js']) {
    if (!entries.includes(required)) problems.push(`${name}: the tarball has no ${required}.`);
  }
  if (name === DEVKIT) {
    for (const required of [
      'package/dist/cli.js',
      'package/dist/engine/autobyteus-engine-runner.js',
      'package/templates/basic/package.json',
      // npm and pnpm never pack a file named `.gitignore`; the starter keeps it as `gitignore`.
      'package/templates/basic/gitignore',
      'package/templates/basic/pnpm-workspace.yaml',
    ]) {
      if (!entries.includes(required)) problems.push(`${name}: the tarball has no ${required}.`);
    }
  }
  const extractRoot = fs.mkdtempSync(path.join(scratch, 'inspect-'));
  run('tar', ['-xzf', tarball, '-C', extractRoot]);
  const manifest = readJson(path.join(extractRoot, 'package', 'package.json'));
  if (manifest.name !== name) problems.push(`${name}: the packed manifest is named ${manifest.name}.`);
  if (manifest.version !== version) problems.push(`${name}: the packed version is ${manifest.version}, expected ${version}.`);
  if (!sourceLicense || manifest.license !== sourceLicense) {
    problems.push(`${name}: the packed license is ${manifest.license}, the source's is ${sourceLicense}.`);
  }
  if (manifest.publishConfig?.access !== 'public') problems.push(`${name}: publishConfig.access is not public.`);
  for (const section of DEPENDENCY_SECTIONS) {
    for (const [dependency, range] of Object.entries(manifest[section] ?? {})) {
      if (String(range).startsWith('workspace:')) problems.push(`${name}: ${section} ${dependency} is still '${range}'.`);
      if (dependency === 'autobyteus-server-ts') problems.push(`${name}: ${section} depends on autobyteus-server-ts.`);
    }
  }
  const scan = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) scan(file);
      else if (/\.(?:js|mjs|cjs)$/.test(entry.name) && SERVER_IMPORT.test(fs.readFileSync(file, 'utf8'))) {
        problems.push(`${name}: ${path.relative(extractRoot, file)} imports autobyteus-server-ts.`);
      }
    }
  };
  scan(path.join(extractRoot, 'package', 'dist'));
  return problems;
};

// How a project depends on the four packages: tarballs (before publishing; the contracts
// package is overridden so the devkit's own range resolves to the tarball too), or the registry.
const dependencySpecs = (tarballs, version) => Object.fromEntries(SDK_PACKAGES.map(({ name }) => [
  name,
  tarballs ? `file:${tarballs[name]}` : version,
]));

// npm reads the override from package.json. pnpm 11 and later no longer read the `pnpm` field of
// package.json, so a pnpm project carries it in pnpm-workspace.yaml (pnpm 10 reads both).
const withPackedDependencies = (manifest, specs, packageManager, tarballs) => {
  const next = { ...manifest };
  for (const section of ['dependencies', 'devDependencies']) {
    next[section] = { ...(manifest[section] ?? {}) };
    for (const name of Object.keys(next[section])) {
      if (specs[name]) next[section][name] = specs[name];
    }
  }
  if (tarballs && packageManager.name === 'npm') next.overrides = { [CONTRACTS]: specs[CONTRACTS] };
  return next;
};

// Adds the contracts override to the project's pnpm-workspace.yaml, keeping what is already in it
// (the starter ships the build approval there). A JSON string is a valid YAML string.
const addPnpmOverride = (folder, specs) => {
  const file = path.join(folder, 'pnpm-workspace.yaml');
  const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const separator = existing === '' || existing.endsWith('\n') ? '' : '\n';
  fs.writeFileSync(file, `${existing}${separator}overrides:\n  ${JSON.stringify(CONTRACTS)}: ${JSON.stringify(specs[CONTRACTS])}\n`);
};

// One run of the starter's install: a package manager and how to start it. `name` picks the
// command's flags and where the override lives; `label` names the run in the output.
const NPM = { name: 'npm', label: 'npm', command: 'npm', prefix: [] };

// A newer pnpm line, installed with npm into its own scratch folder and started from there (run
// directly, not through `npm exec`, whose `npm_config_*` variables pnpm would read as its own settings).
const installPnpm = (spec, scratch) => {
  const prefix = fs.mkdtempSync(path.join(scratch, 'pnpm-'));
  try {
    run('npm', ['install', '--prefix', prefix, '--no-save', '--no-audit', '--no-fund', `pnpm@${spec}`], { cwd: prefix });
  } catch (error) {
    throw new Error(`Could not install pnpm@${spec} with npm (no network? pass --installed-pnpm-only):\n${error.message}`);
  }
  return path.join(prefix, 'node_modules', '.bin', process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm');
};

// The pnpm runs: the pnpm that runs this script, then each newer line, skipping a line that
// resolves to the version already listed.
const resolvePnpmRuns = ({ scratch, installedOnly }) => {
  const installedVersion = run('pnpm', ['--version'], { cwd: scratch }).trim();
  const runs = [{ name: 'pnpm', label: `pnpm ${installedVersion}`, command: 'pnpm', prefix: [], version: installedVersion }];
  if (installedOnly) return runs;
  for (const spec of NEWER_PNPM_SPECS) {
    const command = installPnpm(spec, scratch);
    const version = run(command, ['--version'], { cwd: scratch }).trim();
    if (!runs.some((entry) => entry.version === version)) {
      runs.push({ name: 'pnpm', label: `pnpm ${version}`, command, prefix: [], version });
    }
  }
  return runs;
};

const checkStarterFiles = (project, label) => {
  const problems = [];
  const gitignoreFile = path.join(project, '.gitignore');
  if (!fs.existsSync(gitignoreFile)) {
    problems.push(`${label}: the starter has no .gitignore.`);
  } else {
    const entries = fs.readFileSync(gitignoreFile, 'utf8').split('\n').map((line) => line.trim()).filter(Boolean);
    for (const entry of STARTER_GITIGNORE_ENTRIES) {
      if (!entries.includes(entry)) problems.push(`${label}: the starter's .gitignore does not list ${entry}.`);
    }
  }
  if (fs.existsSync(path.join(project, 'gitignore'))) problems.push(`${label}: the starter has a stray 'gitignore' file.`);
  const workspaceFile = path.join(project, 'pnpm-workspace.yaml');
  if (!fs.existsSync(workspaceFile)) {
    problems.push(`${label}: the starter has no pnpm-workspace.yaml (pnpm 11 and later need the esbuild build approval).`);
  } else if (!/^allowBuilds:\n(?:[ \t]+.*\n)*?[ \t]+esbuild: true$/m.test(fs.readFileSync(workspaceFile, 'utf8'))) {
    problems.push(`${label}: the starter's pnpm-workspace.yaml does not approve esbuild's build script (allowBuilds).`);
  }
  return problems;
};

const installAndBuildStarter = ({ packageManager, scratch, tarballs, version }) => {
  const { label } = packageManager;
  const runPackageManager = (args, options) => run(packageManager.command, [...packageManager.prefix, ...args], options);
  const specs = dependencySpecs(tarballs, version);
  const folder = fs.mkdtempSync(path.join(scratch, `${label.replace(/[^A-Za-z0-9.]+/g, '-')}-`));
  const tools = path.join(folder, 'tools');
  fs.mkdirSync(tools);
  writeJson(path.join(tools, 'package.json'), withPackedDependencies(
    { name: 'smoke-tools', version: '0.0.0', private: true, dependencies: { [DEVKIT]: specs[DEVKIT] } },
    specs,
    packageManager,
    tarballs,
  ));
  if (packageManager.name === 'pnpm') {
    // The folder stands for `pnpm dlx`, which does not check build scripts; only the starter is
    // the user's own project, and it must carry its approval itself.
    fs.writeFileSync(path.join(tools, 'pnpm-workspace.yaml'), 'allowBuilds:\n  esbuild: true\n');
    if (tarballs) addPnpmOverride(tools, specs);
  }
  log(`${label}: installing the devkit into an empty folder`);
  runPackageManager(['install'], { cwd: tools });

  const project = path.join(folder, SMOKE_APPLICATION_ID);
  log(`${label}: create a starter with the installed devkit`);
  run(process.execPath, [
    path.join(tools, 'node_modules', '@autobyteus', 'application-devkit', 'dist', 'cli.js'),
    'create', project, '--id', SMOKE_APPLICATION_ID, '--name', 'SmokeApp',
  ], { cwd: folder });
  const problems = checkStarterFiles(project, label);
  const starterManifestFile = path.join(project, 'package.json');
  const starterManifest = readJson(starterManifestFile);
  if (tarballs) {
    writeJson(starterManifestFile, withPackedDependencies(starterManifest, specs, packageManager, tarballs));
    if (packageManager.name === 'pnpm') addPnpmOverride(project, specs);
  } else {
    for (const [name, range] of Object.entries({ ...starterManifest.dependencies, ...starterManifest.devDependencies })) {
      if (specs[name] && range !== `^${version}`) {
        throw new Error(`The starter pins ${name} to '${range}', expected '^${version}'.`);
      }
    }
  }
  log(`${label}: installing the starter`);
  runPackageManager(['install'], { cwd: project });

  // The starter depends on three of the packages directly; the contracts package is the devkit's
  // and the SDKs' own dependency, so it sits next to the devkit (flat for npm, in the store for pnpm).
  const devkitFolder = fs.realpathSync(path.join(project, 'node_modules', '@autobyteus', 'application-devkit'));
  for (const { name } of SDK_PACKAGES) {
    const installed = name === CONTRACTS
      ? path.join(path.dirname(devkitFolder), 'application-sdk-contracts', 'package.json')
      : path.join(project, 'node_modules', ...name.split('/'), 'package.json');
    if (!fs.existsSync(installed)) problems.push(`${label}: ${name} is not installed for the starter.`);
    else if (readJson(installed).version !== version) problems.push(`${label}: ${name} is not at ${version} in the starter.`);
  }
  log(`${label}: typecheck and test`);
  runPackageManager(['run', 'typecheck'], { cwd: project });
  runPackageManager(['run', 'test'], { cwd: project });
  log(`${label}: a type error fails build`);
  const page = path.join(project, 'src', 'frontend', 'app.ts');
  const pageSource = fs.readFileSync(page, 'utf8');
  fs.writeFileSync(page, `${pageSource}${TYPE_ERROR_PROBE}`);
  try {
    const output = runExpectingFailure(packageManager.command, [...packageManager.prefix, 'run', 'build'], { cwd: project });
    if (!/src[\\/]frontend[\\/]app\.ts\(\d+,\d+\): error TS2322/.test(output)) {
      problems.push(`${label}: build failed on the type error without naming it:\n${output}`);
    }
  } finally {
    fs.writeFileSync(page, pageSource);
  }
  log(`${label}: pack (no AutoByteus installation)`);
  runPackageManager(['run', 'build'], { cwd: project });
  const manifestFile = path.join(project, 'dist', 'importable-package', 'applications', SMOKE_APPLICATION_ID, 'application.json');
  if (!fs.existsSync(manifestFile)) problems.push(`${label}: pack did not produce ${manifestFile}.`);
  log(`${label}: validate --target package (no AutoByteus installation)`);
  const exec = packageManager.name === 'pnpm' ? ['exec'] : ['exec', '--no-install', '--'];
  runPackageManager([...exec, 'autobyteus-app', 'validate', '--package-root', 'dist/importable-package', '--target', 'package'], {
    cwd: project,
  });
  log(`${label}: release`);
  runPackageManager(['run', 'release'], { cwd: project });
  const releaseFile = path.join(project, 'dist', `${SMOKE_APPLICATION_ID}-${starterManifest.version}.tar.gz`);
  if (!fs.existsSync(releaseFile)) problems.push(`${label}: release did not write ${releaseFile}.`);
  return problems;
};

const parseArguments = (argv) => {
  const options = { keep: null, registry: false, installedPnpmOnly: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--registry') options.registry = true;
    else if (argv[index] === '--installed-pnpm-only') options.installedPnpmOnly = true;
    else if (argv[index] === '--keep' && argv[index + 1]) options.keep = path.resolve(argv[++index]);
    else throw new Error('Usage: verify-packed-packages.mjs [--keep <dir>] [--installed-pnpm-only] | --registry');
  }
  if (options.registry && options.keep) throw new Error('--registry and --keep do not combine.');
  return options;
};

const main = () => {
  const options = parseArguments(process.argv.slice(2));
  const root = defaultRepositoryRoot;
  const versions = new Set(readSdkVersions(root).map((entry) => entry.version));
  if (versions.size !== 1) throw new Error('The four packages must share one version (run application-sdk:verify).');
  const [version] = versions;
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'abx-verify-packed-'));
  const problems = [];
  try {
    let tarballs = null;
    if (!options.registry) {
      const tarballDirectory = options.keep ?? path.join(scratch, 'tarballs');
      fs.mkdirSync(tarballDirectory, { recursive: true });
      log(`packing the four packages at ${version}`);
      tarballs = packPackages(root, tarballDirectory, version);
      for (const { name, directory } of SDK_PACKAGES) {
        const sourceLicense = readJson(path.join(root, directory, 'package.json')).license;
        problems.push(...inspectTarball(name, tarballs[name], version, scratch, sourceLicense));
      }
    }
    if (problems.length === 0) {
      const packageManagers = [NPM, ...resolvePnpmRuns({ scratch, installedOnly: options.installedPnpmOnly })];
      for (const packageManager of packageManagers) {
        problems.push(...installAndBuildStarter({ packageManager, scratch, tarballs, version }));
      }
    }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(`verify-packed: ${problem}`);
    return 1;
  }
  log(options.registry
    ? `the registry packages at ${version} install, create a starter, typecheck, test, pack, validate and release`
    : `the packed packages at ${version} install, create a starter, typecheck, test, pack, validate and release`);
  return 0;
};

try {
  process.exitCode = main();
} catch (error) {
  console.error(`verify-packed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
