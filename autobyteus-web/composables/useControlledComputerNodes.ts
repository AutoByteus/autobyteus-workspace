import { useAddWithAccessCode } from '~/composables/useAddWithAccessCode';
import { useNodeListStore } from '~/stores/nodeListStore';
import { useNodeStore } from '~/stores/nodeStore';
import { normalizeNodeBaseUrl } from '~/utils/nodeEndpoints';
import { computersClient, type NodeComputer } from '~/utils/computersClient';
import type { NodeEndpoints } from '~/types/node';

type KeptComputer = NodeComputer & { owner: { kind: 'user'; name: string } };

/**
 * DS-012 (REQ-025, DEC-031): a kept computer With AutoByteus is a node this app controls. Once it runs and this desktop
 * has no entry for its node, the window of this computer's own AutoByteus (DEC-034) asks the host for its access code and
 * adds it as Add node by code does (the entry and its owner credential); an entry whose address is not the computer's
 * current one follows it (a release change may move its port). Elsewhere it does nothing. A computer that is gone (Delete,
 * DS-011; the engine's Remove, DS-016b) takes its entry with it, wherever it is removed from.
 */
export function useControlledComputerNodes(host: Readonly<{ isOwnWindow: () => boolean; endpoints: () => NodeEndpoints }>) {
  /** One attempt per computer and node at a time; a failed one is tried again at the computer's next list. */
  const inFlight = new Map<string, Promise<boolean>>();

  const entryOf = (nodeId: string) => useNodeStore().nodes.find((entry) => entry.nodeId === nodeId) ?? null;
  const usable = (computer: NodeComputer): computer is KeptComputer & { nodeId: string; nodeAddress: string } =>
    computer.owner.kind === 'user' && computer.kind === 'autobyteus' && computer.state === 'ready'
    && Boolean(computer.nodeId) && Boolean(computer.nodeAddress);

  const add = async (computer: KeptComputer & { nodeId: string }): Promise<boolean> => {
    try {
      const code = await computersClient.accessCode(host.endpoints(), computer.computerId);
      const added = await useAddWithAccessCode().add(code, { name: computer.owner.name, expectNodeId: computer.nodeId, onStep: () => undefined });
      if (!added.ok && added.field !== 'duplicate') console.warn(`[computers] ${computer.owner.name} could not be added to the nodes:`, added);
      return added.ok || added.field === 'duplicate';
    } catch (error) {
      console.warn(`[computers] ${computer.owner.name} could not be added to the nodes:`, error);
      return false;
    }
  };

  /** Its node is in this desktop's list (added now when missing); false when it cannot be. */
  function ensure(computer: NodeComputer): Promise<boolean> {
    if (!host.isOwnWindow() || typeof window === 'undefined' || !window.electronAPI || !usable(computer)) return Promise.resolve(false);
    if (entryOf(computer.nodeId)) return Promise.resolve(true);
    const key = `${computer.computerId}:${computer.nodeId}`;
    const pending = inFlight.get(key) ?? add(computer).finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
    return pending;
  }

  /** Each running kept computer With AutoByteus: controlled, at its current address. */
  async function follow(kept: readonly NodeComputer[]): Promise<void> {
    for (const computer of kept) {
      if (!usable(computer) || !(await ensure(computer))) continue;
      const entry = entryOf(computer.nodeId);
      const address = normalizeNodeBaseUrl(`http://${computer.nodeAddress}`);
      if (entry && normalizeNodeBaseUrl(entry.baseUrl).toLowerCase() !== address.toLowerCase()) {
        const changed = await useNodeListStore().changeAddress(computer.nodeId, address);
        if (!changed.ok) console.warn(`[computers] ${computer.owner.name}'s address could not follow it:`, changed.failure);
      }
    }
  }

  /** The computer's node is gone: its entry leaves this desktop's list (the list's own removal, with the credential). */
  async function forget(nodeId: string): Promise<void> {
    const entry = entryOf(nodeId);
    if (!entry) return;
    try {
      await useNodeStore().removeRemoteNode(entry.id);
    } catch (error) {
      console.warn(`[computers] ${entry.name} could not be removed from the nodes:`, error);
    }
  }

  return { ensure, follow, forget };
}
