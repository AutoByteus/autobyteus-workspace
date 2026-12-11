// API-05 J8 (AC-003 second half): while the editable instance runs, start an automated built test server on the same
// throwaway vault (live opt-in, as test:e2e:real does) and check it reads the UI-saved key and refuses a save.
import path from 'node:path';
const bootstrap = '/private/tmp/a779/repo/test-support/live-e2e/test-runtime-bootstrap.mjs';
const { startBuiltTestServer, removeOwnedTestRuntime, testRuntimeRoot } = await import(bootstrap);
const vault = process.argv[2];
const runtimeRoot = path.join(testRuntimeRoot, `api05-j8-${process.pid}`);
const server = await startBuiltTestServer({ runtimeRoot, testVaultSetting: vault });
const gql = async (query, variables = {}) => (await fetch(`${server.serverUrl}/graphql`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }),
})).json();
try {
  const settings = await gql('query { providerCredentialSettings(runtimeKind: "autobyteus") { provider { id } apiKeyConfigured } }');
  const configured = Object.fromEntries(settings.data.providerCredentialSettings
    .filter((s) => ['DEEPSEEK', 'OPENAI', 'LMSTUDIO'].includes(s.provider.id)).map((s) => [s.provider.id, s.apiKeyConfigured]));
  const save = await gql('mutation S($k: String!) { saveProviderApiKey(providerId: "DEEPSEEK", apiKey: $k) { apiKeyConfigured } }',
    { k: '<synthetic-779-value>' });
  const vaultLine = server.output().split('\n').find((l) => l.includes('Secret vault:'));
  console.log(JSON.stringify({ vaultLine: vaultLine?.replace(/^.*Secret vault/, 'Secret vault'), configured,
    saveErrors: (save.errors ?? []).map((e) => e.message), saveData: save.data ?? null }, null, 1));
} finally {
  await server.stop();
  const leaked = server.output().includes('synthetic-779');
  console.log(JSON.stringify({ syntheticValueInServerOutput: leaked }));
  await removeOwnedTestRuntime(runtimeRoot);
}
