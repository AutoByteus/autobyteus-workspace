import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { PairedDeviceSummary } from '~/types/remoteAccess';
import type { VpnPhones } from '~/stores/vpnPhonesStore';
import { useExtensionsStore } from '~/stores/extensionsStore';
import PhonesPanel from '../PhonesPanel.vue';
import WslNetworkSetupCard from '../WslNetworkSetupCard.vue';

/**
 * autobyteus-945 (UC-005, REQ-013): Phone Setup on a VPN the owner runs. Synthetic node, addresses, phones and codes;
 * the WireGuard code is a placeholder text, not a key.
 */
const NODE_ID = 'srv_desktop_00000000000000000000000000000000';
const VPN = 'private-network-autobyteus';

const { apiServiceMock, windowContext, nodeEntries, routeQuery, routerMock, ownAddress } = vi.hoisted(() => ({
  apiServiceMock: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  windowContext: { entryId: 'embedded-local', isEmbeddedWindow: true, nodeBaseUrl: 'http://127.0.0.1:29695' },
  nodeEntries: [{ id: 'embedded-local', name: 'Embedded Node', baseUrl: 'http://127.0.0.1:29695', nodeType: 'embedded', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '' }],
  routeQuery: { current: {} as Record<string, string> },
  routerMock: { replace: vi.fn() },
  ownAddress: { current: 'http://10.94.0.1:8000' as string | null },
}));
vi.mock('vue-router', async (original) => ({
  ...(await original<typeof import('vue-router')>()),
  useRoute: () => ({ query: routeQuery.current, hash: '' }),
  useRouter: () => routerMock,
}));
vi.mock('~/services/api', () => ({ default: apiServiceMock }));
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowContext }));
vi.mock('~/stores/nodeStore', () => ({
  useNodeStore: () => ({ nodes: nodeEntries, getEntryById: (id: string) => nodeEntries.find((entry) => entry.id === id) ?? null }),
}));
vi.mock('~/services/qr/qrCodeDataUrlService', () => ({ toQrCodeDataUrl: async () => 'data:image/svg+xml;charset=utf-8,qr' }));
vi.mock('~/utils/phoneAccess/ownNetworkAddress', () => ({ readOwnNetworkAddress: async () => ownAddress.current }));

/** What the node answers; a test changes it as the phone does things. */
let phones: VpnPhones;
let devices: PairedDeviceSummary[];
let phoneAccessEnabled: boolean;
/** Set on the Windows app's node, which runs in WSL. */
let wslNetworking: 'nat' | 'mirrored' | null;

const paired = (id: string, name: string): PairedDeviceSummary => ({
  deviceId: id, displayName: name, clientFacingBaseUrl: 'http://10.94.0.1:8000', connectionWay: 'vpn',
  createdAt: '2026-10-01T00:00:00.000Z', lastSeenAt: new Date().toISOString(), revokedAt: null,
});

const serve = () => {
  apiServiceMock.get.mockImplementation(async (url: string) => {
    if (url === '/private-network/phones') return { data: structuredClone(phones) };
    if (url === '/remote-access/settings') return { data: { settings: { phoneAccessEnabled, updatedAt: '' } } };
    if (url === '/remote-access/status') return { data: { phoneAccessEnabled: true, pairingAvailable: true, nodeId: NODE_ID } };
    if (url === '/remote-access/network/tailscale-serve') return { data: { tailscaleServe: { status: 'unreadable' } } };
    if (url === '/remote-access/network') {
      return { data: { network: { computerName: 'Home Mac', wslNetworking, runsInContainer: false, configuredBaseUrl: null, tailscale: null, vpnAddresses: [], localNetwork: { networkId: 'gw_0123456789abcdef', addresses: [], allowed: false } } } };
    }
    if (url === '/remote-access/devices') return { data: { devices } };
    if (url === '/remote-access/devices/revoked') return { data: { devices: [] } };
    throw new Error(`unexpected GET ${url}`);
  });
  apiServiceMock.put.mockImplementation(async (_url: string, body: { phoneAccessEnabled: boolean }) => {
    phoneAccessEnabled = body.phoneAccessEnabled;
    return { data: { settings: { phoneAccessEnabled, updatedAt: '' } } };
  });
  apiServiceMock.post.mockImplementation(async (url: string, body: { serverBaseUrl?: string; serverName?: string; device?: string }) => {
    if (url === '/private-network/phones') {
      const device = body.device ?? 'dev_phone';
      if (!phones.phones.some((entry) => entry.device === device)) phones.phones.push({ device, name: 'Phone', onNetwork: false, paired: false });
      return { data: { device, qrText: '[Interface]\n# placeholder', expiresAt: null } };
    }
    return {
      data: {
        sessionId: 'pss_00000000000000000000000000000001', qrText: `${body.serverBaseUrl}/mobile?pairing=sample`, mobileUrl: `${body.serverBaseUrl}/mobile?pairing=sample`,
        payload: { version: 1, serverBaseUrl: body.serverBaseUrl, pairingCode: 'sample', expiresAt: new Date(Date.now() + 300_000).toISOString(), serverName: body.serverName },
      },
    };
  });
  apiServiceMock.delete.mockResolvedValue({ data: null });
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('unreachable'); }));
};

/** The node's provider as its Extensions list has it. */
const providerList = (over: Record<string, unknown> = {}) => ({ catalog: 'verified', extensions: [{
  id: VPN, name: 'AutoByteus VPN', description: '', translations: null, provides: 'private-network', networkKind: null,
  state: 'installed', ownerRun: true, needsSetup: false, enabled: true, ready: true, starting: false, message: null, messageTranslations: null, ...over,
}] }) as never;
const setProvider = (over: Record<string, unknown> = {}) => {
  const extensions = useExtensionsStore();
  extensions.list = providerList(over);
  vi.spyOn(extensions, 'refresh').mockResolvedValue();
};
/** What the Extensions list says from the next time it is read. */
const providerBecomes = (over: Record<string, unknown> = {}) => {
  const extensions = useExtensionsStore();
  vi.mocked(extensions.refresh).mockImplementation(async () => { extensions.list = providerList(over); });
};
/** The node cannot list the phones: it answers 502 with `message` until `answer()`. */
const listFails = (message: string) => {
  const answered = apiServiceMock.get.getMockImplementation()!;
  let failing = true;
  apiServiceMock.get.mockImplementation(async (url: string) => {
    if (failing && url === '/private-network/phones') throw { response: { status: 502, data: { message } } };
    return answered(url);
  });
  return { answer: () => { failing = false; } };
};

const mountPanel = async () => {
  const wrapper = mount(PhonesPanel, {
    attachTo: document.body,
    global: { stubs: { NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } },
  });
  await flushPromises();
  return wrapper;
};
/** One round of asking the node again. */
const later = async () => {
  await vi.advanceTimersByTimeAsync(2000);
  await flushPromises();
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  setActivePinia(createPinia());
  vi.clearAllMocks();
  document.body.innerHTML = '';
  routeQuery.current = {};
  routerMock.replace.mockImplementation(async (to: { query: Record<string, string> }) => { routeQuery.current = to.query; });
  ownAddress.current = 'http://10.94.0.1:8000';
  phones = { server: { name: 'Home Mac', here: true, port: 51820 }, phones: [] };
  devices = [];
  phoneAccessEnabled = true;
  wslNetworking = null;
  serve();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('Phone Setup on a VPN the owner runs', () => {
  it('VIS-050/051 its tab carries the VPN\'s name and opens first; the code is made on the press', async () => {
    setProvider();
    const wrapper = await mountPanel();
    const tab = wrapper.get('[data-testid="phone-tab-vpn"]');
    expect(tab.text()).toContain('AutoByteus VPN');
    expect(tab.text()).toContain('Recommended');
    expect(tab.attributes('aria-selected')).toBe('true');
    expect(wrapper.get('[data-testid="phones-subtitle"]').text()).toBe('Connect a phone to Home Mac, at home and away.');
    expect(wrapper.findAll('[data-testid="phone-vpn-steps"] li')).toHaveLength(3);
    expect(apiServiceMock.post).not.toHaveBeenCalled();

    await wrapper.get('[data-testid="phone-vpn-show"]').trigger('click');
    await flushPromises();
    expect(apiServiceMock.post).toHaveBeenCalledWith('/private-network/phones', {});
    expect(wrapper.find('[data-testid="phone-vpn-qr"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="phone-vpn-waiting"]').text()).toBe('Waiting for the phone…');
    wrapper.unmount();
  });

  it('VIS-052/053/055 asked from the VPN\'s page: the code at once, then the phone on the VPN, then connected', async () => {
    routeQuery.current = { way: 'vpn' };
    setProvider();
    const wrapper = await mountPanel();
    expect(apiServiceMock.post).toHaveBeenCalledTimes(1);

    await wrapper.get('[data-testid="phone-vpn-trouble"]').trigger('click');
    expect(wrapper.get('[data-testid="phone-vpn-trouble-list"]').text()).toContain('51820');

    phones.phones[0]!.onNetwork = true;
    await later();
    expect(wrapper.get('[data-testid="phone-vpn-waiting"]').text()).toBe('The phone is on your VPN. Waiting for AutoByteus…');
    expect(wrapper.get('[data-testid="phone-vpn-app-code"]').text()).toBe('AutoByteus asks for a code?');
    expect(wrapper.find('[data-testid="phone-vpn-trouble"]').exists()).toBe(false);

    phones.phones[0]!.paired = true;
    devices = [paired('device_new', 'Phone')];
    await later();
    expect(wrapper.get('[data-testid="phone-vpn-done"]').text()).toContain('Phone is connected to Home Mac.');
    // VIS-055: the phone is in Connected phones at once, not only after the page is opened again.
    expect(wrapper.get('[data-testid="phones-active-list"]').text()).toContain('Phone');
    expect(wrapper.find('[data-testid="phone-vpn-qr"]').exists()).toBe(false);

    await wrapper.get('[data-testid="phone-vpn-another"]').trigger('click');
    await flushPromises();
    expect(apiServiceMock.post).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[data-testid="phone-vpn-qr"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('VIS-054 "AutoByteus asks for a code?" shows Phone Setup\'s own code with the VPN address, and only that one', async () => {
    routeQuery.current = { way: 'vpn' };
    setProvider();
    const wrapper = await mountPanel();
    phones.phones[0]!.onNetwork = true;
    await later();
    await wrapper.get('[data-testid="phone-vpn-app-code"]').trigger('click');
    await flushPromises();
    expect(apiServiceMock.post).toHaveBeenLastCalledWith('/remote-access/pairing-sessions', expect.objectContaining({ serverBaseUrl: 'http://10.94.0.1:8000', connectionWay: 'vpn' }));
    expect(wrapper.find('[data-testid="phone-vpn-qr"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="phone-qr-image"]').exists()).toBe(true);

    devices = [paired('device_new', 'Pixel 9')];
    await later();
    expect(wrapper.get('[data-testid="phone-vpn-done"]').text()).toContain('Pixel 9 is connected to Home Mac.');
    wrapper.unmount();
  });

  it('with Phone access off the button says that it turns it on, also when the page asked for a code', async () => {
    routeQuery.current = { way: 'vpn' };
    phoneAccessEnabled = false;
    setProvider();
    const wrapper = await mountPanel();
    expect(apiServiceMock.post).not.toHaveBeenCalled();
    expect(wrapper.get('[data-testid="phone-vpn-show"]').text()).toBe('Turn on and show QR code');
    await wrapper.get('[data-testid="phone-vpn-show"]').trigger('click');
    await flushPromises();
    expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/settings', { phoneAccessEnabled: true });
    expect(wrapper.find('[data-testid="phone-vpn-qr"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('VIS-056 a computer that joined: phones are added where the VPN runs; one on the VPN gets the usual code', async () => {
    phones = { server: { name: 'Office PC', here: false, port: 51820 }, phones: [] };
    ownAddress.current = 'http://10.94.0.2:8000';
    setProvider();
    const wrapper = await mountPanel();
    expect(wrapper.get('[data-testid="phone-vpn-elsewhere"]').text()).toContain('Office PC');
    expect(wrapper.find('[data-testid="phone-vpn-show"]').exists()).toBe(false);
    await wrapper.get('[data-testid="phone-show-qr"]').trigger('click');
    await flushPromises();
    expect(apiServiceMock.post).toHaveBeenCalledWith('/remote-access/pairing-sessions', expect.objectContaining({ serverBaseUrl: 'http://10.94.0.2:8000', connectionWay: 'vpn' }));
    expect(wrapper.find('[data-testid="phone-qr-image"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('VIS-057 not set up: says so and opens the extension\'s settings', async () => {
    ownAddress.current = null;
    phones = { server: null, phones: [] };
    setProvider({ ready: false, needsSetup: true });
    const wrapper = await mountPanel();
    await wrapper.get('[data-testid="phone-tab-vpn"]').trigger('click');
    await flushPromises();
    expect(wrapper.get('[data-testid="phone-vpn-not-ready"]').text()).toContain('This node is not on the VPN yet.');
    expect(wrapper.get('[data-testid="phone-vpn-open"]').attributes('href')).toBe(`/settings?section=extensions&extension=${VPN}`);
    expect(wrapper.find('[data-testid="phone-vpn-show"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('not ready: the extension\'s own line', async () => {
    ownAddress.current = null;
    phones = { server: null, phones: [] };
    setProvider({ ready: false, message: 'Home Mac does not answer.' });
    const wrapper = await mountPanel();
    await wrapper.get('[data-testid="phone-tab-vpn"]').trigger('click');
    await flushPromises();
    expect(wrapper.get('[data-testid="phone-vpn-not-ready"]').text()).toContain('Home Mac does not answer.');
    wrapper.unmount();
  });

  it('the VPN\'s program does not run: says why, asks again, and can add a phone once the VPN is back', async () => {
    ownAddress.current = null;
    setProvider({ ready: false, message: 'The network program stopped (exit 3).' });
    const node = listFails('The network program stopped (exit 3).');
    const wrapper = await mountPanel();
    await wrapper.get('[data-testid="phone-tab-vpn"]').trigger('click');
    await flushPromises();
    const said = () => wrapper.get('[data-testid="phone-vpn-not-ready"]').text();
    expect(said()).toContain('The network program stopped (exit 3).');
    expect(wrapper.get('[data-testid="phone-vpn-open"]').attributes('href')).toBe(`/settings?section=extensions&extension=${VPN}`);
    await later();
    expect(said()).toContain('The network program stopped (exit 3).');

    // The program runs again: the node lists the phones, but for a moment it is not on the VPN yet.
    node.answer();
    providerBecomes({ ready: false, message: 'Starting…' });
    await later();
    expect(said()).toContain('Starting…');

    providerBecomes();
    ownAddress.current = 'http://10.94.0.1:8000';
    await later();
    expect(wrapper.find('[data-testid="phone-vpn-not-ready"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="phone-vpn-show"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('only the list of phones fails while the extension reports no problem: the node\'s answer, then the tab as usual', async () => {
    setProvider();
    const node = listFails('The node could not answer. Try again.');
    const wrapper = await mountPanel();
    expect(wrapper.get('[data-testid="phone-vpn-not-ready"]').text()).toContain('The node could not answer. Try again.');

    node.answer();
    await later();
    expect(wrapper.find('[data-testid="phone-vpn-show"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('no address from outside: no code is shown, and it says what is missing', async () => {
    setProvider();
    const wrapper = await mountPanel();
    apiServiceMock.post.mockRejectedValueOnce({ response: { status: 409, data: { code: 'noAddress' } } });
    await wrapper.get('[data-testid="phone-vpn-show"]').trigger('click');
    await flushPromises();
    expect(wrapper.get('[data-testid="phone-vpn-not-ready"]').text()).toContain('address');
    expect(wrapper.find('[data-testid="phone-vpn-qr"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('VIS-058/059 a new code for a phone the node knows: two steps, then done', async () => {
    routeQuery.current = { way: 'vpn', renew: 'dev_old' };
    phones.phones = [{ device: 'dev_old', name: 'Pixel 9', onNetwork: false, paired: true }];
    setProvider();
    const wrapper = await mountPanel();
    expect(apiServiceMock.post).toHaveBeenCalledWith('/private-network/phones', { device: 'dev_old' });
    expect(wrapper.findAll('[data-testid="phone-vpn-steps"] li')).toHaveLength(2);
    expect(wrapper.get('[data-testid="phone-vpn-steps"]').text()).toContain('Pixel 9');

    phones.phones[0]!.onNetwork = true;
    await later();
    expect(wrapper.get('[data-testid="phone-vpn-renewed"]').text()).toContain('Pixel 9');
    wrapper.unmount();
  });
});

/** "Add a phone" and "New code" on the VPN's page open Phone Setup with the request in the address. */
describe('A press on the VPN\'s page makes one code', () => {
  const codes = () => apiServiceMock.post.mock.calls.filter(([url]) => url === '/private-network/phones').map(([, body]) => body);
  const press = (query: Record<string, string>) => { routeQuery.current = { nodeTab: 'phoneSetup', way: 'vpn', ...query }; };
  const knownPhone = () => { phones.phones = [{ device: 'dev_old', name: 'Pixel 9', onNetwork: false, paired: true }]; };
  const tailscaleTabAndBack = async (wrapper: Awaited<ReturnType<typeof mountPanel>>) => {
    await wrapper.get('[data-testid="phone-tab-tailscale"]').trigger('click');
    await flushPromises();
    await wrapper.get('[data-testid="phone-tab-vpn"]').trigger('click');
    await flushPromises();
  };
  /** The Nodes page's own tabs, or a reload: the panel is made anew, with the address as it is then. */
  const openedAgain = async (wrapper: Awaited<ReturnType<typeof mountPanel>>) => {
    wrapper.unmount();
    return mountPanel();
  };

  it('"New code", the phone is back, then another tab and back, then the panel again: no other code', async () => {
    press({ renew: 'dev_old' });
    knownPhone();
    setProvider();
    let wrapper = await mountPanel();
    phones.phones[0]!.onNetwork = true;
    await later();
    expect(wrapper.find('[data-testid="phone-vpn-renewed"]').exists()).toBe(true);
    await tailscaleTabAndBack(wrapper);
    expect(codes()).toEqual([{ device: 'dev_old' }]);
    wrapper = await openedAgain(wrapper);
    expect(codes()).toEqual([{ device: 'dev_old' }]);
    expect(wrapper.find('[data-testid="phone-vpn-qr"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('"Add a phone", the phone is connected, then another tab and back, then the panel again: no other code', async () => {
    press({});
    setProvider();
    let wrapper = await mountPanel();
    phones.phones[0]!.onNetwork = true; phones.phones[0]!.paired = true;
    devices = [paired('device_new', 'Phone')];
    await later();
    expect(wrapper.find('[data-testid="phone-vpn-done"]').exists()).toBe(true);
    await tailscaleTabAndBack(wrapper);
    wrapper = await openedAgain(wrapper);
    expect(codes()).toEqual([{}]);
    wrapper.unmount();
  });

  it('takes the request out of the address and keeps the Nodes page\'s tab', async () => {
    press({ renew: 'dev_old' });
    knownPhone();
    setProvider();
    const wrapper = await mountPanel();
    expect(routeQuery.current).toEqual({ nodeTab: 'phoneSetup' });
    wrapper.unmount();
  });

  it('a later press works, for the same phone too', async () => {
    knownPhone();
    setProvider();
    press({ renew: 'dev_old' });
    (await mountPanel()).unmount();
    press({ renew: 'dev_old' });
    const wrapper = await mountPanel();
    expect(codes()).toEqual([{ device: 'dev_old' }, { device: 'dev_old' }]);
    expect(wrapper.find('[data-testid="phone-vpn-qr"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('a press on a panel that still knows the last visit: one code, and it stays on screen', async () => {
    knownPhone();
    setProvider();
    (await mountPanel()).unmount();
    expect(codes()).toEqual([]);
    press({ renew: 'dev_old' });
    const wrapper = await mountPanel();
    expect(codes()).toEqual([{ device: 'dev_old' }]);
    expect(wrapper.find('[data-testid="phone-vpn-qr"]').exists()).toBe(true);
    wrapper.unmount();
  });
});

/** autobyteus-945 AC-014 (D-13): the Windows app's node runs in WSL. It only joins a VPN, so its phones are on it already. */
describe('Phone Setup on a Windows computer that joined a VPN', () => {
  const VPN_ADDRESS = 'http://10.94.0.2:8000';
  beforeEach(() => {
    wslNetworking = 'nat';
    phones = { server: { name: 'Office PC', here: false, port: 51820 }, phones: [] };
    ownAddress.current = VPN_ADDRESS;
  });
  const codeForTheVpn = async (wrapper: Awaited<ReturnType<typeof mountPanel>>) => {
    await wrapper.get('[data-testid="phone-show-qr"]').trigger('click');
    await flushPromises();
    expect(apiServiceMock.post).toHaveBeenCalledWith('/remote-access/pairing-sessions', expect.objectContaining({ serverBaseUrl: VPN_ADDRESS, connectionWay: 'vpn' }));
    expect(wrapper.find('[data-testid="phone-qr-image"]').exists()).toBe(true);
  };
  const reload = async (wrapper: Awaited<ReturnType<typeof mountPanel>>) => {
    wrapper.findComponent(WslNetworkSetupCard).vm.$emit('reload');
    await flushPromises();
  };
  /** The node is not on the VPN yet: its program does not run, or it runs and is still joining. */
  const notYet = (how: 'the program does not run' | 'the VPN is still starting') => {
    ownAddress.current = null;
    setProvider({ ready: false, message: 'Starting…' });
    if (how === 'the program does not run') return listFails('The network program stopped (exit 3).');
    const server = phones.server;
    phones.server = null;
    return { answer: () => { phones.server = server; } };
  };
  const becomesReady = async (node: { answer: () => void }) => {
    node.answer();
    providerBecomes();
    ownAddress.current = VPN_ADDRESS;
    await later();
  };

  it('with NAT networking the VPN stands above the card for other devices, under its name, with the usual code', async () => {
    setProvider();
    const wrapper = await mountPanel();
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false);
    const block = wrapper.get('[data-testid="phone-panel-vpn"]');
    const title = wrapper.get(`#${block.attributes('aria-labelledby')}`);
    expect(title.text()).toBe('AutoByteus VPN');
    expect(title.element.tagName).toBe('H4');
    expect(block.attributes('role')).toBe('region');
    const card = wrapper.get('[data-testid="wsl-setup-card"]');
    expect(block.element.compareDocumentPosition(card.element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(wrapper.get('[data-testid="phone-vpn-elsewhere"]').text()).toContain('Office PC');
    await codeForTheVpn(wrapper);
    wrapper.unmount();
  });

  it.each(['the program does not run', 'the VPN is still starting'] as const)('when %s as the panel opens, the code is for the VPN once it is ready', async (how) => {
    const node = notYet(how);
    const wrapper = await mountPanel();
    expect(wrapper.find('[data-testid="phone-show-qr"]').exists()).toBe(false);
    await becomesReady(node);
    await codeForTheVpn(wrapper);
    wrapper.unmount();
  });

  it.each(['the program does not run', 'the VPN is still starting'] as const)('when %s as the card reloads the panel, the VPN is selected again', async (how) => {
    setProvider();
    const wrapper = await mountPanel();
    const node = notYet(how);
    providerBecomes({ ready: false, message: 'Starting…' });
    await reload(wrapper);
    await becomesReady(node);
    await codeForTheVpn(wrapper);
    wrapper.unmount();
  });

  it('not on a VPN yet: says so above the card; without a VPN the card stands alone', async () => {
    ownAddress.current = null;
    phones = { server: null, phones: [] };
    setProvider({ ready: false, needsSetup: true });
    const wrapper = await mountPanel();
    expect(wrapper.get('[data-testid="phone-vpn-not-ready"]').text()).toContain('This node is not on the VPN yet.');
    expect(wrapper.find('[data-testid="wsl-setup-card"]').exists()).toBe(true);
    wrapper.unmount();

    setProvider({ enabled: false });
    const without = await mountPanel();
    expect(without.find('[data-testid="phone-panel-vpn"]').exists()).toBe(false);
    expect(without.find('[data-testid="wsl-setup-card"]').exists()).toBe(true);
    without.unmount();
  });

  it('with mirrored networking the tabs are as elsewhere and the VPN opens first', async () => {
    wslNetworking = 'mirrored';
    setProvider();
    const wrapper = await mountPanel();
    expect(wrapper.find('[data-testid="wsl-setup-card"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="phone-tab-vpn"]').attributes('aria-selected')).toBe('true');
    const block = wrapper.get('[data-testid="phone-panel-vpn"]');
    expect(block.attributes('role')).toBe('tabpanel');
    expect(block.attributes('aria-labelledby')).toBe('phone-tab-vpn');
    expect(block.find('h4').exists()).toBe(false);
    await codeForTheVpn(wrapper);
    wrapper.unmount();
  });
});
