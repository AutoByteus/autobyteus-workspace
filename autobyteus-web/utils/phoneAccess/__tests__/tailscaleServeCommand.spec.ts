import { describe, expect, it } from 'vitest';
import type { NodeEntry } from '~/types/node';
import type { TailscaleServeStatus } from '~/types/remoteAccess';
import {
  buildTailscaleServeCommand,
  chooseTailscaleServePort,
  FIRST_EXTRA_SERVE_HTTPS_PORT,
  preferredTailscaleServePort,
} from '../tailscaleServeCommand';

const entry = (id: string, baseUrl: string, createdAt: string, nodeType: NodeEntry['nodeType'] = 'remote'): NodeEntry =>
  ({ id, name: id, baseUrl, nodeType, createdAt, updatedAt: createdAt });

const unreadable: TailscaleServeStatus = { status: 'unreadable' };
const served = (...ports: { port: number; localPort: number | null }[]): TailscaleServeStatus =>
  ({ status: 'read', servedPorts: ports });
const usedOnly = (...ports: number[]): TailscaleServeStatus =>
  served(...ports.map((port) => ({ port, localPort: null })));

describe('preferredTailscaleServePort', () => {
  it('is 443 for the embedded (desktop) node, regardless of the entries', () => {
    expect(preferredTailscaleServePort('embedded', 'embedded-local', [])).toBe(443);
  });

  it("gives this computer's loopback-registered nodes 8443 + their position by when they were added; adding one changes no other", () => {
    const entries = [
      entry('embedded-local', 'http://127.0.0.1:29695', '2026-01-01T00:00:00.000Z', 'embedded'),
      entry('docker-b', 'http://localhost:8003', '2026-03-01T00:00:00.000Z'),
      entry('office', 'http://192.168.1.50:29695', '2026-02-15T00:00:00.000Z'),
      entry('docker-a', 'http://localhost:8001', '2026-02-01T00:00:00.000Z'),
    ];
    expect(preferredTailscaleServePort('local_container', 'docker-a', entries)).toBe(8443);
    expect(preferredTailscaleServePort('local_container', 'docker-b', entries)).toBe(8444);
    expect(preferredTailscaleServePort('local_container', 'office', entries)).toBeNull();
    expect(preferredTailscaleServePort('local_container', 'embedded-local', entries)).toBeNull();

    const withNewer = [...entries, entry('docker-c', 'http://127.0.0.1:8005', '2026-04-01T00:00:00.000Z')];
    expect(preferredTailscaleServePort('local_container', 'docker-a', withNewer)).toBe(8443);
    expect(preferredTailscaleServePort('local_container', 'docker-b', withNewer)).toBe(8444);
    expect(preferredTailscaleServePort('local_container', 'docker-c', withNewer)).toBe(8445);
  });

  it('MP-001: a local_container node registered at this computer\'s non-loopback address has no preferred port', () => {
    const entries = [entry('docker-access-code', 'http://100.65.37.54:8001', '2026-02-01T00:00:00.000Z')];
    expect(preferredTailscaleServePort('local_container', 'docker-access-code', entries)).toBeNull();
  });
});

describe('chooseTailscaleServePort', () => {
  it('AC-007: an existing mapping to the node wins, even over the preferred port', () => {
    expect(chooseTailscaleServePort({
      preferredPort: 8443,
      nodePort: 8001,
      serve: served({ port: 8450, localPort: 8001 }),
    })).toEqual({ port: 8450, portUnconfirmed: false });
  });

  it('the collision of 2026-12-05 (AC-006): the preferred port is used by another app; the first free port from 8443 wins, skipping the whole used range', () => {
    expect(chooseTailscaleServePort({
      preferredPort: FIRST_EXTRA_SERVE_HTTPS_PORT,
      nodePort: 8001,
      serve: served(
        { port: 443, localPort: 29695 },
        { port: 8443, localPort: 3000 },
        { port: 8444, localPort: 5193 },
        { port: 8445, localPort: 4851 },
        { port: 8446, localPort: 5233 },
      ),
    })).toEqual({ port: 8447, portUnconfirmed: false });
  });

  it('AC-008: the desktop\'s own node (443 preferred), taken by another app, moves to the first free port from 8443', () => {
    expect(chooseTailscaleServePort({
      preferredPort: 443,
      nodePort: 29695,
      serve: usedOnly(443),
    })).toEqual({ port: FIRST_EXTRA_SERVE_HTTPS_PORT, portUnconfirmed: false });
  });

  it('AC-008: the desktop\'s own node, 443 free (today, unchanged)', () => {
    expect(chooseTailscaleServePort({
      preferredPort: 443,
      nodePort: 29695,
      serve: served({ port: 443, localPort: 29695 }),
    })).toEqual({ port: 443, portUnconfirmed: false });
  });

  it('two ports forward to the node: the preferred one wins when it is among them', () => {
    expect(chooseTailscaleServePort({
      preferredPort: 8444,
      nodePort: 8001,
      serve: served({ port: 8443, localPort: 8001 }, { port: 8450, localPort: 8001 }),
    })).toEqual({ port: 8443, portUnconfirmed: false });
  });

  it('two ports forward to the node and the preferred one is not among them: the lowest wins', () => {
    expect(chooseTailscaleServePort({
      preferredPort: null,
      nodePort: 8001,
      serve: served({ port: 8443, localPort: 8001 }, { port: 8450, localPort: 8001 }),
    })).toEqual({ port: 8443, portUnconfirmed: false });
  });

  it('AC-015: MP-001, no preferred port, no mapping: the first free port from 8443, never 443', () => {
    expect(chooseTailscaleServePort({
      preferredPort: null,
      nodePort: 8001,
      serve: served({ port: 443, localPort: 29695 }, { port: 8443, localPort: 3000 }),
    })).toEqual({ port: 8444, portUnconfirmed: false });
  });

  it('AC-015: MP-001, no preferred port, an existing mapping to the node wins', () => {
    expect(chooseTailscaleServePort({
      preferredPort: null,
      nodePort: 8001,
      serve: served({ port: 8443, localPort: 8001 }),
    })).toEqual({ port: 8443, portUnconfirmed: false });
  });

  it('AC-015 / AC-009 / REQ-006: unreadable keeps the preferred port (or 8443 with none) and marks it unconfirmed', () => {
    expect(chooseTailscaleServePort({ preferredPort: 8443, nodePort: 8001, serve: unreadable }))
      .toEqual({ port: 8443, portUnconfirmed: true });
    expect(chooseTailscaleServePort({ preferredPort: 443, nodePort: 29695, serve: unreadable }))
      .toEqual({ port: 443, portUnconfirmed: true });
    expect(chooseTailscaleServePort({ preferredPort: null, nodePort: 8001, serve: unreadable }))
      .toEqual({ port: FIRST_EXTRA_SERVE_HTTPS_PORT, portUnconfirmed: true });
  });

  it('Technically Possible but Unsupported/Contrived: all of 8443…8542 used keeps the function total with a caution', () => {
    const allUsed = usedOnly(...Array.from({ length: 100 }, (_, index) => FIRST_EXTRA_SERVE_HTTPS_PORT + index));
    expect(chooseTailscaleServePort({ preferredPort: 8450, nodePort: 9001, serve: allUsed }))
      .toEqual({ port: 8450, portUnconfirmed: true });
    expect(chooseTailscaleServePort({ preferredPort: null, nodePort: 9001, serve: allUsed }))
      .toEqual({ port: FIRST_EXTRA_SERVE_HTTPS_PORT, portUnconfirmed: true });
  });
});

describe('buildTailscaleServeCommand', () => {
  it("builds the one command with the node's own port, and never a reset", () => {
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
    expect(buildTailscaleServeCommand({ platform: mac, nodePort: 29695, httpsPort: 443 }))
      .toBe('/Applications/Tailscale.app/Contents/MacOS/Tailscale serve --bg 29695');
    expect(buildTailscaleServeCommand({ platform: 'Mozilla/5.0 (X11; Linux x86_64)', nodePort: 8001, httpsPort: 8443 }))
      .toBe('tailscale serve --bg --https=8443 8001');
    expect(buildTailscaleServeCommand({ platform: mac, nodePort: 8001, httpsPort: 8443 })).not.toContain('reset');
  });
});
