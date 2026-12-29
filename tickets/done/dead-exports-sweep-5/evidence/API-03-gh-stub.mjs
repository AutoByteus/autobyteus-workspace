// Case: API-03
// Command: loaded with NODE_OPTIONS=--import by the probe
// Commit: 272d0f9ca7
// Environment: Linux aarch64, Node v22.23.5, uid 0, env -i with scratch HOME and TMPDIR under /var/tmp/api159
// Date: 2026-12-29T23:10Z (file written)
// Preload for the built server: answers GitHub's three hosts from a state file, passes every other request through.
// API159_GH_STATE = { log, repos: { "<owner>/<repo>": { head, revisions: { <sha>: <fixture dir> | "BROKEN" } } } }
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const stateFile = process.env.API159_GH_STATE;
const real = globalThis.fetch;
const pkt = (s) => `${(Buffer.byteLength(s) + 4).toString(16).padStart(4, '0')}${s}`;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
if (stateFile) globalThis.fetch = async (resource, init) => {
  const url = new URL(typeof resource === 'string' ? resource : resource instanceof URL ? resource.href : resource.url);
  if (!['github.com', 'api.github.com', 'codeload.github.com'].includes(url.hostname)) return real(resource, init);
  const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  fs.appendFileSync(state.log, `${init?.method ?? 'GET'} ${url.hostname}${url.pathname}\n`);
  const parts = url.pathname.split('/').filter(Boolean);
  const [owner, name] = url.hostname === 'api.github.com' ? [parts[1], parts[2]] : [parts[0], parts[1]?.replace(/\.git$/, '')];
  const key = Object.keys(state.repos).find((k) => k.toLowerCase() === `${owner}/${name}`.toLowerCase());
  if (!key) return json({ message: 'Not Found' }, 404);
  const repo = state.repos[key];
  if (url.hostname === 'github.com') {
    return new Response(`${pkt(`${repo.head} HEAD symref-target:refs/heads/main\n`)}0000`, { status: 200, headers: { 'content-type': 'application/x-git-upload-pack-result' } });
  }
  if (url.hostname === 'codeload.github.com') {
    const revision = parts[3];
    const fixture = repo.revisions[revision];
    if (!fixture) return json({ message: 'Not Found' }, 404);
    if (fixture === 'BROKEN') return new Response(new Uint8Array(Buffer.from('1f8b0800000000000003deadbeef', 'hex')));
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'api159-archive-'));
    const top = `${name}-${revision}`;
    fs.cpSync(fixture, path.join(work, top), { recursive: true });
    execFileSync('tar', ['-czf', path.join(work, 'a.tar.gz'), '-C', work, top]);
    const bytes = fs.readFileSync(path.join(work, 'a.tar.gz'));
    fs.rmSync(work, { recursive: true, force: true });
    return new Response(new Uint8Array(bytes));
  }
  if (parts[3] === 'branches') return json({ commit: { sha: repo.head } });
  return json({ default_branch: 'main', html_url: `https://github.com/${key}`, private: false, name: key.split('/')[1], owner: { login: key.split('/')[0] } });
};
