// autobyteus-916 API/E2E (AC-005): "another computer answers at this address". A TLS server with its own certificate on
// the desktop node's port (the node is stopped). It reports every TLS handshake and every byte a client sends after it.
// Usage: node other-computer.mjs <port> <private folder for the key and certificate>
import { execFileSync } from 'node:child_process';
import { createHash, X509Certificate } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';

const [port, folder] = process.argv.slice(2);
const key = path.join(folder, 'other.key');
const cert = path.join(folder, 'other.crt');
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=another-computer', '-keyout', key, '-out', cert], { stdio: 'ignore' });
const pem = fs.readFileSync(cert);
console.log(`own certificate fingerprint ${createHash('sha256').update(new X509Certificate(pem).raw).digest('base64url')}`);

let connections = 0;
let handshakes = 0;
let applicationBytes = 0;
const report = () => console.log(`totals: tcp connections=${connections} tls handshakes=${handshakes} bytes received after a handshake=${applicationBytes}`);
const server = tls.createServer({ key: fs.readFileSync(key), cert: pem }, (socket) => {
  handshakes += 1;
  const from = socket.remoteAddress;
  console.log(`${new Date().toISOString()} handshake with ${from}`);
  socket.on('data', (chunk) => { applicationBytes += chunk.length; console.log(`${new Date().toISOString()} received ${chunk.length} bytes from ${from}`); });
  socket.on('error', (error) => console.log(`socket error from ${from}: ${error.code ?? error.message}`));
  socket.on('close', () => { console.log(`${new Date().toISOString()} closed by ${from}`); report(); });
});
server.on('connection', (socket) => { connections += 1; console.log(`${new Date().toISOString()} connection from ${socket.remoteAddress}`); });
server.on('tlsClientError', (error) => console.log(`tls client error: ${error.code ?? error.message}`));
server.listen(Number(port), '0.0.0.0', () => console.log(`listening on 0.0.0.0:${port}`));
process.on('SIGTERM', () => { report(); process.exit(0); });
