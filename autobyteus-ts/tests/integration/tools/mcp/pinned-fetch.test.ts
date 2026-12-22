/**
 * The checked `fetch` for an address that names a node's certificate (autobyteus-916 AC-005, AC-006), against real TLS
 * servers on loopback: the named certificate is accepted, any other receives no request and no token. Needs `openssl`.
 * Command: pnpm -C autobyteus-ts exec vitest run tests/integration/tools/mcp/pinned-fetch.test.ts
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { OtherNodeAnsweredError, pinnedFetchFor, type PinnedFetch } from '../../../../src/tools/mcp/server/pinned-fetch.js';
import { startTlsFront, testCertificate, type TestCertificate, type TlsFront } from './tls-front.js';

const TOKEN = 'test-dummy-token';
const send = (pinned: PinnedFetch, url: string) =>
  pinned.fetch(url, { method: 'POST', headers: new Headers({ authorization: `Bearer ${TOKEN}` }), body: 'request-body' });

describe('pinned fetch', () => {
  let node: TestCertificate;
  let other: TestCertificate;
  let upstream: http.Server | null = null;
  let front: TlsFront | null = null;
  let pinned: PinnedFetch | null = null;
  let requests: string[] = [];

  beforeAll(() => {
    node = testCertificate();
    other = testCertificate();
  });

  afterEach(async () => {
    await pinned?.close();
    pinned = null;
    await front?.close();
    front = null;
    upstream?.closeAllConnections();
    upstream?.close();
    upstream = null;
  });

  const start = async (certificate: TestCertificate): Promise<string> => {
    requests = [];
    upstream = http.createServer((req, res) => {
      requests.push(`${req.method} ${req.url} ${req.headers.authorization}`);
      req.resume();
      req.on('end', () => res.end('answered'));
    });
    await new Promise<void>((resolve) => upstream!.listen(0, '127.0.0.1', () => resolve()));
    front = await startTlsFront((upstream.address() as AddressInfo).port, certificate);
    return `${front.origin}/mcp/gateway`;
  };

  it('sends requests, the token included, to the certificate the address names', async () => {
    const url = await start(node);
    pinned = pinnedFetchFor(`${url}#cert-sha256=${node.fingerprint}`)!;

    await expect((await send(pinned, url)).text()).resolves.toBe('answered');
    await expect((await send(pinned, url)).text()).resolves.toBe('answered');

    expect(requests).toEqual([`POST /mcp/gateway Bearer ${TOKEN}`, `POST /mcp/gateway Bearer ${TOKEN}`]);
    // HTTP never sends the part after `#`.
    expect(front!.received()).not.toContain(node.fingerprint);
  });

  it('sends nothing to another certificate and says why', async () => {
    const url = await start(other);
    pinned = pinnedFetchFor(`${url}#cert-sha256=${node.fingerprint}`)!;

    const error = await send(pinned, url).then(() => null, (caught: unknown) => caught);

    expect(error).toBeInstanceOf(OtherNodeAnsweredError);
    expect((error as Error).message).toBe(
      "Another computer answered at this address. Copy the address again from the node's MCP Gateway page.");
    expect((error as Error).message).not.toContain(TOKEN);
    expect(front!.received()).toBe('');
    expect(requests).toEqual([]);
  });

  it('checks a new connection when another computer has taken the address over', async () => {
    const url = await start(node);
    pinned = pinnedFetchFor(`${url}#cert-sha256=${node.fingerprint}`)!;
    await (await send(pinned, url)).text();
    const before = front!.received();

    front!.takeOver(other);

    await expect.poll(async () => send(pinned!, url).then(() => 'answered', (caught: Error) => caught.name))
      .toBe('OtherNodeAnsweredError');
    expect(front!.received()).toBe(before);
    expect(requests).toHaveLength(1);
  });

  it('is not used for an address that names no certificate', () => {
    expect(pinnedFetchFor('https://example.com/mcp')).toBeNull();
    expect(pinnedFetchFor('http://127.0.0.1:29695/mcp/gateway')).toBeNull();
  });

  it('refuses a malformed part, and the part on http, before connecting', () => {
    expect(() => pinnedFetchFor('https://192.168.2.158:29695/mcp/gateway#cert-sha256=short')).toThrow(/not complete/);
    expect(() => pinnedFetchFor(`http://192.168.2.158:29695/mcp/gateway#cert-sha256=${'a'.repeat(43)}`))
      .toThrow(/must use https/);
  });
});
