import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useControlledComputerNodes } from '~/composables/useControlledComputerNodes';

// autobyteus-808 DS-011, DS-016b: a computer that is gone takes its node's entry out of this desktop's list.
const nodes = vi.hoisted(() => ({ list: [] as { id: string; nodeId: string; name: string; baseUrl: string }[] }));
const removeRemoteNode = vi.hoisted(() => vi.fn(async () => null));

vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ nodes: nodes.list, removeRemoteNode }) }));
vi.mock('~/stores/nodeListStore', () => ({ useNodeListStore: () => ({ changeAddress: vi.fn() }) }));
vi.mock('~/composables/useAddWithAccessCode', () => ({ useAddWithAccessCode: () => ({ add: vi.fn() }) }));

const controlled = () => useControlledComputerNodes({ isOwnWindow: () => true, endpoints: () => ({ rest: 'http://127.0.0.1:8000/rest' }) as never });

beforeEach(() => {
  nodes.list = [
    { id: 'entry-books', nodeId: 'srv_books', name: 'Books', baseUrl: 'http://127.0.0.1:41001' },
    { id: 'entry-office', nodeId: 'srv_office', name: 'Office', baseUrl: 'http://office.example:8000' },
  ];
  removeRemoteNode.mockReset();
  removeRemoteNode.mockResolvedValue(null);
});

describe('useControlledComputerNodes.forget', () => {
  it("removes the entry of the computer's node through the list's own removal, and no other", async () => {
    await controlled().forget('srv_books');
    expect(removeRemoteNode.mock.calls).toEqual([['entry-books']]);
  });

  it('does nothing when this desktop has no entry for that node', async () => {
    await controlled().forget('srv_gone');
    expect(removeRemoteNode).not.toHaveBeenCalled();
  });

  it('a removal that fails is logged; the Delete or Remove it follows is not failed by it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    removeRemoteNode.mockRejectedValueOnce(new Error('registry busy'));
    await expect(controlled().forget('srv_books')).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith('[computers] Books could not be removed from the nodes:', expect.any(Error));
    warn.mockRestore();
  });
});
