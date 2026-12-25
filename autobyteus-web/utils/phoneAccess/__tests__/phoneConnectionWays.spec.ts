import { describe, expect, it } from 'vitest';
import type { NodeNetwork } from '~/types/remoteAccess';
import {
  addressesToProbe,
  blockedReason,
  composeConnectionWays,
  httpAcknowledgedFor,
  readinessFromChecks,
  recognizeNodeKind,
  recommendedWay,
  thisComputerAddressesOf,
  wifiAllowOffer,
} from '../phoneConnectionWays';

// Synthetic facts; none belongs to a real machine.
const network = (overrides: Partial<NodeNetwork> = {}): NodeNetwork => ({
  computerName: 'Test Computer', wslNetworking: null,
  runsInContainer: false,
  configuredBaseUrl: null,
  tailscale: null,
  vpnAddresses: [],
  localNetwork: null,
  ...overrides,
});

const containerFacts = (overrides: Partial<NodeNetwork> = {}): NodeNetwork => network({
  runsInContainer: true,
  localNetwork: { networkId: 'this-computer', addresses: [], allowed: false },
  ...overrides,
});

const host = network({
  tailscale: { address: '100.101.102.103', dnsName: 'desktop.example-tailnet.ts.net' },
  vpnAddresses: ['10.8.0.2'],
  localNetwork: { networkId: 'gw_0123456789abcdef', addresses: ['192.168.1.20', '10.0.0.5'], allowed: true },
});

describe('phoneConnectionWays', () => {
  it('recognises the three node kinds', () => {
    const thisComputerAddresses = thisComputerAddressesOf(host);
    const kind = (isEmbeddedEntry: boolean, targetBaseUrl: string, targetNetwork: NodeNetwork) =>
      recognizeNodeKind({ isEmbeddedEntry, targetBaseUrl, targetNetwork, thisComputerAddresses });
    expect(kind(true, 'http://127.0.0.1:29695', host)).toBe('embedded');
    expect(kind(false, 'http://localhost:8001', containerFacts())).toBe('local_container');
    expect(kind(false, 'http://192.168.1.50:8001', containerFacts())).toBe('remote');
    expect(kind(false, 'http://localhost:29700', host)).toBe('remote');
  });

  it("autobyteus-22 D.2: a node in a container at one of this computer's own addresses is on this computer", () => {
    expect(thisComputerAddressesOf(host)).toEqual(['100.101.102.103', '192.168.1.20', '10.0.0.5', '10.8.0.2']);
    expect(thisComputerAddressesOf(null)).toEqual([]);
    const kind = (targetBaseUrl: string, targetNetwork: NodeNetwork, thisComputerAddresses = thisComputerAddressesOf(host)) =>
      recognizeNodeKind({ isEmbeddedEntry: false, targetBaseUrl, targetNetwork, thisComputerAddresses });
    // Added from its access code: this computer's Tailscale address; or its LAN or VPN address.
    expect(kind('http://100.101.102.103:8001', containerFacts())).toBe('local_container');
    expect(kind('http://192.168.1.20:8002', containerFacts())).toBe('local_container');
    expect(kind('http://10.8.0.2:8001', containerFacts())).toBe('local_container');
    // Unchanged (AC-D2b): a loopback address; a container on another computer; a node on this computer's address that
    // does not run in a container; no report of this computer's addresses.
    expect(kind('http://127.0.0.1:8001', containerFacts(), [])).toBe('local_container');
    expect(kind('http://100.70.0.9:8001', containerFacts())).toBe('remote');
    expect(kind('http://192.168.1.20:29700', network())).toBe('remote');
    expect(kind('http://100.101.102.103:8001', containerFacts(), [])).toBe('remote');
  });

  it("desktop's own node: its facts with its port, https name first", () => {
    const composed = composeConnectionWays({
      kind: 'embedded',
      targetBaseUrl: 'http://127.0.0.1:29695',
      targetNetwork: network({ ...host, configuredBaseUrl: 'https://autobyteus.example.com' }),
      tailscaleHttpsPort: 443,
    });
    expect(composed.candidates).toEqual({
      company_address: ['https://autobyteus.example.com'],
      tailscale: ['https://desktop.example-tailnet.ts.net', 'http://100.101.102.103:29695'],
      vpn: ['http://10.8.0.2:29695'],
      local_network: ['http://192.168.1.20:29695', 'http://10.0.0.5:29695'],
    });
    expect(composed.localNetwork).toEqual({ networkId: 'gw_0123456789abcdef', allowed: true, keeper: 'embedded' });
  });

  it("local Docker node: this computer's facts with the node's published port and its own Serve port", () => {
    const composed = composeConnectionWays({
      kind: 'local_container',
      targetBaseUrl: 'http://localhost:8001',
      targetNetwork: containerFacts({ configuredBaseUrl: 'https://docker.example.com' }),
      hostNetwork: host,
      tailscaleHttpsPort: 8443,
    });
    expect(composed.candidates).toEqual({
      company_address: ['https://docker.example.com'],
      tailscale: ['https://desktop.example-tailnet.ts.net:8443', 'http://100.101.102.103:8001'],
      vpn: ['http://10.8.0.2:8001'],
      local_network: ['http://192.168.1.20:8001', 'http://10.0.0.5:8001'],
    });
    expect(composed.localNetwork.keeper).toBe('embedded');
  });

  it('remote node: its own facts plus the address the desktop reaches it at, without repeats', () => {
    const remote = network({
      tailscale: { address: '100.90.1.2', dnsName: null },
      localNetwork: { networkId: 'gw_fedcba9876543210', addresses: ['192.168.1.50'], allowed: false },
    });
    const composed = composeConnectionWays({ kind: 'remote', targetBaseUrl: 'http://192.168.1.50:29695', targetNetwork: remote, tailscaleHttpsPort: 443 });
    expect(composed.candidates.tailscale).toEqual(['http://100.90.1.2:29695']);
    expect(composed.candidates.local_network).toEqual(['http://192.168.1.50:29695']);
    expect(composed.localNetwork).toEqual({ networkId: 'gw_fedcba9876543210', allowed: false, keeper: 'target' });

    const viaTailnet = composeConnectionWays({ kind: 'remote', targetBaseUrl: 'http://100.90.1.2:29695', targetNetwork: remote, tailscaleHttpsPort: 443 });
    expect(viaTailnet.candidates.tailscale).toEqual(['http://100.90.1.2:29695']);
    expect(viaTailnet.candidates.local_network).toEqual(['http://192.168.1.50:29695']);
  });

  it('remote node in a container: ways only from the address the desktop uses, classified by its host', () => {
    const facts = containerFacts({ localNetwork: { networkId: 'this-computer', addresses: [], allowed: true } });
    const viaLan = composeConnectionWays({ kind: 'remote', targetBaseUrl: 'http://192.168.1.60:8001', targetNetwork: facts, tailscaleHttpsPort: 443 });
    expect(viaLan.candidates.local_network).toEqual(['http://192.168.1.60:8001']);
    expect(viaLan.localNetwork).toEqual({ networkId: 'this-computer', allowed: true, keeper: 'target' });

    expect(composeConnectionWays({ kind: 'remote', targetBaseUrl: 'https://box.example-tailnet.ts.net', targetNetwork: facts, tailscaleHttpsPort: 443 }).candidates.tailscale)
      .toEqual(['https://box.example-tailnet.ts.net']);
    expect(composeConnectionWays({ kind: 'remote', targetBaseUrl: 'https://autobyteus.example.com', targetNetwork: facts, tailscaleHttpsPort: 443 }).candidates.company_address)
      .toEqual(['https://autobyteus.example.com']);
    expect(composeConnectionWays({ kind: 'remote', targetBaseUrl: 'http://100.70.0.9:8001', targetNetwork: facts, tailscaleHttpsPort: 443 }).candidates.local_network)
      .toEqual(['http://100.70.0.9:8001']);
    expect(composeConnectionWays({ kind: 'remote', targetBaseUrl: 'http://office-mac.local:8001', targetNetwork: facts, tailscaleHttpsPort: 443 }).candidates.local_network)
      .toEqual(['http://office-mac.local:8001']);
    const publicHttp = composeConnectionWays({ kind: 'remote', targetBaseUrl: 'http://203.0.113.9:8001', targetNetwork: facts, tailscaleHttpsPort: 443 }).candidates;
    expect(Object.values(publicHttp).flat()).toEqual([]);
  });

  describe('Windows mirrored networking', () => {
    const mirrored = network({ ...host, wslNetworking: 'mirrored' });
    const targetBaseUrl = 'http://127.0.0.1:29695';
    const http = 'http://100.101.102.103:29695';
    const https = 'https://desktop.example-tailnet.ts.net:8443';

    it('checks Serve, company and VPN but not the mirrored IPs; prefers reached Serve over the reported IP', () => {
      const ways = composeConnectionWays({
        kind: 'embedded', targetBaseUrl, tailscaleHttpsPort: 8443,
        targetNetwork: { ...mirrored, configuredBaseUrl: 'https://company.example.com' },
      });
      expect(addressesToProbe(ways)).toEqual(['https://company.example.com', https, 'http://10.8.0.2:29695']);
      const fallback = readinessFromChecks(ways.candidates, new Set(), ways);
      expect(fallback.tailscale).toEqual({ ready: true, address: http });
      expect(fallback.local_network).toEqual({ ready: true, address: 'http://192.168.1.20:29695' });
      expect(recommendedWay(fallback)).toBe('tailscale');
      expect(readinessFromChecks(ways.candidates, new Set([https]), ways).tailscale)
        .toEqual({ ready: true, address: https });
    });

    it('uses the IP without a Serve name, but never invents Tailscale when the node reports none', () => {
      for (const tailscale of [{ address: '100.101.102.103', dnsName: null }, null]) {
        const ways = composeConnectionWays({
          kind: 'embedded', targetBaseUrl, tailscaleHttpsPort: 443, targetNetwork: { ...mirrored, tailscale },
        });
        expect(addressesToProbe(ways)).toEqual(['http://10.8.0.2:29695']);
        const readiness = readinessFromChecks(ways.candidates, new Set(), ways);
        expect(readiness.tailscale).toEqual({ ready: Boolean(tailscale), address: tailscale ? http : null });
        expect(recommendedWay(readiness)).toBe(tailscale ? 'tailscale' : 'local_network');
      }
    });

    it.each([
      { kind: 'embedded', targetNetwork: host },
      { kind: 'local_container', targetNetwork: containerFacts() },
      { kind: 'remote', targetNetwork: mirrored },
    ] as const)('still requires a successful probe for $kind outside the PC’s own mirrored node', ({ kind, targetNetwork }) => {
      const ways = composeConnectionWays({
        kind, targetBaseUrl: kind === 'remote' ? http : targetBaseUrl, targetNetwork,
        hostNetwork: mirrored, tailscaleHttpsPort: 443,
      });
      expect(addressesToProbe(ways)).toEqual([
        'https://desktop.example-tailnet.ts.net', http, 'http://10.8.0.2:29695',
        'http://192.168.1.20:29695', 'http://10.0.0.5:29695',
      ]);
      const failed = readinessFromChecks(ways.candidates, new Set(), ways);
      expect(failed.tailscale.ready).toBe(false);
      expect(failed.local_network.ready).toBe(false);
      expect(readinessFromChecks(ways.candidates, new Set([http]), ways).tailscale.address).toBe(http);
    });
  });

  it('readiness takes the first checked candidate; the recommendation follows company, Tailscale, VPN, local network', () => {
    const candidates = {
      company_address: ['https://autobyteus.example.com'],
      tailscale: ['https://desktop.example-tailnet.ts.net', 'http://100.101.102.103:29695'],
      vpn: [],
      local_network: ['http://192.168.1.20:29695'],
    };
    const readiness = readinessFromChecks(candidates, new Set(['http://100.101.102.103:29695', 'http://192.168.1.20:29695']));
    expect(readiness.tailscale).toEqual({ ready: true, address: 'http://100.101.102.103:29695' });
    expect(readiness.company_address.ready).toBe(false);
    expect(recommendedWay(readiness)).toBe('tailscale');
    expect(recommendedWay(readinessFromChecks(candidates, new Set(['https://autobyteus.example.com', 'http://192.168.1.20:29695']))))
      .toBe('company_address');
  });

  it("autobyteus-945: the node's address on a VPN its owner runs is the VPN way, ready without a check", () => {
    const own = 'http://10.94.0.1:8000';
    const ways = composeConnectionWays({ kind: 'embedded', targetBaseUrl: 'http://127.0.0.1:29695', targetNetwork: host, tailscaleHttpsPort: 443, ownNetworkAddress: own });
    expect(ways.candidates.vpn).toEqual([own]);
    expect(addressesToProbe(ways)).not.toContain(own);
    expect(addressesToProbe(ways)).not.toContain('http://10.8.0.2:29695');
    expect(readinessFromChecks(ways.candidates, new Set(), ways).vpn).toEqual({ ready: true, address: own });
    // A window that reaches the node over that VPN adds no second way for the address.
    const overIt = composeConnectionWays({ kind: 'remote', targetBaseUrl: own, targetNetwork: containerFacts(), tailscaleHttpsPort: 443, ownNetworkAddress: own });
    expect(Object.values(overIt.candidates).flat()).toEqual([own]);
  });

  it('blocked: no network when there is no candidate; a Docker node unreachable when this computer has ways', () => {
    const none = readinessFromChecks({ company_address: [], tailscale: [], vpn: [], local_network: [] }, new Set());
    const empty = composeConnectionWays({ kind: 'embedded', targetBaseUrl: 'http://127.0.0.1:29695', targetNetwork: network(), tailscaleHttpsPort: 443 });
    expect(blockedReason('embedded', empty, none)).toBe('no_network');
    const docker = composeConnectionWays({ kind: 'local_container', targetBaseUrl: 'http://localhost:8001', targetNetwork: containerFacts(), hostNetwork: host, tailscaleHttpsPort: 8443 });
    expect(blockedReason('local_container', docker, readinessFromChecks(docker.candidates, new Set()))).toBe('docker_unpublished');
    expect(blockedReason('local_container', docker, readinessFromChecks(docker.candidates, new Set(['http://10.8.0.2:8001'])))).toBeNull();
  });

  it('acknowledges plain HTTP for Tailscale, VPN and company addresses, and for the local network only once allowed', () => {
    expect(httpAcknowledgedFor('tailscale', false)).toBe(true);
    expect(httpAcknowledgedFor('vpn', false)).toBe(true);
    expect(httpAcknowledgedFor('company_address', false)).toBe(true);
    expect(httpAcknowledgedFor('local_network', false)).toBe(false);
    expect(httpAcknowledgedFor('local_network', true)).toBe(true);
  });

  describe('wifiAllowOffer (D-6, REQ-011, AC-016…AC-020)', () => {
    const remote = network({
      localNetwork: { networkId: 'gw_remote1', addresses: ['192.168.9.50'], allowed: false },
    });
    const composed = () => composeConnectionWays({
      kind: 'remote',
      targetBaseUrl: 'http://192.168.9.50:29695',
      targetNetwork: remote,
      tailscaleHttpsPort: 443,
    });
    const notReady = () => readinessFromChecks(composed().candidates, new Set());
    const ready = () => readinessFromChecks(composed().candidates, new Set(['http://192.168.9.50:29695']));

    it('AC-016: offers the candidate that actually answered the refusal', () => {
      const offer = wifiAllowOffer({
        composed: composed(),
        readiness: notReady(),
        networkRefusedAddresses: new Set(['http://192.168.9.50:29695']),
      });
      expect(offer).toEqual({ address: 'http://192.168.9.50:29695' });
    });

    it('AC-019: a timeout, an unreachable address or another node answering never offers it', () => {
      expect(wifiAllowOffer({ composed: composed(), readiness: notReady(), networkRefusedAddresses: new Set() })).toBeNull();
    });

    it('AC-020: nothing is offered once local_network is already ready', () => {
      expect(wifiAllowOffer({
        composed: composed(),
        readiness: ready(),
        networkRefusedAddresses: new Set(['http://192.168.9.50:29695']),
      })).toBeNull();
    });

    it('AC-020: nothing is offered once the network is already marked allowed', () => {
      const allowed = network({ localNetwork: { networkId: 'gw_remote1', addresses: ['192.168.9.50'], allowed: true } });
      const allowedComposed = composeConnectionWays({ kind: 'remote', targetBaseUrl: 'http://192.168.9.50:29695', targetNetwork: allowed, tailscaleHttpsPort: 443 });
      expect(wifiAllowOffer({
        composed: allowedComposed,
        readiness: readinessFromChecks(allowedComposed.candidates, new Set()),
        networkRefusedAddresses: new Set(['http://192.168.9.50:29695']),
      })).toBeNull();
    });
  });
});
