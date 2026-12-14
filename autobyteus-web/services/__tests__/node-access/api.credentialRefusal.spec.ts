import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';

const mockAxiosCreate = vi.fn();
vi.mock('axios', () => ({ default: { create: mockAxiosCreate }, create: mockAxiosCreate }));

/**
 * autobyteus-661 CR-T6-004/005: in a desktop window bound to a remote node, a 401 that means this desktop needs
 * connecting (INVALID: refused; REQUIRED: none held) reaches callers as the approved text, never raw. Only INVALID is
 * reported to the main process. Other windows and other answers are unchanged.
 */
const NEEDS_CONNECTING = 'This desktop is not connected to this node. Connect it on the Nodes page.';

const setElectronApi = (value: unknown) => Object.defineProperty(window, 'electronAPI', { configurable: true, writable: true, value });

const rejectionHandler = async (entryId: string) => {
  let onRejected: ((error: unknown) => Promise<never>) | null = null;
  mockAxiosCreate.mockReturnValue({
    get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn((_ok, rejected) => { onRejected = rejected; }) } },
  });
  useWindowNodeContextStore().initializeFromWindowContext({ nodeSharesThisComputer: true, windowId: 3, entryId }, 'http://100.88.1.2:8000');
  const { default: apiService } = await import('../../api');
  await apiService.get('/workspaces');
  return (error: unknown) => onRejected!(error).catch((cause: unknown) => cause as Error & { response?: unknown });
};
const answer = (status: number, data: unknown) => Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data } });

describe('apiService: this desktop needs connecting to the bound node', () => {
  let checkNodeAccess: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    setActivePinia(createPinia());
    checkNodeAccess = vi.fn(async () => ({ ok: true, states: {} }));
    setElectronApi({ getNodeAccessStates: vi.fn(async () => ({})), onNodeAccessChanged: vi.fn(), checkNodeAccess });
  });

  it('a remote-bound desktop window: INVALID and REQUIRED read as the approved text; only INVALID is reported', async () => {
    const reject = await rejectionHandler('remote-1');
    const required = await reject(answer(401, { code: 'NODE_CREDENTIAL_REQUIRED', message: 'This node needs a credential.' }));
    expect(required.message).toBe(NEEDS_CONNECTING);
    expect(required.response).toEqual({ status: 401, data: { code: 'NODE_CREDENTIAL_REQUIRED', message: 'This node needs a credential.' } });
    expect(checkNodeAccess).not.toHaveBeenCalled();
    const invalid = await reject(answer(401, { code: 'NODE_CREDENTIAL_INVALID' }));
    expect(invalid.message).toBe(NEEDS_CONNECTING);
    await vi.waitFor(() => expect(checkNodeAccess).toHaveBeenCalledWith('remote-1'));
    // Any other answer is the caller's as it is.
    for (const other of [answer(403, { code: 'NODE_ROUTE_NOT_PERMITTED' }), answer(401, { code: 'SOMETHING_ELSE' }), answer(500, null)]) {
      expect(await reject(other)).toBe(other);
    }
  });

  it('the embedded node\'s window and a browser window are unchanged', async () => {
    const embedded = await rejectionHandler('embedded-local');
    const refused = answer(401, { code: 'NODE_CREDENTIAL_REQUIRED' });
    expect(await embedded(refused)).toBe(refused);
    vi.resetModules();
    setActivePinia(createPinia());
    setElectronApi(undefined);
    const browser = await rejectionHandler('remote-1');
    expect(await browser(refused)).toBe(refused);
    expect(checkNodeAccess).not.toHaveBeenCalled();
  });
});
