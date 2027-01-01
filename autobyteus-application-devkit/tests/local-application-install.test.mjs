import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { NODE_LOCAL_CONTROL_SOCKET } from '@autobyteus/application-sdk-contracts';
import { installInLocalAutoByteus } from '../dist/local-autobyteus/local-application-install.js';
import { copyPlainProject } from './helpers/plain-project.mjs';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
const localNode = async (t) => {
  const dataFolder = await fs.mkdtemp('/tmp/ab-local-');
  const location = path.join(dataFolder, NODE_LOCAL_CONTROL_SOCKET);
  await fs.mkdir(path.dirname(location));
  const requests = [];
  const replies = [];
  const server = net.createServer((socket) => {
    socket.once('data', (request) => {
      requests.push(request.toString());
      const reply = replies.shift();
      socket.end(reply ? JSON.stringify(reply) + '\n' : '');
    });
  });
  await new Promise((resolve) => server.listen(location, resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(dataFolder, { recursive: true, force: true });
  });
  return { dataFolder, requests, replies };
};

test('Windows refuses terminal install and explains how to install the release file', async () => {
  const platform = Object.getOwnPropertyDescriptor(process, 'platform');
  try {
    Object.defineProperty(process, 'platform', { value: 'win32' });
    await assert.rejects(
      installInLocalAutoByteus({ packageRoot: 'example', dataFolder: 'test-data' }),
      /Windows.*autobyteus-app release.*Applications page/,
    );
  } finally {
    Object.defineProperty(process, 'platform', platform);
  }
});

test('local control: one absolute folder; distinct refusals including an older node', { skip: process.platform === 'win32' }, async (t) => {
  const { dataFolder, requests, replies } = await localNode(t);
  const packageRoot = path.join(dataFolder, 'folder "A"');
  const install = () => installInLocalAutoByteus({ packageRoot, dataFolder });
  for (const [reply, message] of [
    [{ error: 'STARTING' }, /still starting/], [{ error: 'UNKNOWN_REQUEST' }, /Update AutoByteus/],
    [{ error: 'REFUSED', message: 'Unknown folder' }, /Unknown folder/], [null, /did not answer/],
  ]) {
    replies.push(reply);
    await assert.rejects(install(), message);
    assert.equal(requests.pop(), 'application-install ' + JSON.stringify({ folder: packageRoot }) + '\n');
  }
  await assert.rejects(installInLocalAutoByteus({ packageRoot, dataFolder: packageRoot }), /not running/);
});

test('install fails on a problem; dev:studio keeps watching and sends only finished builds',
  { skip: process.platform === 'win32' }, async (t) => {
    const { dataFolder, requests, replies } = await localNode(t);
    const project = await fs.mkdtemp(path.join(path.dirname(cli), '../.install-'));
    t.after(() => fs.rm(project, { recursive: true, force: true }));
    await copyPlainProject({ targetDirectory: project, applicationId: 'demo', applicationName: 'Demo' });
    await fs.rm(path.join(project, 'tsconfig.json'));
    const launch = (...args) => {
      const child = spawn(process.execPath, [cli, ...args, '--autobyteus-data', dataFolder], {
        cwd: project, env: { ...process.env, HOME: dataFolder },
      });
      let output = '';
      for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk; });
      const closed = new Promise((resolve) => child.once('close', resolve));
      t.after(() => { if (child.exitCode === null) child.kill(); });
      return { child, closed, output: () => output };
    };
    const wait = async (run, text) => {
      for (let i = 0; i < 200 && !run.output().includes(text); i++) await new Promise((resolve) => setTimeout(resolve, 50));
      assert.ok(run.output().includes(text), run.output());
    };
    const old = launch('dev', '--host', 'studio', '--studio-url', 'http://example.invalid');
    assert.equal(await old.closed, 1);
    assert.match(old.output(), /--studio-url is gone/);
    replies.push({ state: 'installed', problem: null }, { state: 'reloaded', problem: 'Bad tool' },
      { state: 'reloaded', problem: 'Bad tool' }, { state: 'reloaded', problem: null });
    const first = launch('install');
    assert.equal(await first.closed, 0, first.output());
    assert.match(first.output(), /Installed "Demo".*Applications page/);
    const bad = launch('install');
    assert.equal(await bad.closed, 1);
    assert.match(bad.output(), /cannot use it: Bad tool/);
    const dev = launch('dev', '--host', 'studio');
    await wait(dev, 'Bad tool');
    await wait(dev, 'Watching');
    const page = path.join(project, 'src/frontend/app.ts');
    const source = await fs.readFile(page);
    await fs.writeFile(page, 'const = ;');
    await wait(dev, 'rebuild failed');
    assert.equal(requests.length, 3);
    await fs.writeFile(page, source);
    await wait(dev, 'Reloaded "Demo"');
    dev.child.kill('SIGINT');
    assert.equal(await dev.closed, 0);
  });
