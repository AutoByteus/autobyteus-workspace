import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { PairedDeviceSummary } from '~/types/remoteAccess';
import type { VpnPhone, VpnPhones } from '~/types/vpnPhones';
import { useExtensionsStore } from '~/stores/extensionsStore';
import { usePhoneAccessStore } from '~/stores/phoneAccessStore';
import PhonesPanel from '../PhonesPanel.vue';
import WslNetworkSetupCard from '../WslNetworkSetupCard.vue';

/**
 * autobyteus-945, autobyteus-951 (UIS-003): Phone Setup on a VPN the owner runs. The tab says which step comes next and
 * shows AutoByteus's code only; the WireGuard code is on the VPN's own page. Synthetic node, addresses, phones, codes.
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
  // The only code this tab makes is AutoByteus's own.
  apiServiceMock.post.mockImplementation(async (url: string, body: { serverBaseUrl: string; serverName?: string }) => {
    if (url !== '/remote-access/pairing-sessions') throw new Error(`unexpected POST ${url}`);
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
  phones = { server: { name: 'Home Mac', here: true, port: 51820 }, outdated: false, phones: [] };
  devices = [];
  phoneAccessEnabled = true;
  wslNetworking = null;
  serve();
});
afterEach(() => {
  vi.useRealTimers();
});

const phone = (device: string, name: string, state: VpnPhone['state'], isPaired = false): VpnPhone => ({ device, name, state, paired: isPaired });
const has = (names: string) => `[data-testid="${names}"]`;
const settingsLink = `/settings?section=extensions&extension=${VPN}`;
type Panel = Awaited<ReturnType<typeof mountPanel>>;
const line = (wrapper: Panel) => wrapper.get(has('phone-vpn-line')).text();
const showQr = async (wrapper: Panel) => {
  await wrapper.get(has('phone-show-qr')).trigger('click');
  await flushPromises();
};
const codeRequests = () => apiServiceMock.post.mock.calls.filter(([url]) => url === '/remote-access/pairing-sessions').length;

describe('Phone Setup on a VPN the owner runs', () => {
  it('VIS-020 its tab carries the VPN\'s name and opens first; with no phone it leads to Add a phone', async () => {
    setProvider();
    const wrapper = await mountPanel();
    const tab = wrapper.get(has('phone-tab-vpn'));
    expect(tab.text()).toContain('AutoByteus VPN');
    expect(tab.text()).toContain('Recommended');
    expect(tab.attributes('aria-selected')).toBe('true');
    expect(wrapper.get(has('phones-subtitle')).text()).toBe('Connect a phone to Home Mac, at home and away.');
    expect(line(wrapper)).toBe('No phone is on your VPN yet.');
    expect(wrapper.get(has('phone-vpn-add')).text()).toBe('Add a phone');
    expect(wrapper.get(has('phone-vpn-add')).attributes('href')).toBe(`${settingsLink}&add=phone`);
    expect(wrapper.find(has('phone-show-qr')).exists()).toBe(false);
    expect(apiServiceMock.post).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('VIS-021/022/024 a phone waits for AutoByteus: its code as step 2, then the phone is named as it connects', async () => {
    phones.phones = [phone('dev_1', 'Phone', 'connected')];
    devices = [paired('device_old', 'Old iPhone')];
    setProvider();
    const wrapper = await mountPanel();
    expect(line(wrapper)).toBe('The phone is on your VPN. Now connect AutoByteus on it.');
    expect(wrapper.get(has('phone-show-qr')).text()).toBe('Show QR code');
    expect(apiServiceMock.post).not.toHaveBeenCalled();

    await showQr(wrapper);
    expect(apiServiceMock.post).toHaveBeenCalledWith('/remote-access/pairing-sessions', expect.objectContaining({ serverBaseUrl: 'http://10.94.0.1:8000', connectionWay: 'vpn' }));
    const code = wrapper.get(has('phone-code'));
    expect(code.get(has('phone-vpn-step')).text()).toBe('Step 2 of 2');
    expect(code.get('h4').text()).toBe('Connect AutoByteus');
    expect(code.get(has('phone-code-caption')).text()).toBe('Scan with AutoByteus');
    expect(code.get(has('phone-vpn-steps')).text()).toContain('No app yet? Scan with the phone’s camera to connect in the browser.');
    expect(code.get(has('phone-vpn-steps')).text()).toContain('or tap Connect if it shows Home Mac.');
    expect(code.find(has('phone-code-timer')).exists()).toBe(true);
    expect(code.find(has('phone-code-footnote')).exists()).toBe(false);
    await code.get(has('phone-vpn-trouble')).trigger('click');
    expect(code.get(has('phone-vpn-trouble')).text()).toBe('The phone can’t reach Home Mac?');
    expect(code.get(has('phone-vpn-trouble-text')).findAll('li').map((item) => item.text())).toEqual([
      'Leave the switch in WireGuard on, and don’t open Tailscale.', 'In AutoByteus, tap Scan again and scan this code.',
    ]);
    await code.get(has('phone-about-code-toggle')).trigger('click');
    expect(code.find(has('phone-about-code-toggle-text')).exists()).toBe(true);

    phones.phones[0] = phone('dev_1', 'Pixel 9', 'connected', true);
    devices = [...devices, paired('device_new', 'Pixel 9')];
    await later();
    expect(line(wrapper)).toBe('Pixel 9 is connected to Home Mac.');
    expect(wrapper.find(has('phone-code')).exists()).toBe(false);
    // Its row is under Connected phones at once, and its one-time code is discarded.
    expect(wrapper.get(has('phones-active-list')).text()).toContain('Pixel 9');
    expect(apiServiceMock.delete).toHaveBeenCalled();
    expect(wrapper.get(has('phone-vpn-another')).attributes('href')).toBe(`${settingsLink}&add=phone`);
    expect(wrapper.get(has('phone-show-qr')).text()).toBe('Show QR code');
    wrapper.unmount();
  });

  it('names only a phone that connects over the VPN while the tab is open', async () => {
    devices = [paired('device_old', 'Old iPhone')];
    setProvider();
    const wrapper = await mountPanel();
    await later();
    expect(line(wrapper)).toBe('No phone is on your VPN yet.');
    devices = [...devices, { ...paired('device_lan', 'Galaxy S24'), connectionWay: 'local_network' }];
    await later();
    expect(line(wrapper)).toBe('No phone is on your VPN yet.');
    // A phone that connected by itself (its app offered this computer).
    devices = [...devices, paired('device_tap', 'Pixel 8')];
    await later();
    expect(line(wrapper)).toBe('Pixel 8 is connected to Home Mac.');
    wrapper.unmount();
  });

  it('VIS-026/027/028 says the first of these that is true for any phone, and names what it must', async () => {
    phones.phones = [phone('dev_1', 'Pixel 9', 'connected'), phone('dev_2', 'Pixel 8', 'old', true), phone('dev_3', 'Galaxy S24', 'away', true)];
    setProvider();
    const wrapper = await mountPanel();
    expect(line(wrapper)).toBe('The phone is on your VPN. Now connect AutoByteus on it.');

    phones.phones[0] = phone('dev_1', 'Pixel 9', 'connected', true);
    await later();
    expect(line(wrapper)).toBe('Pixel 8 needs a new WireGuard code.');
    expect(wrapper.get(has('phone-vpn-new-code')).text()).toBe('New code');
    expect(wrapper.get(has('phone-vpn-new-code')).attributes('href')).toBe(`${settingsLink}&renew=dev_2`);
    expect(wrapper.find(has('phone-show-qr')).exists()).toBe(false);

    phones.phones[1] = phone('dev_2', 'Pixel 8', 'connected', true);
    await later();
    expect(line(wrapper)).toBe('Galaxy S24 is not on your VPN now. Turn on the switch in WireGuard on it.');
    expect(wrapper.get(has('phone-vpn-another')).attributes('href')).toBe(`${settingsLink}&add=phone`);
    expect(wrapper.find(has('phone-show-qr')).exists()).toBe(false);
    phones.phones[1] = phone('dev_2', 'Pixel 8', 'away', true);
    await later();
    expect(line(wrapper)).toBe('Pixel 8 and Galaxy S24 are not on your VPN now. Turn on the switch in WireGuard on them.');

    phones.phones = [phone('dev_1', 'Pixel 9', 'connected', true), phone('dev_2', 'Pixel 8', 'connected', true)];
    await later();
    expect(line(wrapper)).toBe('Pixel 9 and Pixel 8 are connected to Home Mac.');
    expect(wrapper.find(has('phone-show-qr')).exists()).toBe(true);
    wrapper.unmount();
  });

  it('VIS-035 an expired code says so and offers a new one', async () => {
    phones.phones = [phone('dev_1', 'Phone', 'connected')];
    setProvider();
    const wrapper = await mountPanel();
    await showQr(wrapper);
    usePhoneAccessStore().markCodeExpired();
    await flushPromises();
    expect(wrapper.get(has('phone-qr-expired')).text()).toBe('The code expired.');
    expect(wrapper.find(has('phone-qr-image')).exists()).toBe(false);
    expect(wrapper.get('h4').text()).toBe('Connect AutoByteus');
    await wrapper.get(has('phone-new-code')).trigger('click');
    await flushPromises();
    expect(codeRequests()).toBe(2);
    expect(wrapper.find(has('phone-qr-image')).exists()).toBe(true);
    await wrapper.get(has('phone-code-close')).trigger('click');
    await flushPromises();
    expect(line(wrapper)).toBe('The phone is on your VPN. Now connect AutoByteus on it.');
    wrapper.unmount();
  });

  it('VIS-025 with Phone access off the button says that it turns it on', async () => {
    phoneAccessEnabled = false;
    phones.phones = [phone('dev_1', 'Phone', 'connected')];
    setProvider();
    const wrapper = await mountPanel();
    expect(wrapper.get(has('phone-show-qr')).text()).toBe('Turn on and show QR code');
    await showQr(wrapper);
    expect(apiServiceMock.put).toHaveBeenCalledWith('/remote-access/settings', { phoneAccessEnabled: true });
    expect(wrapper.find(has('phone-qr-image')).exists()).toBe(true);
    wrapper.unmount();
  });

  it('VIS-056 a computer that joined: the phone is added where the VPN runs; its code is here', async () => {
    phones = { server: { name: 'Office PC', here: false, port: 51820 }, outdated: false, phones: [] };
    ownAddress.current = 'http://10.94.0.2:8000';
    setProvider();
    const wrapper = await mountPanel();
    expect(wrapper.get(has('phone-vpn-elsewhere')).text()).toBe('The phone must be on your VPN. Add it on Office PC first.');
    await showQr(wrapper);
    expect(apiServiceMock.post).toHaveBeenCalledWith('/remote-access/pairing-sessions', expect.objectContaining({ serverBaseUrl: 'http://10.94.0.2:8000', connectionWay: 'vpn' }));
    expect(wrapper.find(has('phone-vpn-step')).exists()).toBe(false);
    devices = [paired('device_new', 'Pixel 9')];
    await later();
    expect(line(wrapper)).toBe('Pixel 9 is connected to Home Mac.');
    expect(wrapper.find(has('phone-vpn-another')).exists()).toBe(false);
    wrapper.unmount();
  });

  it('asks to update an extension older than AutoByteus, where Update stands', async () => {
    phones = { server: { name: 'Home Mac', here: true, port: 51820 }, outdated: true, phones: [] };
    setProvider();
    const wrapper = await mountPanel();
    expect(wrapper.get(has('phone-vpn-outdated')).text()).toContain('Update AutoByteus VPN first. After that, phones are added on its page.');
    expect(wrapper.get(has('phone-vpn-open')).text()).toBe('Open AutoByteus VPN');
    expect(wrapper.get(has('phone-vpn-open')).attributes('href')).toBe(settingsLink);
    expect(wrapper.find(has('phone-show-qr')).exists()).toBe(false);
    wrapper.unmount();
  });

  it('VIS-030 not set up: says so and opens the extension\'s settings', async () => {
    ownAddress.current = null;
    phones = { server: null, outdated: false, phones: [] };
    setProvider({ ready: false, needsSetup: true });
    const wrapper = await mountPanel();
    await wrapper.get(has('phone-tab-vpn')).trigger('click');
    await flushPromises();
    expect(wrapper.get(has('phone-vpn-not-ready')).text()).toContain('This node is not on the VPN yet.');
    expect(wrapper.get(has('phone-vpn-open')).attributes('href')).toBe(settingsLink);
    expect(wrapper.find(has('phone-show-qr')).exists()).toBe(false);
    wrapper.unmount();
  });

  it('not ready: the extension\'s own line', async () => {
    ownAddress.current = null;
    phones = { server: null, outdated: false, phones: [] };
    setProvider({ ready: false, message: 'Home Mac does not answer.' });
    const wrapper = await mountPanel();
    await wrapper.get(has('phone-tab-vpn')).trigger('click');
    await flushPromises();
    expect(wrapper.get(has('phone-vpn-not-ready')).text()).toContain('Home Mac does not answer.');
    wrapper.unmount();
  });

  it('the VPN\'s program does not run: says why, asks again, and goes on once the VPN is back', async () => {
    ownAddress.current = null;
    setProvider({ ready: false, message: 'The network program stopped (exit 3).' });
    const node = listFails('The network program stopped (exit 3).');
    const wrapper = await mountPanel();
    await wrapper.get(has('phone-tab-vpn')).trigger('click');
    await flushPromises();
    const said = () => wrapper.get(has('phone-vpn-not-ready')).text();
    expect(said()).toContain('The network program stopped (exit 3).');
    expect(wrapper.get(has('phone-vpn-open')).attributes('href')).toBe(settingsLink);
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
    expect(wrapper.find(has('phone-vpn-not-ready')).exists()).toBe(false);
    expect(wrapper.find(has('phone-vpn-add')).exists()).toBe(true);
    wrapper.unmount();
  });

  it('only the list of phones fails while the extension reports no problem: the node\'s answer, then the tab as usual', async () => {
    setProvider();
    const node = listFails('The node could not answer. Try again.');
    const wrapper = await mountPanel();
    expect(wrapper.get(has('phone-vpn-not-ready')).text()).toContain('The node could not answer. Try again.');

    node.answer();
    await later();
    expect(wrapper.find(has('phone-vpn-add')).exists()).toBe(true);
    wrapper.unmount();
  });
});

/** "Next: connect AutoByteus" on the VPN's page opens Phone Setup with the request in the address. */
describe('A press on the VPN\'s page shows one code', () => {
  const press = () => { routeQuery.current = { nodeTab: 'phoneSetup', way: 'vpn' }; };
  const waitingPhone = () => { phones.phones = [phone('dev_1', 'Phone', 'connected')]; };

  it('the code is there at once, the request leaves the address, and coming back makes no other', async () => {
    press();
    waitingPhone();
    setProvider();
    let wrapper = await mountPanel();
    expect(wrapper.find(has('phone-qr-image')).exists()).toBe(true);
    expect(codeRequests()).toBe(1);
    expect(routeQuery.current).toEqual({ nodeTab: 'phoneSetup' });

    await wrapper.get(has('phone-tab-tailscale')).trigger('click');
    await flushPromises();
    await wrapper.get(has('phone-tab-vpn')).trigger('click');
    await flushPromises();
    wrapper.unmount();
    wrapper = await mountPanel();
    expect(codeRequests()).toBe(1);
    expect(wrapper.find(has('phone-qr-image')).exists()).toBe(false);
    wrapper.unmount();
  });

  it('a press on a panel that still knows the last visit: one code, and it stays on screen', async () => {
    waitingPhone();
    setProvider();
    (await mountPanel()).unmount();
    expect(codeRequests()).toBe(0);
    press();
    const wrapper = await mountPanel();
    expect(codeRequests()).toBe(1);
    expect(wrapper.find(has('phone-qr-image')).exists()).toBe(true);
    wrapper.unmount();
  });

  it('with Phone access off the button says that it turns it on; no code by itself', async () => {
    press();
    phoneAccessEnabled = false;
    waitingPhone();
    setProvider();
    const wrapper = await mountPanel();
    expect(apiServiceMock.post).not.toHaveBeenCalled();
    expect(wrapper.get(has('phone-show-qr')).text()).toBe('Turn on and show QR code');
    wrapper.unmount();
  });

  it('when the phone is connected already, no code is made', async () => {
    press();
    phones.phones = [phone('dev_1', 'Pixel 9', 'connected', true)];
    setProvider();
    const wrapper = await mountPanel();
    expect(codeRequests()).toBe(0);
    expect(line(wrapper)).toBe('Pixel 9 is connected to Home Mac.');
    wrapper.unmount();
  });
});

/** autobyteus-945 AC-014 (D-13): the Windows app's node runs in WSL. It only joins a VPN, so its phones are on it already. */
describe('Phone Setup on a Windows computer that joined a VPN', () => {
  const VPN_ADDRESS = 'http://10.94.0.2:8000';
  beforeEach(() => {
    wslNetworking = 'nat';
    phones = { server: { name: 'Office PC', here: false, port: 51820 }, outdated: false, phones: [] };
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
    phones = { server: null, outdated: false, phones: [] };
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
