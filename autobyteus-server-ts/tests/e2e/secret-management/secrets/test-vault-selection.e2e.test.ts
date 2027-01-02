import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { KeyringSummary } from 'autobyteus-ts/secrets/shared-vault-messages.js';
import { testSharedVaultTarget } from 'autobyteus-ts/secrets/test-shared-vault.js';
import { SharedVaultClient } from 'autobyteus-ts/secrets/shared-vault-client.js';
import {
  removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot,
} from '../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs';
import { addKey, startSharingFixture, vaultRequest } from '../../helpers/key-vault.js';

type Page = {
  vault: { kind: string; state: string };
  keyrings: Array<KeyringSummary & { choice?: string | null }>;
};
const ring = 'provider.anthropic.api-key';
const route = '/keyrings/' + ring;
const first = 'synthetic-owner-' + randomUUID();
const second = 'synthetic-work-' + randomUUID();

describe('Key Vault: built sharing node and connected node', () => {
  it('C8: a test address fixes the source; a save, Use, sharing or replacing the connection cannot change it', async () => {
    const source = await startSharingFixture({ [ring]: first });
    const runtimeRoot = path.join(testRuntimeRoot, 'test-address-' + randomUUID());
    try {
      const node = await startBuiltTestServer({
        runtimeRoot, testVaultSetting: source.address, environment: { HOME: source.home },
      });
      try {
        const url = node.serverUrl;
        const page = await vaultRequest<Page>(url, '');
        expect(page.vault).toMatchObject({ kind: 'connected', state: 'READY', address: source.address });
        const saved = page.keyrings.find(item => item.id === ring)!;
        expect(saved.inUse).toBe(saved.organizations[0]!.id);
        expect(JSON.stringify(page).includes(first)).toBe(false);
        const write = await vaultRequest(url, route + '/organizations', 'POST', { label: 'Work', value: second }, 409);
        expect(write).toMatchObject({ code: 'VAULT_IS_ANOTHER_NODES' });
        for (const [endpoint, method, body] of [
          [route + '/in-use', 'PUT', { organizationId: saved.inUse }],
          ['/connection', 'PUT', { address: source.address }],
          ['/connection', 'DELETE', undefined],
          ['/sharing', 'PUT', { sharing: true }],
        ] as const) {
          expect(await vaultRequest(url, endpoint, method, body, 409)).toMatchObject({ code: 'VAULT_SET_BY_TEST_ADDRESS' });
        }
        expect((await vaultRequest<Page>(source.url, '')).keyrings.find(item => item.id === ring)?.organizations).toHaveLength(1);
        expect(node.output().includes(first) || node.output().includes(second)).toBe(false);
      } finally { await node.stop(); }

      // Without explicit opt-in the next launch of the same node is its own vault.
      const local = await startBuiltTestServer({ runtimeRoot });
      try {
        const page = await vaultRequest<Page>(local.serverUrl, '');
        expect(page.vault.kind).toBe('own');
        expect(page.keyrings.find(item => item.id === ring)).toBeUndefined();
      } finally { await local.stop(); }
    } finally {
      await source.close();
      await removeOwnedTestRuntime(runtimeRoot);
    }
  }, 240_000);

  it('C2/C4, NAS-87: a local choice survives restart; off and revocation clear previously resolved keys', async () => {
    const source = await startSharingFixture({ [ring]: first });
    const runtimeRoot = path.join(testRuntimeRoot, 'connected-' + randomUUID());
    try {
      const remote = new SharedVaultClient(testSharedVaultTarget(source.address, source.home), async () => 'Follower');
      const matches = async (value: string) => (await remote.resolve(ring)).value.revealToTrustedConsumer() === value;
      expect(await matches(first)).toBe(true);
      const two = await addKey(source.url, ring, second, 'Work');
      expect(two.inUse).toBe(two.organizations.find(key => key.label === 'Test')!.id);
      const work = two.organizations.find(key => key.label === 'Work')!.id;
      expect(await vaultRequest(source.url, route + '/organizations', 'POST', { label: 'Work', value: first }, 409))
        .toMatchObject({ code: 'VAULT_LABEL_TAKEN' });
      const node = await startBuiltTestServer({ runtimeRoot });
      const accessKey = fs.readFileSync(source.file, 'utf8');
      try {
        const connected = await vaultRequest<Page>(node.serverUrl, '/connection', 'PUT', { address: source.address, accessKey });
        expect(connected.vault.state).toBe('READY');
        expect(JSON.stringify(connected).includes(accessKey)).toBe(false);
        await vaultRequest(node.serverUrl, route + '/in-use', 'PUT', { organizationId: work });
      } finally { await node.stop(); }
      const third = await addKey(source.url, ring, 'synthetic-' + randomUUID(), 'Third');
      const organizationId = third.organizations.find(key => key.label === 'Third')!.id;
      await vaultRequest(source.url, route + '/in-use', 'PUT', { organizationId });
      const restarted = await startBuiltTestServer({ runtimeRoot });
      try {
        const page = await vaultRequest<Page>(restarted.serverUrl, '');
        expect(page.keyrings.find(item => item.id === ring)).toMatchObject({ inUse: organizationId, choice: work });
        const check = () => vaultRequest<Page>(restarted.serverUrl, '/connection/check', 'POST');
        await vaultRequest(source.url, '/sharing', 'PUT', { sharing: false });
        expect((await check()).vault.state).toBe('SHARING_OFF');
        expect((await remote.list(true)).state).toBe('SHARING_OFF');
        await expect(remote.resolve(ring)).rejects.toMatchObject({ keyProblem: { problem: 'SHARING_OFF' } });
        await vaultRequest(source.url, '/sharing', 'PUT', { sharing: true });
        await vaultRequest(source.url, route + '/in-use', 'PUT', { organizationId: work });
        expect(await matches(second)).toBe(true);
        await vaultRequest(source.url, '/sharing/access-keys/' + source.grantId, 'DELETE');
        expect((await check()).vault.state).toBe('ACCESS_KEY_REFUSED');
        expect((await remote.list(true)).state).toBe('ACCESS_KEY_REFUSED');
        await expect(remote.resolve(ring)).rejects.toMatchObject({ keyProblem: { problem: 'ACCESS_KEY_REFUSED' } });
        const removed = await vaultRequest<KeyringSummary>(source.url, route + '/organizations/' + work, 'DELETE');
        expect(removed.inUse).toBeNull();
        expect(removed.organizations).toHaveLength(2);
      } finally { await restarted.stop(); }
      const disk = fs.readFileSync(node.database.databasePath);
      for (const value of [first, second, accessKey.split('.')[0]!]) {
        expect(disk.includes(value) || node.output().includes(value) || restarted.output().includes(value)).toBe(false);
      }
    } finally {
      await source.close();
      await removeOwnedTestRuntime(runtimeRoot);
    }
  }, 240_000);
});
