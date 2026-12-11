// API-05: read the throwaway vault with the server's normal read-only reader (built dist of the clone) and print
// only whether each consumer is CONFIGURED and whether it decrypts to the expected synthetic value (never the value).
// usage: node vault-check.mjs <vaultDir> <kind:providerId=expected|->...
const { openReadOnlyTestVault } = await import('/private/tmp/a779/repo/autobyteus-server-ts/dist/secret-management/test-vault/read-only-test-vault.js');
const [, , dir, ...specs] = process.argv;
const vault = await openReadOnlyTestVault(dir);
const out = [];
try {
  for (const spec of specs) {
    const [consumerSpec, expected] = spec.split('=');
    const [kind, providerId] = consumerSpec.split(':');
    const consumer = { kind, providerId, credentialSlot: 'apiKey' };
    const status = await vault.service.getStatusForConsumer(consumer);
    let matches = null;
    if (status === 'CONFIGURED' && expected && expected !== '-') {
      matches = (await vault.service.resolveForUse(consumer)).revealToTrustedConsumer() === expected;
    }
    out.push({ consumer: consumerSpec, status, matchesExpected: matches });
  }
} finally { vault.close(); }
console.log(JSON.stringify(out));
