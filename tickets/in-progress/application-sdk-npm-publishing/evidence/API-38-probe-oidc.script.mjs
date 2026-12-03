// Probe-only stand-in for GitHub's OIDC token endpoint (ACTIONS_ID_TOKEN_REQUEST_URL): records each request and answers 500,
// so npm and sigstore stop here and never reach Fulcio or Rekor. usage: node probe-oidc.mjs <port> <log file> <expected bearer>
import http from 'node:http';
import fs from 'node:fs';
const [port, logFile, expected] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const entry = { method: req.method, path: url.pathname, audience: url.searchParams.get('audience'), bearerMatchesRequestToken: req.headers.authorization === `Bearer ${expected}` };
  fs.appendFileSync(logFile, JSON.stringify(entry) + '\n');
  res.writeHead(500, { 'content-type': 'application/json' }); res.end('{"message":"stand-in: no token issued"}');
}).listen(port, '127.0.0.1');
