import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NodeEndpoints } from '~/types/node';
import { deriveNodeEndpoints } from '~/utils/nodeEndpoints';
import {
  desktopStreamUrl,
  fetchNodeDesktop,
  fetchRunComputers,
  NODE_DESKTOP_TARGET,
  viewerStateForClose,
} from '~/utils/desktopStreamClient';

const fetchSpy = vi.hoisted(() => vi.fn());
vi.mock('~/utils/remoteAccess/authorizedTransport', () => ({ authorizedFetch: fetchSpy }));

const endpoints = (base: string): NodeEndpoints => deriveNodeEndpoints(base);

describe('desktopStreamClient', () => {
  afterEach(() => fetchSpy.mockReset());

  it('derives both stream endpoints from the node base URL (ws and wss)', () => {
    expect(endpoints('http://192.168.1.20:8001').nodeDesktopWs).toBe('ws://192.168.1.20:8001/ws/node-desktop');
    expect(endpoints('https://node.tailnet.ts.net').nodeDesktopWs).toBe('wss://node.tailnet.ts.net/ws/node-desktop');
    expect(endpoints('http://192.168.1.20:8001').computerDesktopWs).toBe('ws://192.168.1.20:8001/ws/computer-desktop');
    expect(endpoints('https://node.tailnet.ts.net').computerDesktopWs).toBe('wss://node.tailnet.ts.net/ws/computer-desktop');
  });

  it('builds the stream URL with the mode, and the access token only when there is a credential', () => {
    const node = endpoints('http://node-a.example:8001');
    expect(desktopStreamUrl(node, NODE_DESKTOP_TARGET, 'view', null)).toBe('ws://node-a.example:8001/ws/node-desktop?mode=view');
    expect(desktopStreamUrl(node, NODE_DESKTOP_TARGET, 'control', 'mra_phone'))
      .toBe('ws://node-a.example:8001/ws/node-desktop?mode=control&access_token=mra_phone');
  });

  it("builds a computer's stream URL on the computer route with its computerId", () => {
    const node = endpoints('http://node-a.example:8001');
    const computer = { kind: 'computer', computerId: 'cmp_0a1b2c3d4e' } as const;
    expect(desktopStreamUrl(node, computer, 'view', null))
      .toBe('ws://node-a.example:8001/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=view');
    expect(desktopStreamUrl(node, computer, 'control', 'mra_owner'))
      .toBe('ws://node-a.example:8001/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=control&access_token=mra_owner');
  });

  it("asks the node for the run's computers and keeps only well-formed entries", async () => {
    fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ computers: [
      { computerId: 'cmp_0a1b2c3d4e', state: 'ready', extra: 1 },
      { computerId: 'cmp_1111111111', state: 'starting' },
      { computerId: '', state: 'ready' },
      { computerId: 'cmp_2222222222', state: 'removing' },
    ] }), { status: 200 }));
    await expect(fetchRunComputers(endpoints('http://node-a.example:8001'), 'run a/b')).resolves.toEqual([
      { computerId: 'cmp_0a1b2c3d4e', state: 'ready' },
      { computerId: 'cmp_1111111111', state: 'starting' },
    ]);
    expect(fetchSpy).toHaveBeenCalledWith('http://node-a.example:8001/rest/computers?runId=run%20a%2Fb');
    fetchSpy.mockResolvedValueOnce(new Response('{}', { status: 403 }));
    await expect(fetchRunComputers(endpoints('http://node-a.example:8001'), 'run-1')).rejects.toThrow('403');
  });

  it('maps the computer route closes: unavailable is gone, disconnected offers Reconnect with its own text', () => {
    const tile = 'workspace.components.workspace.tools.DesktopTile';
    expect(viewerStateForClose({ code: 4404, reason: 'COMPUTER_DESKTOP_UNAVAILABLE' }))
      .toEqual({ state: 'gone', messageKey: `${tile}.computer_gone` });
    expect(viewerStateForClose({ code: 4404, reason: 'NODE_DESKTOP_UNAVAILABLE' }))
      .toEqual({ state: 'unavailable', messageKey: `${tile}.no_shared_desktop` });
    expect(viewerStateForClose({ code: 4502, reason: 'COMPUTER_DESKTOP_DISCONNECTED' }))
      .toEqual({ state: 'disconnected', messageKey: `${tile}.computer_disconnected` });
    expect(viewerStateForClose({ code: 4502, reason: 'NODE_DESKTOP_DISCONNECTED' }))
      .toEqual({ state: 'disconnected', messageKey: `${tile}.desktop_disconnected` });
    expect(viewerStateForClose({ code: 4429, reason: 'COMPUTER_DESKTOP_TOO_MANY_VIEWERS' }).state).toBe('too-many');
    expect(viewerStateForClose({ code: 4400, reason: 'COMPUTER_DESKTOP_INVALID_REQUEST' }).state).toBe('disconnected');
  });

  it('asks the node whether it has a node desktop', async () => {
    fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ available: true }), { status: 200 }));
    await expect(fetchNodeDesktop(endpoints('http://node-a.example:8001'))).resolves.toEqual({ available: true });
    expect(fetchSpy).toHaveBeenCalledWith('http://node-a.example:8001/rest/node-desktop');

    fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ available: false }), { status: 200 }));
    await expect(fetchNodeDesktop(endpoints('http://node-a.example:8001'))).resolves.toEqual({ available: false });
  });

  it('fails when the node does not answer 200', async () => {
    fetchSpy.mockResolvedValueOnce(new Response('missing', { status: 404 }));
    await expect(fetchNodeDesktop(endpoints('http://node-a.example:8001'))).rejects.toThrow('404');
  });

  it('NAS-33 a desktop disconnected from the node (owner credential revoked) reads as needing connecting; other refusals stay not allowed', () => {
    expect(viewerStateForClose({ code: 4403, reason: 'NODE_CREDENTIAL_REVOKED' }))
      .toEqual({ state: 'not-allowed', messageKey: 'workspace.components.workspace.tools.DesktopTile.needs_connecting' });
    for (const close of [{ code: 4403, reason: 'REMOTE_ACCESS_DEVICE_REVOKED' }, { code: 4401, reason: 'NODE_CREDENTIAL_INVALID' }, { code: 4403, reason: 'PHONE_ACCESS_ROUTE_REFUSED' }]) {
      expect(viewerStateForClose(close).messageKey, close.reason).toBe('workspace.components.workspace.tools.DesktopTile.not_allowed');
    }
  });

  it('autobyteus-661 CR-T6-005: in a desktop window on a remote node, 4401 INVALID or REQUIRED also reads as needing connecting', () => {
    const tile = 'workspace.components.workspace.tools.DesktopTile';
    for (const close of [{ code: 4401, reason: 'NODE_CREDENTIAL_INVALID' }, { code: 4401, reason: 'NODE_CREDENTIAL_REQUIRED' }, { code: 4403, reason: 'NODE_CREDENTIAL_REVOKED' }]) {
      expect(viewerStateForClose(close, { desktopOwnerWindow: true }).messageKey, close.reason).toBe(`${tile}.needs_connecting`);
    }
    for (const close of [{ code: 4401, reason: 'NODE_CREDENTIAL_REQUIRED' }, { code: 4401, reason: 'REMOTE_ACCESS_AUTH_INVALID' }]) {
      expect(viewerStateForClose(close).messageKey, close.reason).toBe(`${tile}.not_allowed`);
    }
    expect(viewerStateForClose({ code: 4403, reason: 'REMOTE_ACCESS_DEVICE_REVOKED' }, { desktopOwnerWindow: true }).messageKey).toBe(`${tile}.not_allowed`);
  });
});
