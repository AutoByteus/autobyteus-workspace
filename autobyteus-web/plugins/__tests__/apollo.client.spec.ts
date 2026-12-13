import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { gql } from '@apollo/client/core';
import * as nuxt from '#app';
import { BOUND_APOLLO_CLIENT_KEY } from '~/utils/apollo/clientBinding';
import { buildBoundApolloClient, registerBoundApolloClient } from '../30.apollo.client';
import { useUiErrorStore } from '~/stores/uiErrorStore';
import { useNodeAccessStore } from '~/stores/nodeAccessStore';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';

describe('30.apollo.client plugin helpers', () => {
  const ask = (client: ReturnType<typeof buildBoundApolloClient>) =>
    client.query({ query: gql`query TestHealth { health }`, fetchPolicy: 'no-cache' });

  beforeEach(() => {
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('reads the registered client only from the current app and fails explicitly when unbound', async () => {
    // tests/setup/websocket.ts replaces the getter. Exercise the real reader and control only app selection.
    const { getApolloClient } = await vi.importActual<typeof import('~/utils/apolloClient')>('~/utils/apolloClient');
    const appA = {} as nuxt.NuxtApp;
    const appB = {} as nuxt.NuxtApp;
    const clientA = buildBoundApolloClient(() => 'https://a.test/graphql');
    const clientB = buildBoundApolloClient(() => 'https://b.test/graphql');
    registerBoundApolloClient(appA, clientA);
    registerBoundApolloClient(appB, clientB);
    expect(appA).toEqual({ [BOUND_APOLLO_CLIENT_KEY]: clientA });
    expect(clientA).not.toBe(clientB);

    const currentApp = vi.spyOn(nuxt, 'useNuxtApp').mockReturnValue(appA);
    expect(getApolloClient()).toBe(clientA);
    expect(getApolloClient()).toBe(clientA);
    currentApp.mockReturnValue(appB);
    expect(getApolloClient()).toBe(clientB);
    currentApp.mockReturnValue(appA);
    expect(getApolloClient()).toBe(clientA);
    currentApp.mockReturnValue({} as nuxt.NuxtApp);
    expect(getApolloClient).toThrow(new Error('No Apollo client is bound: the Apollo plugin has not bound a client to this Nuxt app.'));
  });

  it('resolves the endpoint on each request and reports GraphQL errors', async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ data: { health: 'ok' } }))
      .mockResolvedValueOnce(Response.json({ errors: [{ message: 'Health unavailable', path: ['health'] }] }));
    vi.stubGlobal('fetch', fetchMock);
    let endpoint = 'https://a.test/graphql';
    const client = buildBoundApolloClient(() => endpoint);

    await expect(ask(client)).resolves.toMatchObject({ data: { health: 'ok' } });
    endpoint = 'https://b.test/graphql';
    await expect(ask(client)).rejects.toThrow('Health unavailable');
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['https://a.test/graphql', 'https://b.test/graphql']);
    expect(useUiErrorStore().errors[0]).toMatchObject({ source: 'apollo', message: 'Health unavailable' });
  });

  it('surfaces network errors through uiErrorStore', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    const client = buildBoundApolloClient(() => 'http://127.0.0.1:8010/graphql');

    await expect(ask(client)).rejects.toThrow('network down');
    expect(useUiErrorStore().errors[0]).toMatchObject({ source: 'apollo', message: 'network down' });
  });

  describe('autobyteus-661 CR-T6-004: the node refuses this desktop\'s credential (401 NODE_CREDENTIAL_INVALID)', () => {
    const refusing = () => vi.fn(async () => new Response(JSON.stringify({ code: 'NODE_CREDENTIAL_INVALID', message: 'This node does not accept this credential.' }),
      { status: 401, headers: { 'content-type': 'application/json' } }));

    it('a desktop window bound to a remote node reports it and shows the approved text, never the raw 401', async () => {
      vi.stubGlobal('fetch', refusing());
      const checkNodeAccess = vi.fn(async () => ({ ok: true, states: { 'remote-1': 'needs_connecting' } }));
      vi.stubGlobal('window', { electronAPI: { getNodeAccessStates: vi.fn(), onNodeAccessChanged: vi.fn(), checkNodeAccess } });
      useWindowNodeContextStore().entryId = 'remote-1';
      const error = await ask(buildBoundApolloClient(() => 'http://100.88.1.2:8000/graphql')).catch((cause: Error) => cause);
      expect((error as Error).message).toBe('This desktop is not connected to this node. Connect it on the Nodes page.');
      expect((error as Error).message).not.toContain('401');
      expect(useUiErrorStore().errors).toHaveLength(0);
      await vi.waitFor(() => expect(checkNodeAccess).toHaveBeenCalledWith('remote-1'));
      expect(useNodeAccessStore().stateOf('remote-1')).toBe('needs_connecting');
    });

    it('CR-T6-005: after the credential is forgotten (401 NODE_CREDENTIAL_REQUIRED): the approved text, nothing raw, no report', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ code: 'NODE_CREDENTIAL_REQUIRED', message: 'This node needs a credential. Connect it on the Nodes page.' }),
        { status: 401, headers: { 'content-type': 'application/json' } })));
      const checkNodeAccess = vi.fn(async () => ({ ok: true, states: {} }));
      vi.stubGlobal('window', { electronAPI: { getNodeAccessStates: vi.fn(), onNodeAccessChanged: vi.fn(), checkNodeAccess } });
      useWindowNodeContextStore().entryId = 'remote-1';
      const error = await ask(buildBoundApolloClient(() => 'http://100.88.1.2:8000/graphql')).catch((cause: Error) => cause);
      expect((error as Error).message).toBe('This desktop is not connected to this node. Connect it on the Nodes page.');
      expect(useUiErrorStore().errors).toHaveLength(0);
      expect(checkNodeAccess).not.toHaveBeenCalled();
      // The embedded node's window keeps the node's answer as it is.
      useWindowNodeContextStore().entryId = 'embedded-local';
      const embedded = await ask(buildBoundApolloClient(() => 'http://127.0.0.1:29695/graphql')).catch((cause: Error) => cause);
      expect((embedded as Error).message).toContain('401');
    });

    it('a browser or phone window keeps its own handling (no desktop credential)', async () => {
      vi.stubGlobal('fetch', refusing());
      vi.stubGlobal('window', { electronAPI: undefined });
      useWindowNodeContextStore().entryId = 'remote-1';
      const error = await ask(buildBoundApolloClient(() => 'http://100.88.1.2:8000/graphql')).catch((cause: Error) => cause);
      expect((error as Error).message).toContain('401');
      expect(useUiErrorStore().errors.length).toBeGreaterThan(0);
    });
  });
});
