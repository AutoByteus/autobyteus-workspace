import { afterEach, describe, expect, it, vi } from 'vitest';
import { deriveNodeEndpoints } from '~/utils/nodeEndpoints';
import { NodeRefusal, computersClient, sharedFoldersClient } from '~/utils/computersClient';

const fetchSpy = vi.hoisted(() => vi.fn());
vi.mock('~/utils/remoteAccess/authorizedTransport', () => ({ authorizedFetch: fetchSpy }));

const node = deriveNodeEndpoints('http://node-a.example:8001');
const answer = (status: number, body?: unknown) => ({
  status, ok: status >= 200 && status < 300,
  json: async () => { if (body === undefined) throw new Error('no body'); return body; },
});
const sent = () => fetchSpy.mock.calls.map(([url, init]) => [url, init.method, init.body ? JSON.parse(init.body) : undefined]);

describe('computersClient', () => {
  afterEach(() => fetchSpy.mockReset());

  it('sends each computer action to its C-E route', async () => {
    fetchSpy.mockResolvedValue(answer(200, { computerId: 'cmp 1' }));
    await computersClient.list(node);
    await computersClient.create(node, { name: 'Research', kind: 'plain', folders: ['AutoByteus-Shared'] });
    await computersClient.act(node, 'cmp 1', 'restart');
    await computersClient.edit(node, 'cmp 1', { name: 'Books' });
    fetchSpy.mockResolvedValue(answer(204));
    await computersClient.close(node, 'cmp 1');
    await computersClient.remove(node, 'cmp 1');
    await computersClient.restartEngine(node);
    expect(sent()).toEqual([
      ['http://node-a.example:8001/rest/computers', 'GET', undefined],
      ['http://node-a.example:8001/rest/computers', 'POST', { name: 'Research', kind: 'plain', folders: ['AutoByteus-Shared'] }],
      ['http://node-a.example:8001/rest/computers/cmp%201/restart', 'POST', undefined],
      ['http://node-a.example:8001/rest/computers/cmp%201', 'PATCH', { name: 'Books' }],
      ['http://node-a.example:8001/rest/computers/cmp%201/close', 'POST', undefined],
      ['http://node-a.example:8001/rest/computers/cmp%201', 'DELETE', undefined],
      ['http://node-a.example:8001/rest/computer-engine/restart', 'POST', undefined],
    ]);
  });

  it('returns the access code alone', async () => {
    fetchSpy.mockResolvedValue(answer(200, { accessCode: 'abx_code' }));
    await expect(computersClient.accessCode(node, 'cmp_1')).resolves.toBe('abx_code');
    expect(sent()).toEqual([['http://node-a.example:8001/rest/computers/cmp_1/access-code', 'POST', undefined]]);
  });

  it('throws the node refusal with its status, code, message and details', async () => {
    fetchSpy.mockResolvedValue(answer(409, { code: 'SHARED_FOLDER_NAME_TAKEN', message: 'taken', suggestedName: 'Books 2' }));
    const refusal = await sharedFoldersClient.add(node, '/Users/a/Books').catch((error) => error);
    expect(refusal).toBeInstanceOf(NodeRefusal);
    expect(refusal).toMatchObject({ status: 409, code: 'SHARED_FOLDER_NAME_TAKEN', message: 'taken', details: { suggestedName: 'Books 2' } });
  });

  it('uses the code as the message when the refusal has none, and an error for an answer without a code', async () => {
    fetchSpy.mockResolvedValueOnce(answer(404, { code: 'COMPUTER_NOT_FOUND' }));
    await expect(computersClient.act(node, 'gone', 'start')).rejects.toMatchObject({ code: 'COMPUTER_NOT_FOUND', message: 'COMPUTER_NOT_FOUND' });
    fetchSpy.mockResolvedValueOnce(answer(500));
    const failure = await computersClient.list(node).catch((error) => error);
    expect(failure).not.toBeInstanceOf(NodeRefusal);
    expect(failure.message).toBe('The node answered 500 for GET /computers.');
  });
});

describe('sharedFoldersClient', () => {
  afterEach(() => fetchSpy.mockReset());

  it('sends each list change to its C-E route, with the name only when one is given', async () => {
    fetchSpy.mockResolvedValue(answer(200, {}));
    await sharedFoldersClient.list(node);
    await sharedFoldersClient.add(node, '/Users/a/Books');
    await sharedFoldersClient.add(node, '/Users/a/Books', 'Books two');
    await sharedFoldersClient.setAccess(node, 'Books two', true);
    await sharedFoldersClient.setSharedRootAccess(node, false);
    fetchSpy.mockResolvedValue(answer(204));
    await sharedFoldersClient.remove(node, 'Books two');
    expect(sent()).toEqual([
      ['http://node-a.example:8001/rest/shared-folders', 'GET', undefined],
      ['http://node-a.example:8001/rest/shared-folders/added', 'POST', { path: '/Users/a/Books' }],
      ['http://node-a.example:8001/rest/shared-folders/added', 'POST', { path: '/Users/a/Books', name: 'Books two' }],
      ['http://node-a.example:8001/rest/shared-folders/added/Books%20two', 'PATCH', { writable: true }],
      ['http://node-a.example:8001/rest/shared-folders/autobyteus-shared', 'PUT', { writable: false }],
      ['http://node-a.example:8001/rest/shared-folders/added/Books%20two', 'DELETE', undefined],
    ]);
  });
});
