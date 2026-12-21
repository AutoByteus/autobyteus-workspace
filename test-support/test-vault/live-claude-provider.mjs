import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const origin = 'https://api.anthropic.com';

// Used by TS suites and by plain Node browser fixtures. The CLI gets only a throwaway bearer;
// only the test process can read a provider key. The caller owns the temporary directories.
export async function startLiveClaudeProvider({ home, configDir, getKey }) {
  const pass = randomBytes(32).toString('hex');
  const server = createServer(async (req, res) => {
    if (req.headers.authorization !== 'Bearer ' + pass) return res.writeHead(401).end();
    const [path] = req.url.split('?');
    if (!(req.method === 'POST' && (path === '/v1/messages' || path === '/v1/messages/count_tokens'))
        && !(req.method === 'GET' && path === '/v1/models')) return res.writeHead(404).end();

    const abort = new AbortController();
    res.once('close', () => abort.abort());
    try {
      const headers = new Headers();
      for (const name of ['content-type', 'accept', 'anthropic-version', 'anthropic-beta']) {
        if (req.headers[name]) headers.set(name, req.headers[name]);
      }
      headers.set('x-api-key', (await getKey()).revealToTrustedConsumer());
      const response = await fetch(origin + req.url, {
        method: req.method, headers, body: req.method === 'POST' ? req : undefined, duplex: 'half',
        redirect: 'error', signal: abort.signal,
      });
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
  return {
    env: {
      HOME: home, CLAUDE_CONFIG_DIR: configDir,
      ANTHROPIC_BASE_URL: 'http://127.0.0.1:' + server.address().port,
      ANTHROPIC_AUTH_TOKEN: pass,
    },
    stop: () => new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections();
    }),
  };
}
