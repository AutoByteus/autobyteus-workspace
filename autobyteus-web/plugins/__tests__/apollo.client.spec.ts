import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { gql } from '@apollo/client/core';
import {
  BOUND_APOLLO_CLIENT_KEY,
  buildBoundApolloClient,
  registerBoundApolloClient,
} from '../30.apollo.client';
import { useUiErrorStore } from '~/stores/uiErrorStore';
import { useNodeAccessStore } from '~/stores/nodeAccessStore';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';

describe('30.apollo.client plugin helpers', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.restoreAllMocks();
  });

  it('binds the client to the Nuxt app under its one key', () => {
    const client = buildBoundApolloClient('http://127.0.0.1:8000/graphql');
    const nuxtApp: Record<string, unknown> = {};

    registerBoundApolloClient(nuxtApp, client);

    expect(nuxtApp).toEqual({ [BOUND_APOLLO_CLIENT_KEY]: client });
  });

  it('uses provided endpoint and surfaces network errors through uiErrorStore', async () => {
    const uiErrorStore = useUiErrorStore();
    const fetchMock = vi.fn().mockRejectedValue(new Error('network down'));
    vi.stubGlobal('fetch', fetchMock);

    const client = buildBoundApolloClient('http://127.0.0.1:8010/graphql');

    await expect(
      client.query({
        query: gql`
          query TestHealth {
            health
          }
        `,
        fetchPolicy: 'no-cache',
      }),
    ).rejects.toBeTruthy();

    expect(fetchMock).toHaveBeenCalled();
    expect(uiErrorStore.errors.length).toBeGreaterThan(0);
    expect(uiErrorStore.errors[0].source).toBe('apollo');
  });

  describe('autobyteus-661 CR-T6-004: the node refuses this desktop\'s credential (401 NODE_CREDENTIAL_INVALID)', () => {
    const refusing = () => vi.fn(async () => new Response(JSON.stringify({ code: 'NODE_CREDENTIAL_INVALID', message: 'This node does not accept this credential.' }),
      { status: 401, headers: { 'content-type': 'application/json' } }));
    const ask = (client: ReturnType<typeof buildBoundApolloClient>) => client.query({ query: gql`query TestHealth { health }`, fetchPolicy: 'no-cache' });

    it('a desktop window bound to a remote node reports it and shows the approved text, never the raw 401', async () => {
      vi.stubGlobal('fetch', refusing());
      const checkNodeAccess = vi.fn(async () => ({ ok: true, states: { 'remote-1': 'needs_connecting' } }));
      vi.stubGlobal('window', Object.assign(globalThis.window, { electronAPI: { getNodeAccessStates: vi.fn(), onNodeAccessChanged: vi.fn(), checkNodeAccess } }));
      try {
        useWindowNodeContextStore().entryId = 'remote-1';
        const error = await ask(buildBoundApolloClient('http://100.88.1.2:8000/graphql')).catch((cause: Error) => cause);
        expect((error as Error).message).toBe('This desktop is not connected to this node. Connect it on the Nodes page.');
        expect((error as Error).message).not.toContain('401');
        expect(useUiErrorStore().errors).toHaveLength(0);
        await vi.waitFor(() => expect(checkNodeAccess).toHaveBeenCalledWith('remote-1'));
        expect(useNodeAccessStore().stateOf('remote-1')).toBe('needs_connecting');
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('CR-T6-005: after the credential is forgotten (401 NODE_CREDENTIAL_REQUIRED): the approved text, nothing raw, no report', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ code: 'NODE_CREDENTIAL_REQUIRED', message: 'This node needs a credential. Connect it on the Nodes page.' }),
        { status: 401, headers: { 'content-type': 'application/json' } })));
      const checkNodeAccess = vi.fn(async () => ({ ok: true, states: {} }));
      vi.stubGlobal('window', Object.assign(globalThis.window, { electronAPI: { getNodeAccessStates: vi.fn(), onNodeAccessChanged: vi.fn(), checkNodeAccess } }));
      try {
        useWindowNodeContextStore().entryId = 'remote-1';
        const error = await ask(buildBoundApolloClient('http://100.88.1.2:8000/graphql')).catch((cause: Error) => cause);
        expect((error as Error).message).toBe('This desktop is not connected to this node. Connect it on the Nodes page.');
        expect(useUiErrorStore().errors).toHaveLength(0);
        expect(checkNodeAccess).not.toHaveBeenCalled();
        // The embedded node's window keeps the node's answer as it is.
        useWindowNodeContextStore().entryId = 'embedded-local';
        const embedded = await ask(buildBoundApolloClient('http://127.0.0.1:29695/graphql')).catch((cause: Error) => cause);
        expect((embedded as Error).message).toContain('401');
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('a browser or phone window keeps its own handling (no desktop credential)', async () => {
      vi.stubGlobal('fetch', refusing());
      vi.stubGlobal('window', Object.assign(globalThis.window, { electronAPI: undefined }));
      try {
        useWindowNodeContextStore().entryId = 'remote-1';
        const error = await ask(buildBoundApolloClient('http://100.88.1.2:8000/graphql')).catch((cause: Error) => cause);
        expect((error as Error).message).toContain('401');
        expect(useUiErrorStore().errors.length).toBeGreaterThan(0);
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });
});
