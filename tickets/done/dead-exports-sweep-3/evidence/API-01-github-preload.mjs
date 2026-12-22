// API-01 | c7bf5cc295 | 2026-12-22 | script as run (from /tmp/api150, with its own paths); run by API-01-run.sh; results in API-01-results.log
// Controlled GitHub for the built server under test: only github hosts are answered, from a control file; all else is real fetch.
import { readFileSync } from 'node:fs';
const control = process.env.API150_GITHUB_CONTROL;
const realFetch = globalThis.fetch;
const pkt = (p) => `${(Buffer.byteLength(p) + 4).toString(16).padStart(4, '0')}${p}`;
globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!/^https:\/\/(api\.github\.com|codeload\.github\.com|github\.com)\//.test(url)) return realFetch(input, init);
  const { repos } = JSON.parse(readFileSync(control, 'utf8'));
  let m = /^https:\/\/github\.com\/api150-org\/([^/]+)\.git\/git-upload-pack$/.exec(url);
  if (m && repos[m[1]]) return new Response(`${pkt(`${repos[m[1]].revision} HEAD symref-target:refs/heads/main\n`)}0000`, { status: 200, headers: { 'content-type': 'application/x-git-upload-pack-result' } });
  m = /^https:\/\/api\.github\.com\/repos\/api150-org\/([^/]+)$/.exec(url);
  if (m && repos[m[1]]) return Response.json({ owner: { login: 'api150-org' }, name: m[1], private: false, default_branch: 'main' });
  m = /^https:\/\/api\.github\.com\/repos\/api150-org\/([^/]+)\/branches\/main$/.exec(url);
  if (m && repos[m[1]]) return Response.json({ commit: { sha: repos[m[1]].revision } });
  m = /^https:\/\/codeload\.github\.com\/api150-org\/([^/]+)\/tar\.gz\/([^/]+)$/.exec(url);
  if (m && repos[m[1]]?.archives[m[2]]) return new Response(readFileSync(repos[m[1]].archives[m[2]]));
  console.error(`API150_UNEXPECTED_GITHUB ${url}`);
  return new Response('not found', { status: 404 });
};
console.error('API150_PRELOAD_ACTIVE');
