// IMP-01 · 2027-01-02 · efce8d605c · macOS / Node 22.23.1 · no packages or server required
// From repository root: env -i PATH="$PATH" node --experimental-transform-types tickets/in-progress/spend-budget-per-key/evidence/IMP-01-vault-health.mjs
// Probe the proposed port's existing dependency only. Not a test of a completed migration.
import { randomBytes, randomUUID } from 'node:crypto';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

// Load the worktree TypeScript directly: map only workspace imports and their source extensions.
const source = pathToFileURL(process.cwd() + '/').href;
registerHooks({
  resolve(name, context, next) {
    if (name.startsWith('autobyteus-ts/')) name = source + name.replace('autobyteus-ts/', 'autobyteus-ts/src/');
    if (name.endsWith('.js') && (name.startsWith(source) || name.startsWith('.'))) name = name.slice(0, -3) + '.ts';
    return next(name, context);
  },
});
const server = source + 'autobyteus-server-ts/src/secret-management/';
const { VaultEntries } = await import(server + 'entries/vault-entries.ts');
const { SecretManagementService } = await import(server + 'services/secret-management-service.ts');
const { encryptSecretEntry } = await import('autobyteus-ts/secrets/vault/secret-vault-crypto.js');
const { secretId } = await import('autobyteus-ts/secrets/vault/secret-id.js');

for (const record of ['vault.keyrings', 'vault.connection']) {
  for (const damage of ['content', 'storage']) {
    const mcp = { kind: 'mcpServer', vaultSecretId: secretId('mcp.' + randomUUID()) };
    const app = { kind: 'applicationConfiguration', vaultSecretId: secretId('app-config.' + randomUUID()) };
    const root = randomBytes(32);
    const domain = randomBytes(16);
    const rows = new Map();
    for (const id of [record, mcp.vaultSecretId, app.vaultSecretId]) {
      const bytes = id === record ? Buffer.from(damage === 'content' ? '{' : '{}') : Buffer.from(randomUUID());
      const row = { secretId: id, ...encryptSecretEntry(root, domain, id, bytes) };
      if (id === record && damage === 'storage') row.authenticationTag = Buffer.alloc(1);
      rows.set(id, row);
    }
    const store = {
      async readEntry(id) {
        const { nonce, ciphertext, authenticationTag } = rows.get(id);
        return { secretId: id, nonce: Buffer.from(nonce), ciphertext: Buffer.from(ciphertext),
          authenticationTag: Buffer.from(authenticationTag) };
      },
    };
    const entries = new VaultEntries(store, root, { encryptionDomainId: domain, encryptionFormatVersion: 1 }, { state: 'READY' });
    const service = new SecretManagementService(entries, {});
    const use = async consumer => {
      try { await service.resolveForUse(consumer); return 'OK'; }
      catch (error) { return error.code; }
    };
    try {
      const before = [await use(mcp), await use(app)];
      assert.deepEqual(before, ['OK', 'OK']);
      let result;
      try { JSON.parse((await entries.read(secretId(record))).revealToTrustedConsumer()); }
      catch (error) { result = error instanceof SyntaxError ? 'invalid JSON' : error.code; }
      const after = [await use(mcp), await use(app)];
      console.log(record, damage, 'MCP/app before:', before.join('/'), 'read:', result,
        'health:', entries.getHealth().state, 'MCP/app after:', after.join('/'));
      assert.equal(result, damage === 'content' ? 'invalid JSON' : 'CORRUPT_STORED_VALUE');
      assert.deepEqual(after, damage === 'content' ? before : ['VAULT_UNAVAILABLE', 'VAULT_UNAVAILABLE']);
    } finally { entries.close(); }
  }
}
