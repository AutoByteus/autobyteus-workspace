// Reads each key through the real sharing connection and compares it with the test vault. Prints only names and true/false.
import os from 'node:os';
import path from 'node:path';
const [W, READER, ADDRESS] = process.argv.slice(2);
const { testSharedVault } = await import(path.join(W, 'autobyteus-ts/dist/secrets/test-shared-vault.js'));
const { openVerifiedTestVault } = await import(path.join(READER, 'vault/open-test-vault.js'));
const { readSecretEntry } = await import(path.join(READER, 'vault/read-secret-entry.js'));
const { secretId } = await import(path.join(READER, 'vault/secret-id.js'));
const client = testSharedVault(ADDRESS);
const vault = await openVerifiedTestVault(path.join(os.homedir(), '.autobyteus-test', 'vault'));
const view = await client.list(true);
console.log('state', view.state, 'node', view.nodeName ?? view.node?.name ?? '');
const ids = (view.keyrings ?? []).map((k) => k.id);
let all = true;
try {
  for (const id of ids) {
    const shared = await client.resolve(id);
    const original = (await readSecretEntry(vault.store, vault.rootKey, vault.metadata, secretId(id))).revealToTrustedConsumer();
    const same = shared.value?.revealToTrustedConsumer?.() === original;
    all &&= same;
    console.log(id, shared.label, same ? 'same' : 'DIFFERENT');
  }
} finally { vault.close(); }
console.log(ids.length, 'keyrings', all ? 'all same' : 'NOT all same');
