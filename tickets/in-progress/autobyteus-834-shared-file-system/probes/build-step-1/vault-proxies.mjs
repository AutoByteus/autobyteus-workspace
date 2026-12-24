// Build step 1 proof harness (autobyteus-834, throwaway): the real provider keys stay in this process. The agent programs in a
// test virtual machine get a loopback address (through an SSH reverse tunnel) and a throwaway pass, nothing else.
// Claude Code runs on DeepSeek's Anthropic-compatible endpoint (as AutoByteus runs it on DeepSeek), because the vault's
// Anthropic key had reached its usage limit until 2027-01-01; codex runs on OpenAI.
// Run from the repository root under `env -i` with AUTOBYTEUS_TEST_VAULT set; writes the passes to <dir>/pass.json (0600).
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { testSharedVault } from '../../../../../autobyteus-ts/dist/secrets/test-shared-vault.js';

const [dir] = process.argv.slice(2);
const address = process.env.AUTOBYTEUS_TEST_VAULT;
if (!dir || !address) throw new Error('usage: AUTOBYTEUS_TEST_VAULT=... node vault-proxies.mjs <private-dir>');
await mkdir(dir, { recursive: true, mode: 0o700 });
const vault = testSharedVault(address);

/** A loopback forwarder to one upstream; `attach` puts the real key on the request. */
const proxy = async (secretId, upstream, allowed, attach) => {
  const key = (await vault.resolve(secretId)).value; // fail now if it is missing
  const pass = randomBytes(32).toString('hex');
  const server = createServer(async (req, res) => {
    if (req.headers.authorization !== 'Bearer ' + pass) return res.writeHead(401).end();
    const [path] = req.url.split('?');
    if (!allowed(req.method, path)) return res.writeHead(404).end();
    const abort = new AbortController();
    res.once('close', () => abort.abort());
    try {
      const headers = new Headers();
      for (const name of ['content-type', 'accept', 'anthropic-version', 'anthropic-beta']) if (req.headers[name]) headers.set(name, req.headers[name]);
      attach(headers, key.revealToTrustedConsumer());
      const body = req.method === 'GET' ? undefined : req;
      const response = await fetch(upstream + req.url, { method: req.method, headers, body, duplex: 'half', redirect: 'error', signal: abort.signal });
      const type = response.headers.get('content-type');
      if (type) res.setHeader('content-type', type);
      res.writeHead(response.status);
      if (response.body) await pipeline(Readable.fromWeb(response.body), res);
      else res.end();
    } catch {
      if (res.headersSent) res.destroy();
      else res.writeHead(502).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { server, pass, port: server.address().port };
};

const claude = await proxy('provider.deepseek.api-key', 'https://api.deepseek.com/anthropic',
  (method, path) => method === 'POST' && (path === '/v1/messages' || path === '/v1/messages/count_tokens'),
  (headers, key) => headers.set('x-api-key', key));
const openAi = await proxy('provider.openai.api-key', 'https://api.openai.com',
  (method, path) => path.startsWith('/v1/responses') || (method === 'GET' && path === '/v1/models'),
  (headers, key) => headers.set('authorization', 'Bearer ' + key));

await writeFile(`${dir}/pass.json`, JSON.stringify({ claudePort: claude.port, claudeToken: claude.pass, openAiPort: openAi.port, openAiToken: openAi.pass }), { mode: 0o600 });
console.log(`proxies up: claude ${claude.port}, openai ${openAi.port}`);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { for (const { server } of [claude, openAi]) { server.close(); server.closeAllConnections(); } process.exit(0); });
