import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { NodeNetwork, TailscaleServeStatus } from '~/types/remoteAccess';
import { usePhoneAccessStore } from '../../phoneAccessStore';

// Synthetic nodes, addresses and IDs; none belongs to a real machine.
const DESKTOP_NODE_ID = 'srv_desktop_00000000000000000000000000000000';
const DOCKER_NODE_ID = 'srv_docker_000000000000000000000000000000000';

const { apiServiceMock, windowContext, nodeEntries } = vi.hoisted(() => ({
  apiServiceMock: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  windowContext: { entryId: 'embedded-local', isEmbeddedWindow: true, nodeBaseUrl: 'http://127.0.0.1:29695' },
  nodeEntries: [] as Array<{ id: string; name: string; baseUrl: string; nodeType: 'embedded' | 'remote'; createdAt: string; updatedAt: string }>,
}));

vi.mock('~/services/api', () => ({ default: apiServiceMock }));
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowContext }));
vi.mock('~/stores/nodeStore', () => ({
  useNodeStore: () => ({
    nodes: nodeEntries,
    getEntryById: (id: string) => nodeEntries.find((entry) => entry.id === id) ?? null,
  }),
}));

const desktopNetwork = (overrides: Partial<NodeNetwork> = {}): NodeNetwork => ({
  computerName: 'Test Computer', wslNetworking: null,
  runsInContainer: false,
  configuredBaseUrl: null,
  tailscale: { address: '100.101.102.103', dnsName: 'desktop.example-tailnet.ts.net' },
  vpnAddresses: [],
  localNetwork: { networkId: 'gw_0123456789abcdef', addresses: ['192.168.1.20'], allowed: false },
  ...overrides,
});

const dockerNetwork: NodeNetwork = {
  computerName: 'container', wslNetworking: null,
  runsInContainer: true,
  configuredBaseUrl: null,
  tailscale: null,
  vpnAddresses: [],
  localNetwork: { networkId: 'this-computer', addresses: [], allowed: false },
};

/** `timeout: true` throws a `TimeoutError` (CR-001.2: a genuine timeout, not a thrown-but-nameless rejection). An
 * array is a sequence consumed one answer per call, repeating its last entry once exhausted (CR-001.2: a node
 * refused on an earlier re-check round and confirmed on a later one). */
type FetchAnswer = { status?: number; body?: unknown; timeout?: boolean };
let fetchAnswers: Record<string, FetchAnswer | FetchAnswer[]> = {};
let fetchCallCounts: Record<string, number> = {};
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  const key = Object.prototype.hasOwnProperty.call(fetchAnswers, `${init?.method ?? 'GET'} ${url}`)
    ? `${init?.method ?? 'GET'} ${url}`
    : url;
  const entry = fetchAnswers[key];
  if (!entry) throw new TypeError(`unreachable ${url}`);
  const sequence = Array.isArray(entry) ? entry : [entry];
  const count = fetchCallCounts[key] ?? 0;
  fetchCallCounts[key] = count + 1;
  const answer = sequence[Math.min(count, sequence.length - 1)]!;
  if (answer.timeout) {
    const error = new Error('timed out');
    error.name = 'TimeoutError';
    throw error;
  }
  const response = { ok: (answer.status ?? 200) < 400, status: answer.status ?? 200, json: async () => answer.body };
  return { ...response, clone: () => response };
});

const statusAt = (baseUrl: string, nodeId: string): void => {
  fetchAnswers[`${baseUrl}/rest/remote-access/status`] = { body: { phoneAccessEnabled: true, pairingAvailable: true, nodeId } };
};

/** D-6 (REQ-011): the node's own 403 `NODE_NETWORK_REFUSED` answer at this address. */
const refusedAt = (baseUrl: string): void => {
  fetchAnswers[`${baseUrl}/rest/remote-access/status`] = { status: 403, body: { code: 'NODE_NETWORK_REFUSED' } };
};

/** CR-001.2 (AC-019): a genuine timeout, distinct from an unreachable address or another node's ID. */
const timeoutAt = (baseUrl: string): void => {
  fetchAnswers[`${baseUrl}/rest/remote-access/status`] = { timeout: true };
};

const SESSION_ID = 'pss_00000000000000000000000000000001';

/** CR-001.1: an explicit Serve read for the embedded window's own `GET …/network/tailscale-serve` (D-4, AC-007,
 * AC-009, AC-015). `'error'` makes the read throw, so `readTailscaleServe` falls back to `unreadable` deliberately,
 * not by omission. */
const mockWindowNode = (input: {
  network: NodeNetwork;
  nodeId: string;
  phoneAccessEnabled?: boolean;
  tailscaleServe?: TailscaleServeStatus | 'error';
}) => {
  apiServiceMock.get.mockImplementation(async (url: string) => {
    if (url === '/remote-access/settings') return { data: { settings: { phoneAccessEnabled: input.phoneAccessEnabled ?? true, updatedAt: '' } } };
    if (url === '/remote-access/status') return { data: { phoneAccessEnabled: true, pairingAvailable: true, nodeId: input.nodeId } };
    if (url === '/remote-access/network') return { data: { network: input.network } };
    if (url === '/remote-access/devices' || url === '/remote-access/devices/revoked') return { data: { devices: [] } };
    if (url === '/remote-access/network/tailscale-serve') {
      if (input.tailscaleServe === 'error' || input.tailscaleServe === undefined) throw new Error('serve status unreadable');
      return { data: { tailscaleServe: input.tailscaleServe } };
    }
    throw new Error(`unexpected GET ${url}`);
  });
  apiServiceMock.put.mockImplementation(async (url: string, body: { phoneAccessEnabled?: boolean }) => (
    url === '/remote-access/settings'
      ? { data: { settings: { phoneAccessEnabled: body.phoneAccessEnabled, updatedAt: '' } } }
      : { data: {} }
  ));
  apiServiceMock.post.mockImplementation(async (_url: string, body: { serverBaseUrl: string; serverName: string }) => ({
    data: {
      sessionId: SESSION_ID,
      qrText: `${body.serverBaseUrl}/mobile?pairing=sample`,
      mobileUrl: `${body.serverBaseUrl}/mobile?pairing=sample`,
      payload: {
        version: 1,
        serverBaseUrl: body.serverBaseUrl,
        pairingCode: 'sample',
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
        serverName: body.serverName,
      },
    },
  }));
  apiServiceMock.delete.mockResolvedValue({ data: null });
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  fetchAnswers = {};
  fetchCallCounts = {};
  vi.stubGlobal('fetch', fetchMock);
  Object.assign(windowContext, { entryId: 'embedded-local', isEmbeddedWindow: true, nodeBaseUrl: 'http://127.0.0.1:29695' });
  nodeEntries.splice(0, nodeEntries.length,
    { id: 'embedded-local', name: 'Embedded Node', baseUrl: 'http://127.0.0.1:29695', nodeType: 'embedded', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '' },
    { id: 'docker-1', name: 'Docker node 1', baseUrl: 'http://localhost:8001', nodeType: 'remote', createdAt: '2026-02-01T00:00:00.000Z', updatedAt: '' },
  );
});

afterEach(() => {
  vi.useRealTimers();
});

describe('phoneAccessStore — desktop node', () => {
  it('checks every address by node ID, pre-selects the best ready way and names the node after this computer', async () => {
    mockWindowNode({ network: desktopNetwork(), nodeId: DESKTOP_NODE_ID });
    statusAt('http://100.101.102.103:29695', DESKTOP_NODE_ID);
    statusAt('http://192.168.1.20:29695', DESKTOP_NODE_ID);
    // The https name answers for another node: it is not this node's address.
    statusAt('https://desktop.example-tailnet.ts.net', 'srv_other_0000000000000000000000000000000000');

    const store = usePhoneAccessStore();
    await store.load();

    expect(store.readiness.tailscale).toEqual({ ready: true, address: 'http://100.101.102.103:29695' });
    expect(store.readiness.local_network).toEqual({ ready: true, address: 'http://192.168.1.20:29695' });
    expect(store.readiness.vpn.ready).toBe(false);
    expect(store.recommendedWay).toBe('tailscale');
    expect(store.selectedWay).toBe('tailscale');
    expect(store.tailscaleHttpsReady).toBe(false);
    expect(store.nodeName).toBe('Test Computer');
    expect(store.blockedReason).toBeNull();
  });

  it('turns phone access on, then makes a code for the way with its checked address and the acknowledgement', async () => {
    mockWindowNode({ network: desktopNetwork(), nodeId: DESKTOP_NODE_ID, phoneAccessEnabled: false });
    statusAt('https://desktop.example-tailnet.ts.net', DESKTOP_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();
    expect(store.tailscaleHttpsReady).toBe(true);

    await store.showCode();

    expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/settings', { phoneAccessEnabled: true });
    expect(apiServiceMock.post).toHaveBeenCalledWith('/remote-access/pairing-sessions', {
      serverBaseUrl: 'https://desktop.example-tailnet.ts.net',
      serverName: 'Test Computer',
      connectionWay: 'tailscale',
      trustedPrivateHttpAcknowledged: true,
    });
    expect(store.phoneAccessEnabled).toBe(true);
    expect(store.codePhase).toBe('shown');
    expect(store.code).toMatchObject({ way: 'tailscale', sessionId: SESSION_ID });
  });

  it('records the local-network answer on the first press, then sends the acknowledgement; forgetting asks again', async () => {
    mockWindowNode({ network: desktopNetwork({ tailscale: null }), nodeId: DESKTOP_NODE_ID });
    statusAt('http://192.168.1.20:29695', DESKTOP_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();
    expect(store.selectedWay).toBe('local_network');
    expect(store.localNetworkAllowed).toBe(false);

    await store.showCode();

    expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/network/local-networks/gw_0123456789abcdef', { allowed: true });
    expect(apiServiceMock.post).toHaveBeenCalledWith('/remote-access/pairing-sessions', expect.objectContaining({
      serverBaseUrl: 'http://192.168.1.20:29695',
      connectionWay: 'local_network',
      trustedPrivateHttpAcknowledged: true,
    }));
    expect(store.localNetworkAllowed).toBe(true);

    await store.forgetLocalNetwork();
    expect(apiServiceMock.delete).toHaveBeenCalledWith(`/remote-access/pairing-sessions/${SESSION_ID}`);
    expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/network/local-networks/gw_0123456789abcdef', { allowed: false });
    expect(store.localNetworkAllowed).toBe(false);
    expect(store.codePhase).toBe('none');
  });

  it('discards the shown code on the node when the tab changes, and forgets it locally when phone access turns off', async () => {
    mockWindowNode({ network: desktopNetwork(), nodeId: DESKTOP_NODE_ID });
    statusAt('http://100.101.102.103:29695', DESKTOP_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();
    await store.showCode();

    store.selectWay('vpn');
    await vi.waitFor(() => expect(apiServiceMock.delete).toHaveBeenCalledWith(`/remote-access/pairing-sessions/${SESSION_ID}`));
    expect(store.code).toBeNull();

    store.selectWay('tailscale');
    await store.showCode();
    await store.setPhoneAccessEnabled(false);
    expect(store.code).toBeNull();
    expect(store.codePhase).toBe('none');
  });

  it('marks a shown code expired, and "New code" makes another for the same way', async () => {
    mockWindowNode({ network: desktopNetwork(), nodeId: DESKTOP_NODE_ID });
    statusAt('http://100.101.102.103:29695', DESKTOP_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();
    await store.showCode();
    store.markCodeExpired();
    expect(store.codePhase).toBe('expired');

    await store.newCode();
    expect(apiServiceMock.post).toHaveBeenCalledTimes(2);
    expect(store.codePhase).toBe('shown');
  });

  it('says so when this computer has no network a phone could use', async () => {
    mockWindowNode({ network: desktopNetwork({ tailscale: null, localNetwork: null }), nodeId: DESKTOP_NODE_ID });
    const store = usePhoneAccessStore();
    await store.load();
    expect(store.recommendedWay).toBeNull();
    expect(store.blockedReason).toBe('no_network');
    expect(store.selectedWay).toBe('tailscale');
  });

  it('refuses a typed address that does not reach this node, and uses one that does', async () => {
    mockWindowNode({ network: desktopNetwork(), nodeId: DESKTOP_NODE_ID });
    statusAt('https://elsewhere.example.com', 'srv_other_0000000000000000000000000000000000');
    statusAt('https://node.example.com', DESKTOP_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();
    store.selectWay('company_address');

    await store.useTypedAddress('https://elsewhere.example.com');
    expect(store.typedAddressError).toEqual({ kind: 'not_this_node' });
    expect(apiServiceMock.post).not.toHaveBeenCalled();

    await store.useTypedAddress('https://node.example.com/');
    expect(apiServiceMock.post).toHaveBeenCalledWith('/remote-access/pairing-sessions', expect.objectContaining({
      serverBaseUrl: 'https://node.example.com',
      connectionWay: 'company_address',
      trustedPrivateHttpAcknowledged: true,
    }));
    expect(store.code).toMatchObject({ typed: true, address: 'https://node.example.com' });
  });

  it('AC-009: an unreadable Serve status keeps the preferred port and marks it unconfirmed', async () => {
    mockWindowNode({ network: desktopNetwork(), nodeId: DESKTOP_NODE_ID, tailscaleServe: 'error' });
    statusAt('http://100.101.102.103:29695', DESKTOP_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();

    expect(store.tailscaleServePort).toBe(443);
    expect(store.tailscaleServePortUnconfirmed).toBe(true);
  });

  /** CRR-002 residual risk (API/E2E): the embedded window's own Serve read goes through `apiService.get`, not
   * `requestEmbeddedNode`/`fetch` (that branch is the Docker-node window's; see the next describe block). Every
   * other test here either omits `tailscaleServe` (falls back to `unreadable` through the same `apiService.get`
   * call, by a thrown rejection) or sets it to `'error'` (AC-009 above); none asserted a *successful*
   * `apiService.get` response in this branch, so a regression in that specific branch's happy path — a wrong URL,
   * a wrong response-key, or reading the wrong field — would stay green. This proves it reads an existing mapping
   * to the node's own port (AC-007) through exactly that call. */
  it("AC-007 (embedded window): the embedded node's own apiService.get Serve read finds an existing mapping to its own port", async () => {
    mockWindowNode({
      network: desktopNetwork(),
      nodeId: DESKTOP_NODE_ID,
      tailscaleServe: { status: 'read', servedPorts: [{ port: 8450, localPort: 29695 }] },
    });
    statusAt('http://100.101.102.103:29695', DESKTOP_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();

    expect(apiServiceMock.get).toHaveBeenCalledWith('/remote-access/network/tailscale-serve');
    expect(store.tailscaleServePort).toBe(8450);
    expect(store.tailscaleServePortUnconfirmed).toBe(false);
  });
});

describe('phoneAccessStore — local Docker node', () => {
  beforeEach(() => {
    Object.assign(windowContext, { entryId: 'docker-1', isEmbeddedWindow: false, nodeBaseUrl: 'http://localhost:8001' });
    fetchAnswers['http://127.0.0.1:29695/rest/remote-access/network'] = { body: { network: desktopNetwork() } };
  });

  it("composes this computer's addresses with the node's published port and checks them against the Docker node", async () => {
    mockWindowNode({ network: dockerNetwork, nodeId: DOCKER_NODE_ID });
    // CR-001 (CR-001.1): an explicit "read" Serve status with nothing mapped to this node's port, so the preferred
    // port 8443 is confirmed through the real D-4 computation, not through the `unreadable` fallback by accident.
    fetchAnswers['http://127.0.0.1:29695/rest/remote-access/network/tailscale-serve'] = { body: { tailscaleServe: { status: 'read', servedPorts: [] } } };
    statusAt('http://100.101.102.103:8001', DOCKER_NODE_ID);
    statusAt('http://192.168.1.20:8001', DOCKER_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();

    expect(store.kind).toBe('local_container');
    expect(store.readiness.tailscale.address).toBe('http://100.101.102.103:8001');
    expect(store.readiness.local_network.address).toBe('http://192.168.1.20:8001');
    expect(fetchMock).toHaveBeenCalledWith('https://desktop.example-tailnet.ts.net:8443/rest/remote-access/status', expect.anything());
    expect(store.tailscaleServePort).toBe(8443);
    expect(store.tailscaleServePortUnconfirmed).toBe(false);
    expect(store.nodeName).toBe('Docker node 1');
  });

  it('AC-007: an existing Serve mapping on a non-preferred port (8450) is the ready Tailscale candidate', async () => {
    mockWindowNode({ network: dockerNetwork, nodeId: DOCKER_NODE_ID });
    fetchAnswers['http://127.0.0.1:29695/rest/remote-access/network/tailscale-serve'] = {
      body: { tailscaleServe: { status: 'read', servedPorts: [{ port: 8450, localPort: 8001 }] } },
    };
    statusAt('https://desktop.example-tailnet.ts.net:8450', DOCKER_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();

    expect(store.tailscaleServePort).toBe(8450);
    expect(store.tailscaleServePortUnconfirmed).toBe(false);
    expect(store.readiness.tailscale).toEqual({ ready: true, address: 'https://desktop.example-tailnet.ts.net:8450' });
  });

  it('AC-011: an address-like registry name becomes "<computer> — Docker <port>"', async () => {
    nodeEntries[1]!.name = 'http://localhost:8001';
    mockWindowNode({ network: dockerNetwork, nodeId: DOCKER_NODE_ID, tailscaleServe: 'error' });
    const store = usePhoneAccessStore();
    await store.load();

    expect(store.nodeName).toBe('Test Computer — Docker 8001');
  });

  it("keeps the local-network answer on this computer's embedded node", async () => {
    mockWindowNode({ network: dockerNetwork, nodeId: DOCKER_NODE_ID });
    statusAt('http://192.168.1.20:8001', DOCKER_NODE_ID);
    fetchAnswers['PUT http://127.0.0.1:29695/rest/remote-access/network/local-networks/gw_0123456789abcdef'] = { body: { allowed: true } };
    const store = usePhoneAccessStore();
    await store.load();
    store.selectWay('local_network');

    await store.showCode();

    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:29695/rest/remote-access/network/local-networks/gw_0123456789abcdef',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ allowed: true }) }),
    );
    expect(apiServiceMock.put).not.toHaveBeenCalledWith(expect.stringContaining('local-networks'), expect.anything());
    expect(store.codePhase).toBe('shown');
  });

  it("says the node isn't reachable from other devices when no host address reaches it", async () => {
    mockWindowNode({ network: dockerNetwork, nodeId: DOCKER_NODE_ID });
    const store = usePhoneAccessStore();
    await store.load();
    expect(store.blockedReason).toBe('docker_unpublished');
  });
  describe("autobyteus-22 D.2: added at one of this computer's own addresses", () => {
    const addedAt = (baseUrl: string) => {
      nodeEntries[1]!.baseUrl = baseUrl;
      windowContext.nodeBaseUrl = baseUrl;
    };

    it("a Docker node added from its access code (this computer's Tailscale address) is on this computer: Tailscale is ready", async () => {
      addedAt('http://100.101.102.103:8001');
      mockWindowNode({ network: dockerNetwork, nodeId: DOCKER_NODE_ID });
      statusAt('http://100.101.102.103:8001', DOCKER_NODE_ID);
      const store = usePhoneAccessStore();
      await store.load();

      expect(store.kind).toBe('local_container');
      expect(store.readiness.tailscale).toEqual({ ready: true, address: 'http://100.101.102.103:8001' });
      expect(store.blockedReason).toBeNull();
    });

    it('a node in a container on another computer stays remote, with its own facts', async () => {
      addedAt('http://100.70.0.9:8001');
      mockWindowNode({ network: dockerNetwork, nodeId: DOCKER_NODE_ID });
      const store = usePhoneAccessStore();
      await store.load();

      expect(store.kind).toBe('remote');
      expect(store.readiness.tailscale.ready).toBe(false);
    });

    it('AC-015: a non-loopback local_container with Serve ports used elsewhere chooses the first free one', async () => {
      addedAt('http://100.101.102.103:8001'); // this computer's own Tailscale address: no preferred port (D-4 step 1)
      mockWindowNode({ network: dockerNetwork, nodeId: DOCKER_NODE_ID });
      fetchAnswers['http://127.0.0.1:29695/rest/remote-access/network/tailscale-serve'] = {
        body: { tailscaleServe: { status: 'read', servedPorts: [{ port: 443, localPort: null }, { port: 8443, localPort: 9001 }] } },
      };
      statusAt('https://desktop.example-tailnet.ts.net:8444', DOCKER_NODE_ID);
      const store = usePhoneAccessStore();
      await store.load();

      expect(store.tailscaleServePort).toBe(8444);
      expect(store.tailscaleServePortUnconfirmed).toBe(false);
      expect(store.readiness.tailscale).toEqual({ ready: true, address: 'https://desktop.example-tailnet.ts.net:8444' });
    });
  });
});

describe('phoneAccessStore — remote node, Wi-Fi/LAN network refused (D-6, REQ-011)', () => {
  const REMOTE_NODE_ID = 'srv_remote1_0000000000000000000000000000000000';
  const REMOTE_BASE_URL = 'http://192.168.9.50:29695';

  const remoteNetwork = (overrides: Partial<NodeNetwork> = {}): NodeNetwork => ({
    computerName: 'Remote Computer', wslNetworking: null,
    runsInContainer: false,
    configuredBaseUrl: null,
    tailscale: null,
    vpnAddresses: [],
    localNetwork: { networkId: 'gw_remote1', addresses: ['192.168.9.50'], allowed: false },
    ...overrides,
  });

  beforeEach(() => {
    Object.assign(windowContext, { entryId: 'remote-1', isEmbeddedWindow: false, nodeBaseUrl: REMOTE_BASE_URL });
    nodeEntries.push({ id: 'remote-1', name: 'Remote Node', baseUrl: REMOTE_BASE_URL, nodeType: 'remote', createdAt: '2026-03-01T00:00:00.000Z', updatedAt: '' });
  });

  it('AC-016: names the refusal and offers the Allow question, enabled, before the address is confirmed', async () => {
    mockWindowNode({ network: remoteNetwork(), nodeId: REMOTE_NODE_ID });
    refusedAt(REMOTE_BASE_URL);
    const store = usePhoneAccessStore();
    await store.load();

    expect(store.kind).toBe('remote');
    expect(store.readiness.local_network.ready).toBe(false);
    expect(store.localNetworkAllowable).toBe(true);
    // CR-001.1(d): a remote node always keeps port 443 (that computer's default Serve name); no Serve read happens.
    expect(store.tailscaleServePort).toBe(443);
    expect(store.tailscaleServePortUnconfirmed).toBe(false);
  });

  it('AC-017: pressing Allow writes the allow to that node, re-checks, and shows the code once the address answers with its ID', async () => {
    mockWindowNode({ network: remoteNetwork(), nodeId: REMOTE_NODE_ID });
    refusedAt(REMOTE_BASE_URL);
    const store = usePhoneAccessStore();
    await store.load();
    store.selectWay('local_network');
    expect(store.localNetworkAllowable).toBe(true);

    // The node's admission refreshes right after the allow, so the very first re-check round answers.
    statusAt(REMOTE_BASE_URL, REMOTE_NODE_ID);

    await store.showCode();

    expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/network/local-networks/gw_remote1', { allowed: true });
    expect(apiServiceMock.post).toHaveBeenCalledWith('/remote-access/pairing-sessions', expect.objectContaining({
      serverBaseUrl: REMOTE_BASE_URL,
      connectionWay: 'local_network',
      trustedPrivateHttpAcknowledged: true,
    }));
    expect(store.localNetworkAllowed).toBe(true);
    expect(store.codePhase).toBe('shown');
    expect(store.code).toMatchObject({ way: 'local_network', address: REMOTE_BASE_URL });
  });

  it('AC-018: not confirmed within three rounds takes the allow back, shows no code, and says why', async () => {
    mockWindowNode({ network: remoteNetwork(), nodeId: REMOTE_NODE_ID });
    refusedAt(REMOTE_BASE_URL); // stays refused through every re-check
    const store = usePhoneAccessStore();
    await store.load();
    store.selectWay('local_network');

    await store.showCode();

    expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/network/local-networks/gw_remote1', { allowed: true });
    expect(apiServiceMock.put).toHaveBeenLastCalledWith('/remote-access/network/local-networks/gw_remote1', { allowed: false });
    expect(store.localNetworkAllowed).toBe(false);
    expect(store.code).toBeNull();
    expect(store.codePhase).toBe('none');
    expect(store.codeError).toBeTruthy();
  }, 10_000);

  it("AC-019: a timeout, an unreachable address or another node's ID never offers the allow", async () => {
    mockWindowNode({ network: remoteNetwork(), nodeId: REMOTE_NODE_ID });
    // Unmapped: the probe's own fetch rejects ("unreachable"), not a network refusal.
    const store = usePhoneAccessStore();
    await store.load();
    expect(store.readiness.local_network.ready).toBe(false);
    expect(store.localNetworkAllowable).toBe(false);

    // Answers, but with another node's ID: still not a refusal.
    statusAt(REMOTE_BASE_URL, 'srv_other_0000000000000000000000000000000000');
    await store.checkAgain('local_network');
    expect(store.readiness.local_network.ready).toBe(false);
    expect(store.localNetworkAllowable).toBe(false);
  });

  it('AC-020: an already-allowed network answering refused (a moved subnet) offers nothing new', async () => {
    mockWindowNode({
      network: remoteNetwork({ localNetwork: { networkId: 'gw_remote1', addresses: ['192.168.9.50'], allowed: true } }),
      nodeId: REMOTE_NODE_ID,
    });
    refusedAt(REMOTE_BASE_URL);
    const store = usePhoneAccessStore();
    await store.load();

    expect(store.localNetworkAllowed).toBe(true);
    expect(store.readiness.local_network.ready).toBe(false);
    expect(store.localNetworkAllowable).toBe(false);
  });

  it("AC-019: a timeout (not unreachable or another node's ID) never offers the allow", async () => {
    mockWindowNode({ network: remoteNetwork(), nodeId: REMOTE_NODE_ID });
    timeoutAt(REMOTE_BASE_URL);
    const store = usePhoneAccessStore();
    await store.load();

    expect(store.readiness.local_network.ready).toBe(false);
    expect(store.localNetworkAllowable).toBe(false);
  });

  it('AC-017 alternate: still refused on the first re-check round, confirmed on the second (REQ-011)', async () => {
    vi.useFakeTimers();
    mockWindowNode({ network: remoteNetwork(), nodeId: REMOTE_NODE_ID });
    // load()'s own check, then allowThenConfirm's round 0, both still refused; round 1 (after the 1 s delay) confirms.
    fetchAnswers[`${REMOTE_BASE_URL}/rest/remote-access/status`] = [
      { status: 403, body: { code: 'NODE_NETWORK_REFUSED' } },
      { status: 403, body: { code: 'NODE_NETWORK_REFUSED' } },
      { body: { phoneAccessEnabled: true, pairingAvailable: true, nodeId: REMOTE_NODE_ID } },
    ];
    const store = usePhoneAccessStore();
    await store.load();
    store.selectWay('local_network');

    const showCodePromise = store.showCode();
    await vi.advanceTimersByTimeAsync(1_000);
    await showCodePromise;

    expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/network/local-networks/gw_remote1', { allowed: true });
    expect(store.localNetworkAllowed).toBe(true);
    expect(store.codePhase).toBe('shown');
    expect(store.code).toMatchObject({ way: 'local_network', address: REMOTE_BASE_URL });
  });

  it('the first allow write failing shows its error and makes no take-back call', async () => {
    mockWindowNode({ network: remoteNetwork(), nodeId: REMOTE_NODE_ID });
    refusedAt(REMOTE_BASE_URL);
    const store = usePhoneAccessStore();
    await store.load();
    store.selectWay('local_network');
    apiServiceMock.put.mockImplementationOnce(async () => { throw new Error('write failed'); });

    await store.showCode();

    expect(apiServiceMock.put).toHaveBeenCalledTimes(1);
    expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/network/local-networks/gw_remote1', { allowed: true });
    expect(store.localNetworkAllowed).toBe(false);
    expect(store.code).toBeNull();
    expect(store.codePhase).toBe('none');
    expect(store.codeError).toBeTruthy();
  });

  it('the take-back write failing appends its error and leaves the allowed row shown', async () => {
    vi.useFakeTimers();
    mockWindowNode({ network: remoteNetwork(), nodeId: REMOTE_NODE_ID });
    refusedAt(REMOTE_BASE_URL); // stays refused through every re-check
    apiServiceMock.put.mockImplementation(async (url: string, body: { allowed?: boolean }) => {
      if (url === '/remote-access/network/local-networks/gw_remote1' && body.allowed === false) {
        throw new Error('take-back failed');
      }
      return { data: {} };
    });
    const store = usePhoneAccessStore();
    await store.load();
    store.selectWay('local_network');

    const showCodePromise = store.showCode();
    await vi.advanceTimersByTimeAsync(5_000);
    await showCodePromise;

    expect(store.localNetworkAllowed).toBe(true); // the failed take-back leaves the row showing it allowed, not silently
    expect(store.code).toBeNull();
    expect(store.codePhase).toBe('none');
    expect(store.codeError).toContain('take-back failed');
  });
});

describe('792 Windows Phone access', () => {
  const nat = desktopNetwork({ wslNetworking: 'nat', localNetwork: null, tailscale: null });
  const networkId = 'gw_0123456789abcdef';
  const mirrored = (allowed: boolean) => desktopNetwork({
    wslNetworking: 'mirrored', tailscale: null, localNetwork: { addresses: ['192.168.1.20'], networkId, allowed },
  });
  const prior = window.electronAPI;
  afterEach(() => { window.electronAPI = prior; });

  it('uses the setup card on the NAT embedded node', async () => {
    mockWindowNode({ network: nat, nodeId: DESKTOP_NODE_ID });
    const store = usePhoneAccessStore();
    await store.load();
    expect(store.wslNetworking).toBe('nat');
    expect(store.readiness.tailscale.ready).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(store.wslPort).toBe(29695);
    expect(store.localNetworkAllowable).toBe(false);
  });

  it('recommends mirrored Tailscale over allowed Wi-Fi and makes the code without probing either IP', async () => {
    const network = desktopNetwork({
      wslNetworking: 'mirrored', localNetwork: { addresses: ['192.168.1.20'], networkId, allowed: true },
    });
    mockWindowNode({ network, nodeId: DESKTOP_NODE_ID, tailscaleServe: { status: 'unreadable' } });
    const https = 'https://desktop.example-tailnet.ts.net';
    timeoutAt(https);
    const store = usePhoneAccessStore();
    await store.load();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([https + '/rest/remote-access/status']);
    expect(store.recommendedWay).toBe('tailscale');
    expect(store.selectedWay).toBe('tailscale');
    expect(store.tailscaleServePort).toBe(443);
    expect(store.tailscaleHttpsReady).toBe(false);
    await store.showCode();
    expect(apiServiceMock.post).toHaveBeenCalledWith('/remote-access/pairing-sessions', {
      serverBaseUrl: 'http://100.101.102.103:29695', serverName: 'Test Computer',
      connectionWay: 'tailscale', trustedPrivateHttpAcknowledged: true,
    });
    expect(store.codePhase).toBe('shown');
  });

  it('switches from the mirrored IP to Serve on recheck only when the name reaches this node', async () => {
    mockWindowNode({ network: desktopNetwork({ wslNetworking: 'mirrored' }), nodeId: DESKTOP_NODE_ID, tailscaleServe: 'error' });
    const https = 'https://desktop.example-tailnet.ts.net';
    statusAt(https, DOCKER_NODE_ID);
    const store = usePhoneAccessStore();
    await store.load();
    expect(store.readiness.tailscale.address).toBe('http://100.101.102.103:29695');
    statusAt(https, DESKTOP_NODE_ID);
    await store.checkAgain('tailscale');
    expect(store.readiness.tailscale.address).toBe(https);
    expect(store.tailscaleHttpsReady).toBe(true);
  });

  it.each([true, false])('mirrored embedded readiness follows admission, no self probe (allowed=%s)', async allowed => {
    mockWindowNode({ network: mirrored(allowed), nodeId: DESKTOP_NODE_ID });
    const store = usePhoneAccessStore();
    await store.load();
    expect(store.readiness.local_network.ready).toBe(allowed);
    expect(store.localNetworkAllowable).toBe(!allowed);
    expect(store.selectedWay).toBe('local_network');
    await store.showCode();
    expect(store.codePhase).toBe('shown');
    if (!allowed) expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/network/local-networks/' + networkId, { allowed: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([['192.168.1.20', true], ['100.101.102.103', true], ['localhost', true], ['192.168.1.35', false]] as const)(
    'compares Docker at %s with Windows addresses, but never advertises them under NAT', async (host, local) => {
      Object.assign(windowContext, { entryId: 'docker-1', isEmbeddedWindow: false, nodeBaseUrl: 'http://' + host + ':8001' });
      nodeEntries[1].baseUrl = windowContext.nodeBaseUrl;
      window.electronAPI = { getThisComputerAddresses: async () => ({ addresses: ['192.168.1.20', '100.101.102.103'] }) } as any;
      fetchAnswers['http://127.0.0.1:29695/rest/remote-access/network'] = { body: { network: nat } };
      mockWindowNode({ network: dockerNetwork, nodeId: DOCKER_NODE_ID });
      const store = usePhoneAccessStore();
      await store.load();
      expect(store.kind).toBe(local ? 'local_container' : 'remote');
      expect(store.wslNetworking).toBe(local ? 'nat' : null);
      if (local) expect(store.wslPort).toBe(29695); // never the Docker node's port (8001)
      expect(store.recommendedWay).toBeNull();
    });

  it('keeps the identity probe for a remote mirrored node (AR-018)', async () => {
    Object.assign(windowContext, { entryId: 'docker-1', isEmbeddedWindow: false, nodeBaseUrl: 'http://192.168.1.20:8001' });
    nodeEntries[1].baseUrl = windowContext.nodeBaseUrl;
    mockWindowNode({ network: mirrored(true), nodeId: DOCKER_NODE_ID });
    const store = usePhoneAccessStore();
    await store.load();
    expect(store.kind).toBe('remote');
    expect(store.readiness.local_network.ready).toBe(false);
    expect(fetchMock).toHaveBeenCalled();
  });
});
