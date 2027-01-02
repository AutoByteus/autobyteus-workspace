import { describe, expect, it, vi } from 'vitest';
import { SharedVaultClient } from '../../../src/secrets/shared-vault-client.js';
import { VaultRequestError, type SharedRequest } from '../../../src/secrets/shared-vault-https.js';
import { readVaultAccessKey } from '../../../src/secrets/vault-access-key.js';

const keyring = 'provider.qwen.api-key';
const access = readVaultAccessKey('vak_' + 's'.repeat(43) + '.' + 'f'.repeat(43))!;
const other = { address: 'https://other.invalid', access, nodeName: 'Saved' };
const fixture = () => {
  const state = {
    inUse: 'a' as string | null, addedAt: null as string | null, time: 100,
    failure: null as VaultRequestError['reason'] | null, keyless: false, removed: false, label: 'Work',
  };
  const send = vi.fn(async (request: SharedRequest) => {
    if (state.failure) throw new VaultRequestError(state.failure);
    const facts = { label: state.label, addedAt: state.addedAt, baseUrl: state.addedAt ? 'https://new.invalid' : 'https://first.invalid' };
    if (request.read) {
      if (state.removed || state.keyless) throw new VaultRequestError('KEY_REMOVED');
      return { organizationId: request.read.organizationId, ...facts, value: 'synthetic-only-' + state.addedAt };
    }
    const { label, ...key } = facts;
    const organizations = state.removed ? [] : ['a', 'b'].map(id => ({ label, id, key: state.keyless ? null : key }));
    return { node: { name: 'Other' }, keyrings: [{ id: keyring, inUse: state.inUse, organizations }] };
  });
  const client = new SharedVaultClient(other, async () => 'Here', send, () => state.time);
  return { client, send, state };
};

describe('shared vault, C4 and C6', () => {
  it('gives the list it holds without waiting: only the first attempt is waited for, a due renewal runs behind', async () => {
    const { client, send, state } = fixture();
    const labels = async () => (await client.heldList()).keyrings.flatMap(ring => ring.organizations.map(key => key.label));
    expect(await labels()).toEqual(['Work', 'Work']);
    state.time += 61_000;
    state.label = 'Office';
    expect(await labels()).toEqual(['Work', 'Work']);
    await vi.waitFor(async () => expect(await labels()).toEqual(['Office', 'Office']));
    expect(send).toHaveBeenCalledTimes(2);
    state.time += 61_000;
    state.failure = 'UNREACHABLE';
    await labels();
    await vi.waitFor(async () => expect((await client.heldList()).state).toBe('NOT_REACHABLE'));
    expect(await labels()).toEqual(['Office', 'Office']);
  });

  it('refreshes after 60s or provider refusal; only a new value or endpoint rereads the pair', async () => {
    const { client, send, state } = fixture();
    await client.connect(true);
    expect(send.mock.calls[0]![0].fingerprintOnly).toBe(true);
    const key = await client.resolve(keyring);
    expect(key.baseUrl).toBe('https://first.invalid');
    expect(JSON.stringify(key)).not.toContain('synthetic-only');
    state.time += 59_999;
    state.label = 'Office';
    expect((await client.resolve(keyring)).label).toBe('Work');
    expect(send).toHaveBeenCalledTimes(2);
    state.time += 2;
    expect((await client.resolve(keyring)).label).toBe('Office');
    expect(send).toHaveBeenCalledTimes(3);
    state.addedAt = '2026-12-20T13:00:00Z';
    client.askAnew();
    const next = await client.resolve(keyring);
    expect(next.baseUrl).toBe('https://new.invalid');
    expect(next.value).not.toBe(key.value);
    expect(send).toHaveBeenCalledTimes(5);
    expect((await client.resolve(keyring, 'b')).organizationId).toBe('b');
    expect((await client.resolve(keyring)).organizationId).toBe('a');
  });

  it('uses only held keys on no answer, backs off for 30s and forgets at 24h', async () => {
    const { client, state, send } = fixture();
    const key = await client.resolve(keyring);
    state.time += 61_000;
    state.failure = 'UNREACHABLE';
    expect((await client.resolve(keyring)).value).toBe(key.value);
    state.time += 29_999;
    expect((await client.resolve(keyring)).value).toBe(key.value);
    expect(send).toHaveBeenCalledTimes(3);
    state.time++;
    expect((await client.resolve(keyring)).value).toBe(key.value);
    expect(send).toHaveBeenCalledTimes(4);
    await expect(client.resolve(keyring, 'b')).rejects.toMatchObject({ keyProblem: { problem: 'VAULT_NOT_REACHABLE' } });
    expect(send).toHaveBeenCalledTimes(5);
    state.time = 100 + 86_400_000;
    await expect(client.resolve(keyring)).rejects.toMatchObject({ keyProblem: { problem: 'VAULT_NOT_REACHABLE' } });
    state.failure = null;
    expect((await client.resolve(keyring)).value).not.toBe(key.value);
  });

  it.each(['REFUSED', 'SHARING_OFF'] as const)('drops every held key and label on %s', async refusal => {
    const { client, state } = fixture();
    await client.resolve(keyring);
    state.failure = refusal;
    const result = await client.list(true);
    expect(result.keyrings).toEqual([]);
    expect(result.state).toBe(refusal === 'REFUSED' ? 'ACCESS_KEY_REFUSED' : 'SHARING_OFF');
    state.failure = 'WRONG_NODE';
    await expect(client.resolve(keyring)).rejects.toMatchObject({ keyProblem: { problem: 'VAULT_NOT_REACHABLE' } });
  });

  it('drops the held value when the key is removed, and uses the new one without another choice', async () => {
    const { client, state } = fixture();
    const first = await client.resolve(keyring, 'b');
    state.keyless = true;
    state.time += 60_001;
    await expect(client.resolve(keyring, 'b')).rejects.toMatchObject({ keyProblem: { problem: 'KEY_REMOVED', label: 'Work' } });
    state.keyless = false;
    const next = await client.resolve(keyring, 'b');
    expect(next.organizationId).toBe('b');
    expect(next.value).not.toBe(first.value);
  });

  it('refreshes on a refused read and names a still-listed organization without a key', async () => {
    const { client, state, send } = fixture();
    await client.list();
    state.keyless = true;
    await expect(client.resolve(keyring)).rejects.toMatchObject({ keyProblem: { problem: 'KEY_REMOVED', label: 'Work' } });
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('checks a missing selection again; a disappeared choice is never replaced with the default', async () => {
    const { client, state, send } = fixture();
    state.inUse = null;
    await expect(client.resolve(keyring)).rejects.toMatchObject({ keyProblem: { problem: 'NO_KEY_IN_USE' } });
    state.inUse = 'a';
    await client.resolve(keyring);
    state.removed = true;
    send.mockClear();
    await expect(client.resolve(keyring, 'b')).rejects.toMatchObject({ keyProblem: { problem: 'KEY_REMOVED', label: null } });
    expect(send).toHaveBeenCalledTimes(2);
    expect((await client.list()).keyrings[0]?.organizations).toEqual([]);
  });
});
