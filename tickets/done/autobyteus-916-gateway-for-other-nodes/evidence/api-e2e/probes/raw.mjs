// autobyteus-916 API/E2E: plain HTTPS requests from the Mac to the node in the VM. Request JSON on stdin.
import fs from 'node:fs';
import { rawCalls } from './lib.mjs';

const request = JSON.parse(fs.readFileSync(0, 'utf8'));
request.routes ??= [
  { method: 'GET', path: '/rest/health' },
  { method: 'GET', path: '/rest/mcp-gateway/token' },
  { method: 'GET', path: '/rest/mcp-gateway/addresses' },
  { method: 'GET', path: '/rest/remote-access/network' },
  { method: 'GET', path: '/rest/vault/shared/keyrings' },
  { method: 'POST', path: '/graphql', body: '{"query":"{ __typename }"}' },
];
await rawCalls(request);
process.exit(0);
