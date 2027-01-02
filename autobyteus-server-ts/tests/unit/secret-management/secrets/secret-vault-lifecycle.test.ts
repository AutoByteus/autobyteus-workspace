import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SecretValue } from 'autobyteus-ts';
import { initializePrisma, shutdownPrisma } from 'repository_prisma';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApplicationDatabaseLocation } from '../../../../src/config/application-database-location.js';
import { SecretVaultBootstrap } from '../../../../src/secret-management/bootstrap/secret-vault-bootstrap.js';
import { secretId } from 'autobyteus-ts/secrets/vault/secret-id.js';
import { SecretVaultRepository } from '../../../../src/secret-management/persistence/secret-vault-repository.js';
import { SecretRootKeyFile } from 'autobyteus-ts/secrets/vault/secret-root-key-file.js';
import { createVaultOwners, type VaultOwners } from '../../../../src/secret-management/vault-owners.js';
import { KEYRING_INDEX_ENTRY_ID } from '../../../../src/secret-management/keyrings/keyring-index.js';
import { SharedVaultClient } from 'autobyteus-ts/secrets/shared-vault-client.js';
import { readVaultAccessKey } from 'autobyteus-ts/secrets/vault-access-key.js';
import { VaultRequestError } from 'autobyteus-ts/secrets/shared-vault-https.js';
import { VaultSharing } from '../../../../src/secret-management/sharing/vault-sharing.js';
import { VaultSharingFile } from '../../../../src/secret-management/sharing/vault-sharing-file.js';
import { KeyVault } from '../../../../src/key-vault/key-vault.js';
import { KeyVaultRefusal } from '../../../../src/key-vault/key-vault-refusal.js';
import { NodeCertificate } from '../../../../src/node-https/node-certificate.js';
import { OwnKeyrings } from '../../../../src/secret-management/keyrings/own-keyrings.js';
import { NodeKeyrings } from '../../../../src/secret-management/keyrings/node-keyrings.js';
import { VaultConnectionStore } from '../../../../src/secret-management/keyrings/vault-connection-store.js';
import { RunKeys } from '../../../../src/secret-management/run-keys.js';

const TABLES = `
  CREATE TABLE secret_entries (
    secret_id TEXT NOT NULL PRIMARY KEY,
    nonce BLOB NOT NULL CHECK (length(nonce) = 12),
    ciphertext BLOB NOT NULL,
    authentication_tag BLOB NOT NULL CHECK (length(authentication_tag) = 16)
  );
  CREATE TABLE secret_encryption_metadata (
    singleton_id INTEGER NOT NULL PRIMARY KEY CHECK (singleton_id = 1),
    encryption_domain_id BLOB NOT NULL UNIQUE CHECK (length(encryption_domain_id) = 16),
    encryption_format_version INTEGER NOT NULL,
    verifier_nonce BLOB NOT NULL CHECK (length(verifier_nonce) = 12),
    verifier_ciphertext BLOB NOT NULL,
    verifier_authentication_tag BLOB NOT NULL CHECK (length(verifier_authentication_tag) = 16)
  );
`;

type FileSnapshot = {
  mode: number;
  uid: number;
  gid: number;
  size: number;
  mtimeMs: number;
  ctimeMs: number;
  bytes: Buffer;
} | null;

const snapshotFile = async (filePath: string): Promise<FileSnapshot> => {
  try {
    const stat = await fs.lstat(filePath);
    return {
      mode: stat.mode,
      uid: stat.uid,
      gid: stat.gid,
      size: stat.size,
      mtimeMs: stat.mtimeMs,
      ctimeMs: stat.ctimeMs,
      bytes: await fs.readFile(filePath),
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
};

const snapshotDatabaseFamily = async (databasePath: string) => Object.fromEntries(
  await Promise.all(['', '-wal', '-shm', '-journal'].map(async (suffix) => [
    suffix || 'database',
    await snapshotFile(`${databasePath}${suffix}`),
  ])),
);

describe('one-database secret vault lifecycle', () => {
  let directory: string;
  let databasePath: string;
  let owners: VaultOwners;
  const keyring = 'provider.openai.api-key';
  const openai = { kind: 'llm', providerId: 'OPENAI', credentialSlot: 'apiKey' } as const;
  const marker = 'synthetic-not-for-presentation';
  const value = SecretValue.fromString(marker);

  beforeEach(async () => {
    await shutdownPrisma();
    directory = await fs.mkdtemp(path.join(os.tmpdir(), 'secret-vault-lifecycle-'));
    if (process.platform !== 'win32') await fs.chmod(directory, 0o700);
    const location = ApplicationDatabaseLocation.fromConfiguredFileUrl('file:application.db', directory);
    databasePath = location.databasePath;
    const database = new DatabaseSync(databasePath);
    database.exec(TABLES);
    database.close();

    await initializePrisma({ datasourceUrl: location.databaseUrl });
    const repository = new SecretVaultRepository();
    const bootstrap = await new SecretVaultBootstrap(location, repository).initializeOrVerify();
    expect(bootstrap.health).toEqual({ state: 'READY' });
    owners = createVaultOwners(repository, bootstrap);
  });

  afterEach(async () => {
    owners?.entries.close();
    await shutdownPrisma();
    await fs.rm(directory, { recursive: true, force: true });
  });

  it('keeps individual secrets separate and forbids single-entry writes to a keyring', async () => {
    const { service } = owners;
    const consumer = { kind: 'integration', integrationId: 'github' } as const;
    await expect(service.getStatusForConsumer(consumer)).resolves.toBe('MISSING');
    await service.saveForConsumer({ consumer, value });
    await expect(service.getStatusForConsumer(consumer)).resolves.toBe('CONFIGURED');
    expect((await service.resolveForUse(consumer)).revealToTrustedConsumer()).toBe(marker);
    await service.removeForConsumer(consumer);
    await service.removeForConsumer(consumer);
    await expect(service.getStatusForConsumer(consumer)).resolves.toBe('MISSING');
    await expect(service.saveForConsumer({ consumer: openai, value })).rejects.toMatchObject({ code: 'ACCESS_DENIED' });
    await expect(service.removeForConsumer(openai)).rejects.toMatchObject({ code: 'ACCESS_DENIED' });
  });

  const initializeOrganizations = async () => {
    await owners.entries.write({ save: [{ id: KEYRING_INDEX_ENTRY_ID, value: SecretValue.fromString('{"keyrings":{}}') }] });
  };

  it('serializes competing writes, refuses duplicate labels and never silently switches on removal', async () => {
    const { ownKeyrings, keyrings, service } = owners;
    await initializeOrganizations();
    expect(await keyrings.list()).toEqual([]);
    const [work, other] = await Promise.all(['  Work  ', 'Other'].map((label) => ownKeyrings.add(keyring, { label, value })));
    expect(work!.label).toBe('Work');
    expect((await service.resolveKey(openai)).organizationId).toBe(work!.id);
    await expect(ownKeyrings.add(keyring, { label: 'w O r K', value })).rejects.toMatchObject({ code: 'VAULT_LABEL_TAKEN' });
    await expect(ownKeyrings.update(keyring, other!.id, { label: ' ' })).rejects.toMatchObject({ code: 'VAULT_INPUT_INVALID' });
    await keyrings.useOrganization(keyring, other!.id);
    expect((await service.resolveKey(openai)).organizationId).toBe(other!.id);
    await keyrings.removeOrganization(keyring, other!.id);
    await expect(service.resolveKey(openai)).rejects.toMatchObject({ keyProblem: { problem: 'NO_KEY_IN_USE' } });
    expect(await owners.entries.has(secretId(other!.entryId))).toBe(false);
    await expect(keyrings.useOrganization(keyring, other!.id)).rejects.toMatchObject({ code: 'VAULT_KEY_NOT_FOUND' });
    await keyrings.removeOrganization(keyring, work!.id);
    expect(await keyrings.list()).toEqual([]);
  });

  it('imports into the original entry after a rename, preserving the choice of another key', async () => {
    const { ownKeyrings, keyrings } = owners;
    await initializeOrganizations();
    await ownKeyrings.importSavedKeys([{ keyring, value }], []);
    const original = await keyrings.resolve(keyring);
    await keyrings.changeOrganization(keyring, original.organizationId, { label: 'Renamed' });
    const other = await ownKeyrings.add(keyring, { label: 'Default', value });
    await keyrings.useOrganization(keyring, other.id);
    await keyrings.removeKey(keyring, original.organizationId);
    await ownKeyrings.importSavedKeys([{ keyring, value: SecretValue.fromString('replacement') }], []);
    const changed = await ownKeyrings.read(keyring, original.organizationId);
    expect(changed?.value.revealToTrustedConsumer() === 'replacement').toBe(true);
    expect(changed?.label).toBe('Renamed');
    expect((await keyrings.resolve(keyring)).organizationId).toBe(other.id);
  });

  it('rolls back both index and earlier values when a later entry write fails', async () => {
    const { ownKeyrings, entries } = owners;
    await initializeOrganizations();
    const database = new DatabaseSync(databasePath);
    database.exec(`
      CREATE TRIGGER reject_serper BEFORE INSERT ON secret_entries
      WHEN NEW.secret_id = 'search.serper.api-key'
      BEGIN SELECT RAISE(ABORT, 'synthetic rejected write'); END;
    `);
    database.close();
    await expect(ownKeyrings.importSavedKeys([{ keyring, value }, { keyring: 'search.serper.api-key', value }], [])).rejects.toThrow();
    expect(await ownKeyrings.list()).toEqual({});
    expect(await entries.has(secretId(keyring))).toBe(false);
    await ownKeyrings.add(keyring, { label: 'Work', value });
    expect(await owners.service.getStatusForConsumer(openai)).toBe('CONFIGURED');
  });

  it('shares only labels and the requested key, revokes at once, keeps hashes and updates last use at most hourly per name', async () => {
    const { ownKeyrings } = owners;
    await initializeOrganizations();
    const key = await ownKeyrings.add(keyring, { label: 'Work', value });
    const file = new VaultSharingFile(directory);
    let time = Date.now();
    const sharing = new VaultSharing(file, () => ownKeyrings, async () => 'Studio', () => new Date(time));
    expect(sharing.enabled).toBe(false);
    sharing.setEnabled(true);
    const { accessKey, record } = sharing.create('Tests', 'c'.repeat(43));
    const bearer = readVaultAccessKey(accessKey)!.bearer.revealToTrustedConsumer();
    expect(JSON.stringify(file.load()).includes(bearer)).toBe(false);
    expect(JSON.stringify(sharing.listAccessKeys())).not.toContain('hash');
    expect(sharing.verify(bearer).ok).toBe(true);
    expect(sharing.verify(accessKey).ok).toBe(false);
    expect(() => sharing.create('T ESTS', 'c'.repeat(43))).toThrow('already exists');
    const page = await sharing.list(record.id, 'Tests');
    expect(JSON.stringify(page)).not.toContain('entryId');
    expect(JSON.stringify(page).includes(marker)).toBe(false);
    const last = () => sharing.listAccessKeys()[0]!.lastUse?.at;
    const initial = last();
    time += 200;
    const answer = await sharing.read(record.id, 'Tests', keyring, key.id);
    expect(answer.value === marker).toBe(true);
    expect(last()).toBe(initial);
    await sharing.list(record.id, 'Renamed');
    expect(last()).not.toBe(initial);
    time += 3600001;
    await sharing.list(record.id, 'Renamed');
    expect(last()).toBe(new Date(time).toISOString());
    await expect(sharing.read(record.id, 'Tests', 'vault.connection', key.id)).rejects.toMatchObject({ code: 'VAULT_KEY_NOT_FOUND' });
    sharing.setEnabled(false);
    await expect(sharing.list(record.id, 'Tests')).rejects.toMatchObject({ code: 'VAULT_SHARING_OFF' });
    const reopened = new VaultSharing(file, () => ownKeyrings, async () => 'Studio');
    expect(reopened.verify(bearer).ok).toBe(true);
    reopened.revoke(record.id);
    expect(reopened.verify(bearer).ok).toBe(false);
  });

  const pageFor = (keyrings: NodeKeyrings) => new KeyVault({
    keyrings: () => keyrings,
    health: () => owners.service.getHealth(),
    gemini: { activateWhenNoneChosen: async () => {} },
    search: { useWhenNoneChosen: async () => {} },
    checkQwenKey: async ({ baseUrl }) => {
      if (baseUrl !== 'https://region.invalid/v1') throw new KeyVaultRefusal('QWEN_KEY_REFUSED', 'Refused');
    },
    certificate: new NodeCertificate(directory),
    sharing: new VaultSharing(new VaultSharingFile(directory), () => owners.ownKeyrings, async () => 'Studio'),
    network: async () => ({
      computerName: 'Studio', wslNetworking: null, runsInContainer: false, configuredBaseUrl: null,
      tailscale: null, vpnAddresses: [], localNetwork: null,
    }),
    readSetting: () => undefined,
  });

  it('keeps the previous Qwen pair after a failed check, including an edit of just its address', async () => {
    await initializeOrganizations();
    const page = pageFor(owners.keyrings);
    const id = 'provider.qwen.api-key';
    const baseUrl = 'https://region.invalid/v1';
    const other = 'https://other.invalid/v1';
    const refused = { code: 'QWEN_KEY_REFUSED' };
    await expect(page.addOrganization(id, { label: 'Work', value: marker, baseUrl: other })).rejects.toMatchObject(refused);
    expect((await page.view()).keyrings).toEqual([]);
    const ring = await page.addOrganization(id, { label: 'Work', value: marker, baseUrl });
    for (const edit of [{ baseUrl: other }, { baseUrl: other, value: 'another' }]) {
      await expect(page.changeOrganization(id, ring.inUse!, edit)).rejects.toMatchObject(refused);
      const saved = await owners.keyrings.resolve(id);
      expect(saved.baseUrl).toBe(baseUrl);
      expect(saved.value.revealToTrustedConsumer() === marker).toBe(true);
    }
    expect(JSON.stringify(await page.view()).includes(marker)).toBe(false);
  });

  it('removes just the key, retains the payer and held key, and accepts a replacement at the same entry', async () => {
    await initializeOrganizations();
    const page = pageFor(owners.keyrings);
    const runs = new RunKeys(() => owners.service);
    const first = await page.addOrganization(keyring, { label: 'Company', value: marker });
    const id = first.inUse!;
    const held = await runs.keyFor('A', openai);
    const entry = secretId((await owners.ownKeyrings.list())[keyring]!.organizations[0]!.entryId);
    expect(await page.removeKey(keyring, id)).toEqual({ id: keyring, inUse: id, organizations: [{ id, label: 'Company', key: null }] });
    expect(await owners.entries.has(entry)).toBe(false);
    expect(await runs.keyFor('A', openai)).toBe(held);
    const problem = { problem: 'KEY_REMOVED', label: 'Company' };
    await expect(runs.keyFor('B', openai)).rejects.toMatchObject({ keyProblem: problem });
    expect(await owners.keyrings.describe(keyring)).toMatchObject({ problem });
    expect(await owners.service.getStatusForConsumer(openai)).toBe('MISSING');
    expect((await owners.keyrings.organizationNames()).labels.get(id)).toBe('Company');
    await expect(page.useOrganization(keyring, id)).rejects.toThrow('This organization has no key.');
    await expect(page.removeKey(keyring, id)).rejects.toThrow('This organization has no key.');
    await expect(page.changeOrganization(keyring, id, { value: ' ' })).rejects.toMatchObject({ field: 'value' });
    await page.changeOrganization(keyring, id, { label: 'Work' });
    await page.changeOrganization(keyring, id, { value: marker });
    expect(await owners.entries.has(entry)).toBe(true);
    expect(await runs.keyFor('B', openai)).toMatchObject({ organizationId: id, label: 'Work' });
    expect(await runs.keyFor('A', openai)).toBe(held);
  });

  it('chooses only the sole usable organization when none is selected', async () => {
    await initializeOrganizations();
    const page = pageFor(owners.keyrings);
    const add = (label: string) => page.addOrganization(keyring, { label, value: marker });
    const a = (await add('A')).inUse!;
    const b = (await add('B')).organizations[1]!.id;
    const c = (await add('C')).organizations[2]!.id;
    await page.removeKey(keyring, b);
    await page.removeOrganization(keyring, a);
    expect((await page.changeOrganization(keyring, b, { value: marker })).inUse).toBeNull();
    await page.removeKey(keyring, b);
    await page.removeKey(keyring, c);
    expect((await page.changeOrganization(keyring, b, { value: marker })).inUse).toBe(b);
    await page.removeOrganization(keyring, c);
    expect((await add('C')).organizations[1]!.id).not.toBe(c);
  });

  it('checks Qwen again and requires the Vertex serving config again after key removal', async () => {
    await initializeOrganizations();
    const page = pageFor(owners.keyrings);
    const qwen = 'provider.qwen.api-key';
    const vertex = 'search.vertex-ai.api-key';
    const input = { label: 'Work', value: marker };
    const baseUrl = 'https://region.invalid/v1';
    const id = (await page.addOrganization(qwen, { ...input, baseUrl })).inUse!;
    await page.removeKey(qwen, id);
    await expect(page.changeOrganization(qwen, id, input)).rejects.toMatchObject({ code: 'QWEN_KEY_REFUSED' });
    await page.changeOrganization(qwen, id, { ...input, baseUrl });
    const search = (await page.addOrganization(vertex, { ...input, servingConfig: 'first' })).inUse!;
    await page.removeKey(vertex, search);
    await expect(page.changeOrganization(vertex, search, input)).rejects.toMatchObject({ field: 'servingConfig' });
    await page.changeOrganization(vertex, search, { ...input, servingConfig: 'second' });
    expect((await owners.keyrings.resolve(vertex)).servingConfig).toBe('second');
  });

  it('changes the cache version even for updates and imports in the same clock tick, but not a rename', async () => {
    const keys = new OwnKeyrings(owners.entries, () => new Date(5000));
    await initializeOrganizations();
    const put = () => keys.importSavedKeys([{ keyring, value }], []);
    const current = async () => (await keys.list())[keyring]!.organizations[0]!;
    await put();
    const first = await current();
    await put();
    const second = await current();
    const renamed = await keys.update(keyring, first.id, { label: 'Studio' });
    const replaced = await keys.update(keyring, first.id, { value: SecretValue.fromString('replacement') });
    expect(renamed.key!.addedAt).toBe(second.key!.addedAt);
    expect(new Set([first.key!.addedAt, second.key!.addedAt, replaced.key!.addedAt]).size).toBe(3);
  });

  it('never persists or lets the page replace a test address, its selection or sharing mode', async () => {
    const { entries, ownKeyrings } = owners;
    await initializeOrganizations();
    const store = new VaultConnectionStore(entries);
    const address = 'https://test.invalid';
    const access = readVaultAccessKey('vak_' + 's'.repeat(43) + '.' + 'f'.repeat(43))!;
    const page = pageFor(new NodeKeyrings(ownKeyrings, store,
      target => new SharedVaultClient(target, async () => 'Here', async () => ({
        node: { name: 'Renamed' }, keyrings: [],
      })), { address, nodeName: 'Test', access }));
    expect((await page.view()).vault).toMatchObject({ kind: 'connected', address, name: 'Renamed' });
    for (const command of [() => page.connect(address), () => page.disconnect(), () => page.setSharing(true),
      () => page.useOrganization(keyring, 'a')]) {
      await expect(command()).rejects.toMatchObject({ code: 'VAULT_SET_BY_TEST_ADDRESS' });
    }
    expect(await store.read()).toBeNull();
    expect((await page.sharing()).sharing).toBe(false);
  });

  it('persists only a verified connection and local choices, returns to following and never substitutes an own key', async () => {
    const { ownKeyrings, entries } = owners;
    await initializeOrganizations();
    await ownKeyrings.add(keyring, { label: 'Local', value });
    const store = new VaultConnectionStore(entries);
    const remote = { id: keyring, inUse: 'a', organizations: ['a', 'b'].map(id =>
      ({ id, label: id, key: { addedAt: null } as { addedAt: null } | null })) };
    let nodeName = 'Studio';
    const newRings = () => new NodeKeyrings(ownKeyrings, store, target => new SharedVaultClient(target,
      async () => 'Here', async request => {
        if (request.address.includes('invalid')) throw new VaultRequestError('WRONG_NODE');
        if (request.read) return { label: request.read.organizationId, addedAt: null, organizationId: request.read.organizationId, value: 'synthetic-other-node' };
        return { node: { name: nodeName }, keyrings: [remote] };
      }));
    const keys = newRings();
    const secret = 'vak_' + 's'.repeat(43) + '.' + 'f'.repeat(43);
    await expect(keys.connect('http://other', secret)).rejects.toMatchObject({ reason: 'UNENCRYPTED' });
    expect(await store.read()).toBeNull();
    await keys.connect('https://other', secret);
    await keys.useOrganization(keyring, 'b');
    expect((await newRings().resolve(keyring)).organizationId).toBe('b');
    expect(JSON.stringify(await keys.view()).includes(secret)).toBe(false);
    await expect(keys.connect('https://invalid')).rejects.toMatchObject({ reason: 'WRONG_NODE' });
    expect((await store.read())?.address).toBe('https://other');
    await keys.connect('https://other:443');
    expect((await keys.list())[0]).toMatchObject({ choice: 'b', inUse: 'a' });
    remote.organizations[1]!.key = null;
    await keys.connect('https://other:443');
    expect((await keys.list())[0]).toMatchObject({ choice: 'b' });
    await expect(keys.useOrganization(keyring, 'b')).rejects.toThrow('This organization has no key.');
    await expect(keys.resolve(keyring)).rejects.toMatchObject({ keyProblem: { problem: 'KEY_REMOVED', label: 'b' } });
    remote.organizations[1]!.key = { addedAt: null };
    await keys.view(true);
    expect((await keys.resolve(keyring)).organizationId).toBe('b');
    nodeName = 'Studio renamed';
    remote.organizations.pop();
    await keys.view(true);
    expect(await store.read()).toMatchObject({ nodeName, organizationChoices: { [keyring]: 'b' } });
    await expect(keys.resolve(keyring)).rejects.toMatchObject({ keyProblem: { problem: 'KEY_REMOVED' } });
    await keys.useOrganization(keyring, 'a');
    expect((await store.read())?.organizationChoices).toEqual({});
    const page = pageFor(keys);
    await expect(page.setSharing(true)).rejects.toMatchObject({ code: 'VAULT_SHARING_AND_CONNECTION' });
    nodeName = 'New name';
    const [checked, disconnected] = await Promise.all([page.view(true), page.disconnect()]);
    expect(checked.vault).toMatchObject({ name: nodeName });
    expect(disconnected.vault.kind).toBe('own');
    expect(await store.read()).toBeNull();
    await page.setSharing(true);
    await expect(page.connect('https://other', secret)).rejects.toMatchObject({ code: 'VAULT_SHARING_AND_CONNECTION' });
    expect(await keys.describe(keyring)).toEqual({ label: 'Local' });
  });

  it('shares one selection across model, compaction and relay reads; a late refusal cannot discard the new key', async () => {
    const { ownKeyrings, keyrings, service } = owners;
    await initializeOrganizations();
    const keys = new RunKeys(() => service);
    const relay = { kind: 'providerRelay', relayId: 'openai', relayCredentialKind: 'apiKey' } as const;
    await expect(keys.keyFor('A', openai)).rejects.toMatchObject({ keyProblem: { problem: 'NO_KEY_IN_USE' } });
    expect(keys.problemOf('A')?.problem).toBe('NO_KEY_IN_USE');
    await keyrings.addOrganization(keyring, { label: 'Work', value });
    const [model, compaction] = await Promise.all([keys.keyFor('A', openai), keys.keyFor('A', openai)]);
    expect(model).toBe(compaction);
    const personal = await ownKeyrings.add(keyring, { label: 'Personal', value: SecretValue.fromString('synthetic-personal') });
    await keyrings.useOrganization(keyring, personal.id);
    expect(await keys.keyFor('A', relay)).toBe(model);
    expect((await keys.keyFor('B', openai)).organizationId).toBe(personal.id);
    await keys.noteRefusedByProvider('A', model);
    expect(keys.problemOf('A')).toEqual({ keyring, problem: 'KEY_REJECTED_BY_PROVIDER', label: 'Work', vault: null });
    const retry = await keys.keyFor('A', openai);
    expect(retry.organizationId).toBe(personal.id);
    await keys.noteRefusedByProvider('A', model);
    expect(keys.problemOf('A')).toBeNull();
    expect(await keys.keyFor('A', openai)).toBe(retry);
    await keyrings.changeOrganization(keyring, personal.id, { value });
    await keys.noteRefusedByProvider('A', retry);
    expect((await keys.keyFor('A', openai)).value.revealToTrustedConsumer()).toBe(marker);
    await keyrings.useOrganization(keyring, model.organizationId);
    keys.release('A');
    expect((await keys.keyFor('A', openai)).organizationId).toBe(model.organizationId);
  });

  it.skipIf(process.platform === 'win32')(
    'fails closed before repository access when the database permissions are unsafe',
    async () => {
      await fs.chmod(databasePath, 0o660);
      const repository = new SecretVaultRepository();
      await expect(
        new SecretVaultBootstrap(
          ApplicationDatabaseLocation.fromConfiguredFileUrl('file:application.db', directory),
          repository,
        ).initializeOrVerify(),
      ).resolves.toMatchObject({
        health: {
          state: 'UNAVAILABLE',
          instructionCode: 'SECRET_VAULT_UNAVAILABLE',
        },
        rootKey: null,
        metadata: null,
      });
      await fs.chmod(databasePath, 0o600);
    },
  );
});

describe('secret vault initialization interruption safety', () => {
  const createFixture = async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'secret-vault-initialization-'));
    if (process.platform !== 'win32') await fs.chmod(directory, 0o700);
    const location = ApplicationDatabaseLocation.fromConfiguredFileUrl('file:application.db', directory);
    const database = new DatabaseSync(location.databasePath);
    database.exec(TABLES);
    database.close();
    await shutdownPrisma();
    await initializePrisma({ datasourceUrl: location.databaseUrl });
    return {
      directory,
      location,
      repository: new SecretVaultRepository(),
    };
  };

  it('resumes key-only first initialization despite a terminated initializer sentinel', async () => {
    const fixture = await createFixture();
    try {
      const rootKeyFile = new SecretRootKeyFile(fixture.location);
      const interruptedKey = await rootKeyFile.createExclusive();
      const expectedKey = Buffer.from(interruptedKey);
      interruptedKey.fill(0);
      await fs.writeFile(`${fixture.location.rootKeyPath}.initialize.lock`, 'terminated-owner', {
        mode: 0o600,
      });

      const result = await new SecretVaultBootstrap(
        fixture.location,
        fixture.repository,
      ).initializeOrVerify();

      expect(result.health).toEqual({ state: 'READY' });
      expect(result.rootKey).not.toBeNull();
      expect(result.rootKey?.equals(expectedKey)).toBe(true);
      expect(await fixture.repository.countEntries()).toBe(0);
      expect(await fixture.repository.readMetadata()).not.toBeNull();
      expect(await fs.readFile(fixture.location.rootKeyPath)).toEqual(expectedKey);
      result.rootKey?.fill(0);
      expectedKey.fill(0);
    } finally {
      await shutdownPrisma();
      await fs.rm(fixture.directory, { recursive: true, force: true });
    }
  });

  it('serializes two repository owners over the process-global package client', async () => {
    const fixture = await createFixture();
    let releaseFirst!: () => void;
    let firstCreated!: () => void;
    const firstCreatedPromise = new Promise<void>((resolve) => {
      firstCreated = resolve;
    });
    const releaseFirstPromise = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    const firstDelegate = new SecretRootKeyFile(fixture.location);
    const secondDelegate = new SecretRootKeyFile(fixture.location);
    const firstRootKeyFile = {
      inspectExisting: () => firstDelegate.inspectExisting(),
      createExclusive: async () => {
        const key = await firstDelegate.createExclusive();
        firstCreated();
        await releaseFirstPromise;
        return key;
      },
    } as unknown as SecretRootKeyFile;
    let secondInspectCount = 0;
    const secondRootKeyFile = {
      inspectExisting: () => {
        secondInspectCount += 1;
        return secondDelegate.inspectExisting();
      },
      createExclusive: () => secondDelegate.createExclusive(),
    } as unknown as SecretRootKeyFile;

    try {
      const firstPromise = new SecretVaultBootstrap(
        fixture.location,
        fixture.repository,
        firstRootKeyFile,
      ).initializeOrVerify();
      await firstCreatedPromise;
      const secondPromise = new SecretVaultBootstrap(
        fixture.location,
        new SecretVaultRepository(),
        secondRootKeyFile,
      ).initializeOrVerify();
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(secondInspectCount).toBe(0);
      releaseFirst();

      const [first, second] = await Promise.all([firstPromise, secondPromise]);
      expect(first.health).toEqual({ state: 'READY' });
      expect(second.health).toEqual({ state: 'READY' });
      expect(first.rootKey?.equals(second.rootKey!)).toBe(true);
      expect(first.metadata?.encryptionDomainId.equals(
        second.metadata!.encryptionDomainId,
      )).toBe(true);
      expect(await fixture.repository.readMetadata()).not.toBeNull();
      first.rootKey?.fill(0);
      second.rootKey?.fill(0);
    } finally {
      releaseFirst();
      await shutdownPrisma();
      await fs.rm(fixture.directory, { recursive: true, force: true });
    }
  });

  it('does not regenerate a missing key for an established metadata domain', async () => {
    const fixture = await createFixture();
    try {
      const first = await new SecretVaultBootstrap(
        fixture.location,
        fixture.repository,
      ).initializeOrVerify();
      expect(first.health).toEqual({ state: 'READY' });
      first.rootKey?.fill(0);
      await fs.unlink(fixture.location.rootKeyPath);

      const restarted = await new SecretVaultBootstrap(
        fixture.location,
        fixture.repository,
      ).initializeOrVerify();

      expect(restarted).toMatchObject({
        health: {
          state: 'LOCKED',
          instructionCode: 'SECRET_VAULT_LOCKED',
        },
        rootKey: null,
        metadata: null,
      });
      await expect(fs.lstat(fixture.location.rootKeyPath)).rejects.toMatchObject({
        code: 'ENOENT',
      });
      expect(await fixture.repository.readMetadata()).not.toBeNull();
    } finally {
      await shutdownPrisma();
      await fs.rm(fixture.directory, { recursive: true, force: true });
    }
  });

  it('verifies an established vault without rewriting the database, key, or sidecars', async () => {
    const fixture = await createFixture();
    const observer = new DatabaseSync(fixture.location.databasePath, { readOnly: true });
    try {
      const initialized = await new SecretVaultBootstrap(
        fixture.location,
        fixture.repository,
      ).initializeOrVerify();
      expect(initialized.health).toEqual({ state: 'READY' });
      initialized.rootKey?.fill(0);

      const metadataBefore = await fixture.repository.readMetadata();
      const keyBefore = await snapshotFile(fixture.location.rootKeyPath);
      const filesBefore = await snapshotDatabaseFamily(fixture.location.databasePath);
      const dataVersionBefore = observer.prepare('PRAGMA data_version').get() as {
        data_version: number;
      };

      const restarted = await new SecretVaultBootstrap(
        fixture.location,
        fixture.repository,
      ).initializeOrVerify();

      const dataVersionAfter = observer.prepare('PRAGMA data_version').get() as {
        data_version: number;
      };
      expect(restarted.health).toEqual({ state: 'READY' });
      expect(restarted.metadata).toEqual(metadataBefore);
      expect(await fixture.repository.readMetadata()).toEqual(metadataBefore);
      expect(await snapshotFile(fixture.location.rootKeyPath)).toEqual(keyBefore);
      expect(await snapshotDatabaseFamily(fixture.location.databasePath)).toEqual(filesBefore);
      expect(dataVersionAfter.data_version).toBe(dataVersionBefore.data_version);
      restarted.rootKey?.fill(0);
      keyBefore?.bytes.fill(0);
    } finally {
      observer.close();
      await shutdownPrisma();
      await fs.rm(fixture.directory, { recursive: true, force: true });
    }
  });
});
