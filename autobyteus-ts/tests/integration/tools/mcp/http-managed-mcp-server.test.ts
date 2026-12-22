/**
 * HttpManagedMcpServer against the tiny real MCP test server, over streamable HTTP on a free port.
 *
 * Purpose: with the token, listing and calling work and the server saw `Authorization: Bearer <token>` on
 * every request (autobyteus-179); without the token, or with a wrong one, connecting fails with the server's
 * auth error. Implementations: Python via `uv` (skipped with the reason when `uv` cannot prepare it) and
 * Node (always). See `mcp-test-server-launcher.ts`.
 * With an address that names a node's certificate (autobyteus-916 AC-005, AC-006), the Node server sits behind a real
 * TLS front (`tls-front.ts`, needs `openssl`): only the named certificate receives a request and the token.
 * Command: env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" pnpm -C autobyteus-ts exec vitest run tests/integration/tools/mcp
 * Values: dummy only (`test-dummy-token`); the server logs only whether auth was ok, missing or wrong.
 */
import net from 'node:net';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { HttpManagedMcpServer } from '../../../../src/tools/mcp/server/http-managed-mcp-server.js';
import { ServerState } from '../../../../src/tools/mcp/server/base-managed-mcp-server.js';
import { StreamableHttpMcpServerConfig } from '../../../../src/tools/mcp/types.js';
import { prepareMcpTestServers, startHttpTestServer, type HttpTestServer } from './mcp-test-server-launcher.js';
import { startTlsFront, testCertificate, type TestCertificate, type TlsFront } from './tls-front.js';

type ToolResult = { content: Array<{ type: string; text: string }>; structuredContent?: unknown; isError?: boolean };

for (const { impl, available, reason } of prepareMcpTestServers()) {
  describe.skipIf(!available)(`HttpManagedMcpServer with the real MCP test server (${impl}${available ? '' : ` — skipped: ${reason}`})`, () => {
    let httpServer: HttpTestServer | null = null;
    let client: HttpManagedMcpServer | null = null;

    afterEach(async () => {
      await client?.close();
      client = null;
      await httpServer?.close();
      httpServer = null;
    });

    it('lists and calls tools with the token, which the server saw on every request', async () => {
      httpServer = await startHttpTestServer(impl);
      client = new HttpManagedMcpServer(
        new StreamableHttpMcpServerConfig({ server_id: `http-${impl}`, url: httpServer.url, token: httpServer.token })
      );

      const tools = (await client.listRemoteTools()) as Array<{ name: string }>;
      expect(tools.map((tool) => tool.name).sort()).toEqual(['add', 'echo', 'fail', 'report_env_and_cwd', 'slow']);
      const echo = (await client.callTool('echo', { text: 'hello' })) as ToolResult;
      expect(echo.content[0]?.text).toBe('hello');
      const add = (await client.callTool('add', { a: 2, b: 3 })) as ToolResult;
      expect(add.structuredContent).toEqual({ sum: 5 });
      const fail = (await client.callTool('fail', { message: 'dummy failure' })) as ToolResult;
      expect(fail.isError).toBe(true);

      const requests = httpServer.requests();
      expect(requests.length).toBeGreaterThanOrEqual(4);
      expect(requests.every((auth) => auth === 'ok')).toBe(true);
    });

    it.each([
      ['without a token', undefined, 'missing'],
      ['with a wrong token', 'test-wrong-token', 'wrong']
    ])('fails to connect %s', async (_label, token, expectedAuth) => {
      httpServer = await startHttpTestServer(impl);
      client = new HttpManagedMcpServer(
        new StreamableHttpMcpServerConfig({ server_id: `http-${impl}-denied`, url: httpServer.url, token })
      );

      const error = await client.connect().then(() => null, (caught: unknown) => caught);
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).message)).not.toContain('test-wrong-token');
      expect(client.connectionState).toBe(ServerState.FAILED);
      expect(httpServer.requests()[0]).toBe(expectedAuth);
    });
  });
}

const OTHER_COMPUTER = "Another computer answered at this address. Copy the address again from the node's MCP Gateway page.";

/** A computer that takes the TCP connection and stays silent until `answer`, which connects it to the TLS front. */
const startSilentComputer = async (frontPort: number) => {
  const held = new Set<net.Socket>();
  const server = net.createServer((socket) => {
    held.add(socket);
    socket.on('close', () => held.delete(socket));
    socket.on('error', () => socket.destroy());
    socket.pause();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  return {
    origin: `https://127.0.0.1:${(server.address() as net.AddressInfo).port}`,
    open: () => held.size,
    answer: () => {
      for (const socket of held) {
        const upstream = net.connect(frontPort, '127.0.0.1');
        upstream.on('error', () => socket.destroy());
        socket.on('close', () => upstream.destroy());
        upstream.on('close', () => socket.destroy());
        socket.pipe(upstream);
        upstream.pipe(socket);
      }
    },
    close: () => new Promise<void>((resolve) => {
      for (const socket of held) socket.destroy();
      server.close(() => resolve());
    }),
  };
};

describe('HttpManagedMcpServer with an address that names a certificate', () => {
  let node: TestCertificate;
  let other: TestCertificate;
  let httpServer: HttpTestServer | null = null;
  let front: TlsFront | null = null;
  let client: HttpManagedMcpServer | null = null;

  beforeAll(() => {
    node = testCertificate();
    other = testCertificate();
  });

  afterEach(async () => {
    await client?.close();
    client = null;
    await front?.close();
    front = null;
    await httpServer?.close();
    httpServer = null;
  });

  const start = async (certificate: TestCertificate): Promise<string> => {
    httpServer = await startHttpTestServer('node');
    front = await startTlsFront(Number(new URL(httpServer.url).port), certificate);
    return `${front.origin}/mcp`;
  };
  const clientFor = (url: string): HttpManagedMcpServer =>
    new HttpManagedMcpServer(new StreamableHttpMcpServerConfig({ server_id: 'pinned', url, token: httpServer!.token }));
  const failure = (work: Promise<unknown>): Promise<Error | null> => work.then(() => null, (caught: Error) => caught);

  it('lists and calls tools over the named certificate, and closes while the event stream is open', async () => {
    const url = await start(node);
    client = clientFor(`${url}#cert-sha256=${node.fingerprint}`);

    await expect(client.listRemoteTools()).resolves.not.toHaveLength(0);
    const echo = (await client.callTool('echo', { text: 'over tls' })) as ToolResult;
    expect(echo.content[0]?.text).toBe('over tls');
    await expect.poll(() => front!.received()).toContain('GET /mcp HTTP/1.1');
    expect(httpServer!.requests().every((auth) => auth === 'ok')).toBe(true);

    await client.close();
    expect(client.connectionState).toBe(ServerState.CLOSED);
  });

  it('NAS-93 sends no request and no token to another certificate at connect', async () => {
    const url = await start(other);
    client = clientFor(`${url}#cert-sha256=${node.fingerprint}`);

    const error = await failure(client.connect());

    expect(error?.message).toBe(OTHER_COMPUTER);
    expect(client.connectionState).toBe(ServerState.FAILED);
    expect(front!.received()).toBe('');
    expect(httpServer!.requests()).toEqual([]);
  });

  it('NAS-93 sends no request and no token when another computer takes over during a session', async () => {
    const url = await start(node);
    client = clientFor(`${url}#cert-sha256=${node.fingerprint}`);
    await client.callTool('echo', { text: 'before' });
    await expect.poll(() => front!.received()).toContain('GET /mcp HTTP/1.1');

    front!.takeOver(other);
    const received = front!.received();

    await expect.poll(async () => (await failure(client!.callTool('echo', { text: 'after' })))?.message).toBe(OTHER_COMPUTER);
    expect(front!.received()).toBe(received);
  });

  // autobyteus-916 CR-002: stopping an agent or saving the entry must not wait for a computer that does not answer.
  it('closes at once while the other computer does not answer, and sends nothing when it answers later', async () => {
    await start(node);
    const silent = await startSilentComputer(Number(new URL(front!.origin).port));
    try {
      client = clientFor(`${silent.origin}/mcp#cert-sha256=${node.fingerprint}`);
      const connecting = failure(client.connect());
      await expect.poll(() => silent.open()).toBe(1);

      const started = Date.now();
      await client.close();
      await expect(connecting).resolves.toBeInstanceOf(Error);
      expect(Date.now() - started).toBeLessThan(2_000);
      expect(client.connectionState).toBe(ServerState.CLOSED);

      silent.answer();
      await expect.poll(() => silent.open()).toBe(0);
      expect(front!.received()).toBe('');
      expect(httpServer!.requests()).toEqual([]);
    } finally {
      await silent.close();
    }
  });

  it('still refuses a self-signed https address that names no certificate', async () => {
    client = clientFor(await start(node));

    const error = await failure(client.connect());

    expect(error).toBeInstanceOf(Error);
    expect(error?.message).not.toContain(httpServer!.token);
    expect(front!.received()).toBe('');
  });

  it.each([
    ['a malformed fingerprint', (url: string) => `${url}#cert-sha256=abc`, /not complete/],
    ['a fingerprint on http', () => `${httpServer!.url}#cert-sha256=${node.fingerprint}`, /must use https/],
  ])('refuses %s before connecting', async (_label, address, message) => {
    client = clientFor(address(await start(node)));

    const error = await failure(client.connect());

    expect(error?.message).toMatch(message);
    expect(front!.connections()).toBe(0);
    expect(httpServer!.requests()).toEqual([]);
  });
});
