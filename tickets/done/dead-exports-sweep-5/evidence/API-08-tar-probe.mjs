// Case: API-08
// Command: ./run-probe.sh tar-probe.mjs tar   (head and base side by side, outputs compared after line 1)
// Commit: 272d0f9ca7 (built dist); base = f32d3d37a1 src compiled into a copy of dist, bind-mounted over dist
// Environment: Linux aarch64, Node v22.23.5, uid 0, env -i with scratch HOME and TMPDIR under /var/tmp/api159
// Date: 2026-12-29T23:10Z (file written)
// autobyteus-159 API-08: which extraction commands the built GitHub installer runs, with which arguments, and what a
// caller gets back. process.platform is set to win32 (or linux); `tar.exe` and `tar` on PATH are scripts that log the
// call and hand it to the real tar, or fail, or are absent. Not a Windows run: command choice and order only.
// Usage: env -i ... node tar-probe.mjs <head|base> tar   (base: the base dist bind-mounted)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';

const [side, part] = process.argv.slice(2);
const S = '/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5/autobyteus-server-ts';
const root = `${S}/tests/.tmp/api159-tar-${side}-${part}`;
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(root, { recursive: true });
const realTar = ['/usr/bin/tar', '/bin/tar'].find((f) => fs.existsSync(f));

const normalize = (text) => text
  .split(root).join('<root>')
  .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[A-Za-z0-9]{6}/g, 'UUID-RANDOM');
const emit = (label, value) => console.log(normalize(JSON.stringify({ label, value })));

const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const archiveOf = (revision) => {
  const dir = `${root}/src-${revision}/p159-repo-${revision}`;
  write(`${dir}/agents/p159-a/agent.md`, `---\nname: P159 A\ndescription: d\n---\n\n${revision}\n`);
  write(`${dir}/agents/p159-a/agent-config.json`, '{"toolNames":[]}');
  const file = `${root}/${revision}.tar.gz`;
  execFileSync(realTar, ['-czf', file, '-C', `${root}/src-${revision}`, '.']);
  return file;
};
const archives = { one: archiveOf('one'), two: archiveOf('two') };

const { GitHubAgentPackageInstaller } = await import(`${S}/dist/agent-packages/installers/github-agent-package-installer.js`);
const installerModule = await import(`${S}/dist/agent-packages/installers/github-agent-package-installer.js`);
emit('which code', { hasRemovedExport: 'buildTarExtractionCommandSpecs' in installerModule });
// Load Node's recursive remove before the platform is changed, so it keeps its Linux behaviour.
await fsPromises.rm(`${root}/nothing`, { recursive: true, force: true });

const bin = `${root}/bin`;
const calls = `${root}/calls.log`;
const tool = (name, behaviour) => {
  if (behaviour === 'absent') return;
  write(`${bin}/${name}`, `#!/bin/sh\necho "${name} $*" >> ${calls}\n${behaviour === 'fails' ? 'exit 2' : `PATH=/usr/bin:/bin exec ${realTar} "$@"`}\n`);
  fs.chmodSync(`${bin}/${name}`, 0o755);
};
const setups = {
  'both present': ['works', 'works'],
  'tar.exe absent': ['absent', 'works'],
  'tar.exe fails': ['fails', 'works'],
  'tar.exe absent, tar fails': ['absent', 'fails'],
  'both absent': ['absent', 'absent'],
};
const source = { owner: 'p159-owner', repo: 'p159-repo', canonicalUrl: 'https://github.com/p159-owner/p159-repo', installKey: 'p159-owner__p159-repo' };
const metadata = (revision) => ({ owner: source.owner, repo: source.repo, canonicalUrl: source.canonicalUrl, defaultBranch: 'main', latestRevision: revision });
const installer = (appData) => new GitHubAgentPackageInstaller({
  config: { getAppDataDir: () => appData },
  githubClient: {
    fetchRepositoryRevisionMetadata: async () => metadata('one'),
    downloadArchive: async (_owner, _repo, revision, target) => { fs.copyFileSync(archives[revision], target); },
  },
});
const contents = (dir) => {
  const out = [];
  const walk = (current) => {
    if (!fs.existsSync(current)) return;
    for (const e of fs.readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = `${current}/${e.name}`;
      if (e.isDirectory()) walk(full);
      else out.push(`${path.relative(dir, full)}${e.name === 'agent.md' ? ` = ${fs.readFileSync(full, 'utf8').trim().split('\n').at(-1)}` : ''}`);
    }
  };
  walk(dir);
  return out;
};
const operations = {
  install: async (appData) => installer(appData).installPackage(source),
  'replace and commit': async (appData, installDir) => {
    const replacement = await installer(appData).stagePackageReplacement(source, metadata('two'), installDir);
    await replacement.commit();
    return { rootPath: replacement.rootPath, managedInstallPath: replacement.managedInstallPath, canonicalSourceUrl: replacement.canonicalSourceUrl };
  },
  'replace and roll back': async (appData, installDir) => {
    const replacement = await installer(appData).stagePackageReplacement(source, metadata('two'), installDir);
    const during = contents(installDir);
    await replacement.rollback();
    return { during };
  },
  'download a revision': async (appData) => {
    const extracted = await installer(appData).downloadRevision(source, 'two', `${appData}/download-target`);
    return { extracted, files: contents(extracted) };
  },
};

const originalPlatform = process.platform;
const originalPath = process.env.PATH;
let number = 0;
for (const platform of ['win32', 'linux']) {
  for (const [setup, [exe, plain]] of Object.entries(setups)) {
    for (const [operation, run] of Object.entries(operations)) {
      number += 1;
      const appData = `${root}/case-${number}`;
      const installDir = `${appData}/agent-packages/github/${source.installKey}`;
      // A replacement needs an installed package.
      if (operation.startsWith('replace')) write(`${installDir}/agents/p159-a/agent.md`, 'previous install\n');
      fs.rmSync(bin, { recursive: true, force: true }); fs.mkdirSync(bin);
      fs.rmSync(calls, { force: true });
      tool('tar.exe', exe); tool('tar', plain);
      Object.defineProperty(process, 'platform', { value: platform, configurable: true });
      process.env.PATH = bin;
      let outcome;
      try { outcome = { resolved: await run(appData, installDir) }; }
      catch (error) { outcome = { rejected: error.message, code: error.code ?? null }; }
      finally {
        process.env.PATH = originalPath;
        Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
      }
      const staging = `${appData}/agent-packages/.staging`;
      emit(`${platform} | ${setup} | ${operation}`, {
        calls: fs.existsSync(calls) ? fs.readFileSync(calls, 'utf8').trim().split('\n') : [],
        outcome,
        installed: contents(installDir),
        stagingLeft: fs.existsSync(staging) ? fs.readdirSync(staging) : [],
      });
    }
  }
}
fs.rmSync(root, { recursive: true, force: true });
emit('done', true);
